from flask import (
    Flask, request, render_template, jsonify,
    redirect, url_for, session
)
from pathlib import Path
from functools import wraps
import io
import time
import traceback
import sqlite3

import numpy as np
from PIL import Image

import torch
import torch.nn as nn
from torchvision import models, transforms

import librosa
import soundfile as sf
import cv2

from werkzeug.security import generate_password_hash, check_password_hash


# -----------------------
# CONFIG
# -----------------------
APP_DIR = Path(__file__).resolve().parent
MODELS_DIR = APP_DIR / "models"
DB_PATH = APP_DIR / "calmsense.db"

FACE_PT = MODELS_DIR / "BEST_FACE_MODEL.pt"
AUDIO_PT = MODELS_DIR / "BEST_AUDIO_MODEL.pt"

CANON_CLASSES = ["low", "medium", "high"]
FACE_CLASSES = ["low", "medium", "high"]
AUDIO_CLASSES = ["low", "medium", "high"]

# Fusion weights
W_FACE = 0.60
W_AUDIO = 0.40

# Confidence thresholds
FACE_MIN_CONF = 0.55
AUDIO_MIN_CONF = 0.55
FUSION_MIN_CONF = 0.60
RANGE_LOW = 0.40

# Temperature scaling
T_FACE = 1.250
T_AUDIO = 0.750

# Audio params
SR = 16000
DUR = 4.0
N_MELS = 64
N_FFT = 512
HOP = 160

# Live cache
latest = {"face": None, "audio": None, "t_face": 0.0, "t_audio": 0.0}

# Prevent live DB flooding
live_save_tracker = {}

torch.set_num_threads(4)
device = torch.device("cpu")

app = Flask(__name__)
app.secret_key = "change_this_to_a_long_random_secret_key_for_production"


# -----------------------
# DATABASE
# -----------------------
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            mode TEXT NOT NULL,
            stress_level TEXT NOT NULL,
            confidence REAL NOT NULL,
            low_prob REAL DEFAULT 0.0,
            medium_prob REAL DEFAULT 0.0,
            high_prob REAL DEFAULT 0.0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    conn.commit()
    conn.close()


init_db()


# -----------------------
# AUTH HELPERS
# -----------------------
def login_required(view_func):
    @wraps(view_func)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        return view_func(*args, **kwargs)
    return wrapper


def get_current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None

    conn = get_db()
    user = conn.execute(
        "SELECT id, full_name, email, username, created_at FROM users WHERE id = ?",
        (user_id,)
    ).fetchone()
    conn.close()
    return user


