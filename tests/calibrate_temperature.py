import sys
from pathlib import Path
import numpy as np
import torch
from sklearn.metrics import log_loss

ROOT = Path(__file__).resolve().parents[1]
sys.path.append(str(ROOT))

from app import (
    face_model, audio_model, face_tfms, wav_to_logmel_tensor, wav_bytes_to_signal,
    crop_biggest_face_safe, CANON_CLASSES
)

import io
from PIL import Image

device = torch.device("cpu")

PAIRED_DIR = ROOT / "data" / "paired_fusion"
CLASSES = ["low", "medium", "high"]
IMG_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
AUD_EXTS = {".wav"}

def stem_map(folder: Path, exts):
    d = {}
    for p in folder.iterdir():
        if p.is_file() and p.suffix.lower() in exts:
            d[p.stem] = p
    return d

def build_samples():
    samples = []
    for label in CLASSES:
        folder = PAIRED_DIR / label
        imgs = stem_map(folder, IMG_EXTS)
        auds = stem_map(folder, AUD_EXTS)
        common = sorted(set(imgs.keys()) & set(auds.keys()))
        for s in common:
            samples.append((imgs[s], auds[s], label))
    return samples

label_to_idx = {c:i for i,c in enumerate(CANON_CLASSES)}

@torch.no_grad()
def face_logits(img_bytes: bytes):
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    cropped, found = crop_biggest_face_safe(img)
    if not found:
        cropped = img
    x = face_tfms(cropped).unsqueeze(0)
    logits = face_model(x)
    return logits.cpu().numpy().reshape(-1)

@torch.no_grad()
def audio_logits(wav_bytes: bytes):
    y = wav_bytes_to_signal(wav_bytes)
    x = wav_to_logmel_tensor(y)
    logits = audio_model(x)
    return logits.cpu().numpy().reshape(-1)

def softmax_T(logits, T):
    z = logits / T
    z = z - np.max(z)
    e = np.exp(z)
    return e / (e.sum() + 1e-9)

def find_best_T(logits_list, y_true):
    # grid search (fast)
    Ts = np.linspace(0.5, 5.0, 91)
    best = (None, 1e9)
    for T in Ts:
        probs = np.array([softmax_T(l, T) for l in logits_list])
        loss = log_loss(y_true, probs, labels=[0,1,2])
        if loss < best[1]:
            best = (T, loss)
    return best

def main():
    samples = build_samples()
    if not samples:
        print("No paired samples found.")
        return

    y = []
    face_L = []
    audio_L = []

    for img_p, wav_p, lab in samples:
        y.append(label_to_idx[lab])
        face_L.append(face_logits(img_p.read_bytes()))
        audio_L.append(audio_logits(wav_p.read_bytes()))

    T_face, loss_face = find_best_T(face_L, y)
    T_audio, loss_audio = find_best_T(audio_L, y)

    print("✅ Best temperature (Face):", round(T_face,3), "NLL:", round(loss_face,4))
    print("✅ Best temperature (Audio):", round(T_audio,3), "NLL:", round(loss_audio,4))

    print("\nPut these into app.py:")
    print(f"T_FACE = {T_face:.3f}")
    print(f"T_AUDIO = {T_audio:.3f}")

if __name__ == "__main__":
    main()