def save_prediction(user_id, mode, label, conf, probs):
    if not user_id:
        return

    if not label or label in ("unknown", "face_not_clear", "audio_not_clear"):
        return

    probs = probs or {}
    low_prob = float(probs.get("low", 0.0))
    medium_prob = float(probs.get("medium", 0.0))
    high_prob = float(probs.get("high", 0.0))

    conn = get_db()
    conn.execute("""
        INSERT INTO predictions (
            user_id, mode, stress_level, confidence,
            low_prob, medium_prob, high_prob
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        user_id,
        mode,
        label,
        float(conf),
        low_prob,
        medium_prob,
        high_prob
    ))
    conn.commit()
    conn.close()


def should_save_live(user_id, mode, cooldown_seconds=60):
    if not user_id:
        return False

    key = (user_id, mode)
    now = time.time()
    last_time = live_save_tracker.get(key, 0.0)

    if now - last_time >= cooldown_seconds:
        live_save_tracker[key] = now
        return True

    return False


# -----------------------
# MODEL BUILDERS
# -----------------------
def build_face_model():
    model = models.efficientnet_b0(weights=None)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, 3)
    return model


def build_audio_model():
    model = models.resnet18(weights=None)
    model.conv1 = nn.Conv2d(3, 64, kernel_size=7, stride=2, padding=3, bias=False)
    model.fc = nn.Linear(model.fc.in_features, 3)
    return model


# -----------------------
# LOAD CHECKPOINT
# -----------------------
def load_ckpt_weights(model: nn.Module, ckpt_path: Path):
    if not ckpt_path.exists():
        raise FileNotFoundError(f"Missing model file: {ckpt_path}")

    obj = torch.load(ckpt_path, map_location=device)

    if isinstance(obj, dict) and "state_dict" in obj:
        state_dict = obj["state_dict"]
    elif isinstance(obj, dict):
        state_dict = obj
    else:
        raise ValueError(f"Unsupported checkpoint format: {type(obj)}")

    missing, unexpected = model.load_state_dict(state_dict, strict=True)
    if missing or unexpected:
        raise RuntimeError(f"Bad checkpoint: Missing={missing}, Unexpected={unexpected}")


# -----------------------
# LOAD MODELS
# -----------------------
print("RUNNING FILE =", __file__)
print("APP_DIR      =", APP_DIR)
print("FACE_PT      =", FACE_PT.resolve())
print("AUDIO_PT     =", AUDIO_PT.resolve())

if FACE_PT.exists():
    print("FACE size :", FACE_PT.stat().st_size, "bytes")
if AUDIO_PT.exists():
    print("AUDIO size:", AUDIO_PT.stat().st_size, "bytes")

face_model = build_face_model()
load_ckpt_weights(face_model, FACE_PT)
face_model.to(device).eval()

audio_model = build_audio_model()
load_ckpt_weights(audio_model, AUDIO_PT)
audio_model.to(device).eval()

print("FACE_CLASSES  =", FACE_CLASSES)
print("AUDIO_CLASSES =", AUDIO_CLASSES)


# -----------------------
# TRANSFORMS
# -----------------------
IMG_SIZE = 224
face_tfms = transforms.Compose([
    transforms.Grayscale(num_output_channels=3),
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
])


# -----------------------
# FACE DETECTION
# -----------------------
HAAR = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)


def crop_biggest_face_safe(pil_img: Image.Image):
    w_img, h_img = pil_img.size

    if w_img < 120 or h_img < 120:
        return pil_img, True

    img = np.array(pil_img.convert("RGB"))
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

    faces = HAAR.detectMultiScale(
        gray,
        scaleFactor=1.05,
        minNeighbors=6,
        minSize=(70, 70),
    )

    if len(faces) == 0:
        return None, False

    x, y, w, h = max(faces, key=lambda b: b[2] * b[3])

    area_ratio = (w * h) / float(w_img * h_img)
    aspect_ratio = w / float(h)
    center_x = x + w / 2.0
    center_y = y + h / 2.0

    if area_ratio < 0.02:
        return None, False

    if aspect_ratio < 0.65 or aspect_ratio > 1.45:
        return None, False

    if not (0.15 * w_img <= center_x <= 0.85 * w_img and 0.15 * h_img <= center_y <= 0.85 * h_img):
        return None, False

    pad_x = int(0.20 * w)
    pad_y = int(0.20 * h)

    x1 = max(0, x - pad_x)
    y1 = max(0, y - pad_y)
    x2 = min(w_img, x + w + pad_x)
    y2 = min(h_img, y + h + pad_y)

    face = img[y1:y2, x1:x2]
    return Image.fromarray(face), True


# -----------------------
# HELPERS
# -----------------------
def to_probs(logits_t: torch.Tensor, temp: float = 1.0) -> np.ndarray:
    logits_t = logits_t / float(temp)
    return torch.softmax(logits_t, dim=1).cpu().numpy().reshape(-1).astype(np.float32)


def reorder(probs: np.ndarray, from_order, to_order) -> np.ndarray:
    idx = [from_order.index(c) for c in to_order]
    p = probs[idx]
    return p / (p.sum() + 1e-9)


def _to_np_probs(p, name="probs"):
    p = np.asarray(p, dtype=np.float32).reshape(-1)
    if p.shape[0] != 3:
        raise ValueError(f"{name} must be length 3, got {p.shape}")
    p = np.clip(p, 0.0, None)
    s = float(p.sum())
    if s <= 0 or not np.isfinite(s):
        return np.array([1 / 3, 1 / 3, 1 / 3], dtype=np.float32)
    return p / s


def fuse(p_face, p_audio):
    pf = _to_np_probs(p_face, "p_face")
    pa = _to_np_probs(p_audio, "p_audio")

    cf = float(np.max(pf))
    ca = float(np.max(pa))

    face_ok = cf >= FACE_MIN_CONF
    audio_ok = ca >= AUDIO_MIN_CONF

    if audio_ok and not face_ok:
        return pa
    if face_ok and not audio_ok:
        return pf

    p = (W_FACE * pf) + (W_AUDIO * pa)
    return p / (p.sum() + 1e-9)


def pick_label(p: np.ndarray, classes, min_conf: float, modality: str = "generic"):
    i = int(np.argmax(p))
    conf = float(p[i])
    label = classes[i]

    if conf < RANGE_LOW:
        if modality == "face":
            return "face_not_clear", conf
        if modality == "audio":
            return "audio_not_clear", conf
        return "unknown", conf

    return label, conf


def json_error(e: Exception, code=500):
    print("ERROR:", e)
    traceback.print_exc()
    return jsonify({"error": str(e)}), code


# -----------------------
# PREDICTION FUNCTIONS
# -----------------------
def predict_face(img_bytes: bytes) -> np.ndarray:
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    cropped, found = crop_biggest_face_safe(img)

    if not found or cropped is None:
        raise ValueError("No valid human face detected. Please upload a clear frontal face image.")

    x = face_tfms(cropped).unsqueeze(0).to(device)

    with torch.inference_mode():
        logits = face_model(x)

    probs = to_probs(logits, T_FACE)
    probs = reorder(probs, FACE_CLASSES, CANON_CLASSES)
    return probs


def wav_bytes_to_signal(wav_bytes: bytes) -> np.ndarray:
    data, sr = sf.read(io.BytesIO(wav_bytes), dtype="float32", always_2d=False)

    if isinstance(data, np.ndarray) and data.ndim > 1:
        data = np.mean(data, axis=1)

    if sr != SR:
        data = librosa.resample(data, orig_sr=sr, target_sr=SR)

    length_required = int(SR * DUR)
    if len(data) < length_required:
        data = np.pad(data, (0, length_required - len(data)))
    else:
        data = data[:length_required]

    return data.astype(np.float32)


def wav_to_logmel_tensor(y: np.ndarray) -> torch.Tensor:
    mel = librosa.feature.melspectrogram(
        y=y, sr=SR, n_fft=N_FFT, hop_length=HOP, n_mels=N_MELS
    )
    logmel = librosa.power_to_db(mel, ref=np.max)
    logmel = (logmel - logmel.mean()) / (logmel.std() + 1e-6)

    x = torch.tensor(logmel, dtype=torch.float32).unsqueeze(0).unsqueeze(0)
    x = x.repeat(1, 3, 1, 1)
    return x


def predict_audio(wav_bytes: bytes) -> np.ndarray:
    y = wav_bytes_to_signal(wav_bytes)
    x = wav_to_logmel_tensor(y).to(device)

    with torch.inference_mode():
        logits = audio_model(x)

    probs = to_probs(logits, T_AUDIO)
    return reorder(probs, AUDIO_CLASSES, CANON_CLASSES)


# -----------------------
# PAGE ROUTES
# -----------------------
@app.route("/")
def home():
    return render_template("landing.html", title="CalmSense | Home", user=get_current_user())


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username_or_email = request.form.get("username", "").strip()
        password = request.form.get("password", "").strip()

        if not username_or_email or not password:
            return render_template(
                "login.html",
                title="CalmSense | Login",
                error="Please enter both username/email and password."
            )

        conn = get_db()
        user = conn.execute("""
            SELECT * FROM users
            WHERE username = ? OR email = ?
        """, (username_or_email, username_or_email)).fetchone()
        conn.close()

        if user is None or not check_password_hash(user["password_hash"], password):
            return render_template(
                "login.html",
                title="CalmSense | Login",
                error="Invalid username/email or password."
            )

        session["user_id"] = user["id"]
        session["username"] = user["username"]
        return redirect(url_for("main_dashboard"))

    return render_template("login.html", title="CalmSense | Login", error=None)


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        full_name = request.form.get("full_name", "").strip()
        email = request.form.get("email", "").strip().lower()
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        confirm_password = request.form.get("confirm_password", "")
        terms = request.form.get("terms")

        if not all([full_name, email, username, password, confirm_password]):
            return render_template(
                "register.html",
                title="CalmSense | Register",
                error="Please fill all required fields.",
                field_error=False
            )

        if not terms:
            return render_template(
                "register.html",
                title="CalmSense | Register",
                error="Please agree to the system terms and account usage policy.",
                field_error=False
            )

        if len(password) < 6:
            return render_template(
                "register.html",
                title="CalmSense | Register",
                error="Password must be at least 6 characters.",
                field_error=True
            )

        if password != confirm_password:
            return render_template(
                "register.html",
                title="CalmSense | Register",
                error="Passwords do not match.",
                field_error=True
            )

        password_hash = generate_password_hash(password)

        try:
            conn = get_db()
            conn.execute("""
                INSERT INTO users (full_name, email, username, password_hash)
                VALUES (?, ?, ?, ?)
            """, (full_name, email, username, password_hash))
            conn.commit()

            user = conn.execute("""
                SELECT * FROM users WHERE username = ?
            """, (username,)).fetchone()
            conn.close()

            session["user_id"] = user["id"]
            session["username"] = user["username"]

            return redirect(url_for("main_dashboard"))

        except sqlite3.IntegrityError:
            return render_template(
                "register.html",
                title="CalmSense | Register",
                error="Username or email already exists.",
                field_error=False
            )

    return render_template(
        "register.html",
        title="CalmSense | Register",
        error=None,
        field_error=False
    )


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/main-dashboard")
@login_required
def main_dashboard():
    return render_template(
        "main_dashboard.html",
        title="CalmSense | Main Dashboard",
        user=get_current_user()
    )


@app.route("/face-dashboard")
@login_required
def face_dashboard():
    return render_template(
        "face_dashboard.html",
        title="CalmSense | Face Detection",
        user=get_current_user()
    )


@app.route("/audio-dashboard")
@login_required
def audio_dashboard():
    return render_template(
        "audio_dashboard.html",
        title="CalmSense | Audio Detection",
        user=get_current_user()
    )


@app.route("/fusion-dashboard")
@login_required
def fusion_dashboard():
    return render_template(
        "fusion_dashboard.html",
        title="CalmSense | Fusion Detection",
        user=get_current_user()
    )


@app.route("/live-dashboard")
@login_required
def live_dashboard():
    return render_template(
        "live_dashboard.html",
        title="CalmSense | Live Detection",
        user=get_current_user()
    )


@app.route("/reports")
@login_required
def reports():
    user = get_current_user()

    conn = get_db()

    rows = conn.execute("""
        SELECT id, mode, stress_level, confidence,
               low_prob, medium_prob, high_prob, created_at
        FROM predictions
        WHERE user_id = ?
        ORDER BY datetime(created_at) DESC
        LIMIT 100
    """, (user["id"],)).fetchall()

    stats = conn.execute("""
        SELECT
            COUNT(*) AS total_sessions,
            SUM(CASE WHEN stress_level = 'low' THEN 1 ELSE 0 END) AS low_count,
            SUM(CASE WHEN stress_level = 'medium' THEN 1 ELSE 0 END) AS medium_count,
            SUM(CASE WHEN stress_level = 'high' THEN 1 ELSE 0 END) AS high_count
        FROM predictions
        WHERE user_id = ?
    """, (user["id"],)).fetchone()

    conn.close()

    return render_template(
        "reports.html",
        title="CalmSense | Reports",
        user=user,
        predictions=rows,
        stats=stats
    )


# -----------------------
# API ROUTES
# -----------------------
@app.route("/predict_upload", methods=["POST"])
def predict_upload():
    try:
        face_file = request.files.get("face")
        audio_file = request.files.get("audio")

        p_face = None
        p_audio = None
        out = {"mode": "upload"}

        if face_file and face_file.filename:
            p_face = predict_face(face_file.read())
            out["face_probs"] = dict(zip(CANON_CLASSES, map(float, p_face)))
            face_pred, face_conf = pick_label(
                p_face, CANON_CLASSES, FACE_MIN_CONF, modality="face"
            )
            out["face_pred"] = face_pred
            out["face_conf"] = face_conf

        if audio_file and audio_file.filename:
            p_audio = predict_audio(audio_file.read())
            out["audio_probs"] = dict(zip(CANON_CLASSES, map(float, p_audio)))
            audio_pred, audio_conf = pick_label(
                p_audio, CANON_CLASSES, AUDIO_MIN_CONF, modality="audio"
            )
            out["audio_pred"] = audio_pred
            out["audio_conf"] = audio_conf

        if p_face is not None and p_audio is not None:
            p = fuse(p_face, p_audio)
            out["fusion_probs"] = dict(zip(CANON_CLASSES, map(float, p)))
            fusion_pred, fusion_conf = pick_label(
                p, CANON_CLASSES, FUSION_MIN_CONF, modality="fusion"
            )
            out["fusion_pred"] = fusion_pred
            out["fusion_conf"] = fusion_conf

        if p_face is None and p_audio is None:
            return jsonify({"error": "Upload at least one file (image or audio)."}), 400

        user_id = session.get("user_id")

        if user_id:
            if p_face is not None and p_audio is None:
                save_prediction(
                    user_id=user_id,
                    mode="Face Image",
                    label=out.get("face_pred"),
                    conf=out.get("face_conf", 0.0),
                    probs=out.get("face_probs", {})
                )

            elif p_audio is not None and p_face is None:
                save_prediction(
                    user_id=user_id,
                    mode="Audio File",
                    label=out.get("audio_pred"),
                    conf=out.get("audio_conf", 0.0),
                    probs=out.get("audio_probs", {})
                )

            elif p_face is not None and p_audio is not None:
                save_prediction(
                    user_id=user_id,
                    mode="Fusion Upload",
                    label=out.get("fusion_pred"),
                    conf=out.get("fusion_conf", 0.0),
                    probs=out.get("fusion_probs", {})
                )

        return jsonify(out)

    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return json_error(e, 500)


@app.route("/predict_frame", methods=["POST"])
def predict_frame():
    img_bytes = request.data
    if not img_bytes:
        return jsonify({"error": "No image bytes"}), 400

    try:
        p_face = predict_face(img_bytes)
        latest["face"] = p_face
        latest["t_face"] = time.time()

        face_pred, face_conf = pick_label(
            p_face, CANON_CLASSES, FACE_MIN_CONF, modality="face"
        )

        out = {
            "mode": "webcam",
            "face_probs": dict(zip(CANON_CLASSES, map(float, p_face))),
            "face_pred": face_pred,
            "face_conf": face_conf,
        }

        if latest["audio"] is not None and (time.time() - latest["t_audio"] <= 10):
            p = fuse(p_face, latest["audio"])
            out["fusion_probs"] = dict(zip(CANON_CLASSES, map(float, p)))
            fusion_pred, fusion_conf = pick_label(
                p, CANON_CLASSES, FUSION_MIN_CONF, modality="fusion"
            )
            out["fusion_pred"] = fusion_pred
            out["fusion_conf"] = fusion_conf

        user_id = session.get("user_id")
        if user_id and should_save_live(user_id, "Live Camera", cooldown_seconds=60):
            save_prediction(
                user_id=user_id,
                mode="Live Camera",
                label=out.get("face_pred"),
                conf=out.get("face_conf", 0.0),
                probs=out.get("face_probs", {})
            )

        return jsonify(out)

    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return json_error(e, 500)


@app.route("/predict_audio_chunk", methods=["POST"])
def predict_audio_chunk():
    wav_bytes = request.data
    if not wav_bytes:
        return jsonify({"error": "No audio bytes"}), 400

    try:
        p_audio = predict_audio(wav_bytes)
        latest["audio"] = p_audio
        latest["t_audio"] = time.time()

        audio_pred, audio_conf = pick_label(
            p_audio, CANON_CLASSES, AUDIO_MIN_CONF, modality="audio"
        )

        out = {
            "mode": "mic",
            "audio_probs": dict(zip(CANON_CLASSES, map(float, p_audio))),
            "audio_pred": audio_pred,
            "audio_conf": audio_conf,
        }

        if latest["face"] is not None and (time.time() - latest["t_face"] <= 10):
            p = fuse(latest["face"], p_audio)
            out["fusion_probs"] = dict(zip(CANON_CLASSES, map(float, p)))
            fusion_pred, fusion_conf = pick_label(
                p, CANON_CLASSES, FUSION_MIN_CONF, modality="fusion"
            )
            out["fusion_pred"] = fusion_pred
            out["fusion_conf"] = fusion_conf

        user_id = session.get("user_id")

        if user_id and should_save_live(user_id, "Live Microphone", cooldown_seconds=60):
            save_prediction(
                user_id=user_id,
                mode="Live Microphone",
                label=out.get("audio_pred"),
                conf=out.get("audio_conf", 0.0),
                probs=out.get("audio_probs", {})
            )

        if user_id and "fusion_probs" in out and should_save_live(user_id, "Live Fusion", cooldown_seconds=60):
            save_prediction(
                user_id=user_id,
                mode="Live Fusion",
                label=out.get("fusion_pred"),
                conf=out.get("fusion_conf", 0.0),
                probs=out.get("fusion_probs", {})
            )

        return jsonify(out)

    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return json_error(e, 500)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)

    