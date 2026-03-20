import sys
from pathlib import Path
import re
import csv
import numpy as np
import matplotlib.pyplot as plt
from sklearn.metrics import classification_report

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
)

# ---------------------------------------------------------
# Make sure we can import app.py from project root
# ---------------------------------------------------------
ROOT = Path(__file__).resolve().parents[1]
sys.path.append(str(ROOT))

from app import predict_face, predict_audio, fuse, CANON_CLASSES


# ---------------------------------------------------------
# CONFIG
# ---------------------------------------------------------
PAIRED_DIR = ROOT / "data" / "paired_fusion_test"
CLASS_DIRS = ["low", "medium", "high"]

IMG_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
AUD_EXTS = {".wav"}

OUT_DIR = ROOT / "outputs" / "eval_fusion"
OUT_DIR.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------
# HELPERS
# ---------------------------------------------------------
def idx_from_name(p: Path):
    """
    Extract numeric index from filenames like:
    face_0007.jpg  -> 7
    audio_0007.wav -> 7
    """
    m = re.search(r"_(\d+)$", p.stem)
    return int(m.group(1)) if m else None


def list_files(folder: Path, exts):
    if not folder.exists():
        return []
    return [p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in exts]


def build_test_samples():
    """
    Build paired samples by matching image/audio index
    inside each class folder.
    """
    samples = []

    for label in CLASS_DIRS:
        folder = PAIRED_DIR / label

        imgs = list_files(folder, IMG_EXTS)
        auds = list_files(folder, AUD_EXTS)

        img_map = {}
        for p in imgs:
            i = idx_from_name(p)
            if i is not None:
                img_map[i] = p

        aud_map = {}
        for p in auds:
            i = idx_from_name(p)
            if i is not None:
                aud_map[i] = p

        common = sorted(set(img_map.keys()) & set(aud_map.keys()))

        for i in common:
            samples.append((img_map[i], aud_map[i], label))

    return samples


def safe_probs(p):
    """
    Ensure output is a 1D probability vector with correct length.
    """
    p = np.asarray(p, dtype=np.float32).reshape(-1)
    if p.shape[0] != len(CANON_CLASSES):
        raise ValueError(
            f"Expected probability vector length {len(CANON_CLASSES)}, got {p.shape}"
        )
    return p


def probs_to_label(p):
    p = safe_probs(p)
    return CANON_CLASSES[int(np.argmax(p))]


def eval_metrics(y_true, y_pred):
    acc = accuracy_score(y_true, y_pred)
    prec = precision_score(y_true, y_pred, average="macro", zero_division=0)
    rec = recall_score(y_true, y_pred, average="macro", zero_division=0)
    f1 = f1_score(y_true, y_pred, average="macro", zero_division=0)
    cm = confusion_matrix(y_true, y_pred, labels=CANON_CLASSES)
    return acc, prec, rec, f1, cm


def save_summary_csv(face_m, audio_m, fusion_m):
    out_path = OUT_DIR / "summary_metrics.csv"
    with open(out_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["Model", "Accuracy", "Precision", "Recall", "MacroF1"])
        writer.writerow(["Face", f"{face_m[0]:.4f}", f"{face_m[1]:.4f}", f"{face_m[2]:.4f}", f"{face_m[3]:.4f}"])
        writer.writerow(["Audio", f"{audio_m[0]:.4f}", f"{audio_m[1]:.4f}", f"{audio_m[2]:.4f}", f"{audio_m[3]:.4f}"])
        writer.writerow(["Fusion", f"{fusion_m[0]:.4f}", f"{fusion_m[1]:.4f}", f"{fusion_m[2]:.4f}", f"{fusion_m[3]:.4f}"])
    return out_path


def save_confusion_matrix(cm, title, filename):
    """
    Save a confusion matrix figure for Face / Audio / Fusion.
    """
    out_path = OUT_DIR / filename

    fig, ax = plt.subplots(figsize=(6, 5))
    im = ax.imshow(cm, interpolation="nearest", cmap="Blues")
    fig.colorbar(im, ax=ax)

    ax.set_title(title)
    ax.set_xlabel("Predicted Label")
    ax.set_ylabel("True Label")
    ax.set_xticks(np.arange(len(CANON_CLASSES)))
    ax.set_yticks(np.arange(len(CANON_CLASSES)))
    ax.set_xticklabels(CANON_CLASSES)
    ax.set_yticklabels(CANON_CLASSES)

    thresh = cm.max() / 2.0 if cm.max() > 0 else 0.5
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(
                j, i, str(cm[i, j]),
                ha="center",
                va="center",
                color="white" if cm[i, j] > thresh else "black"
            )

    fig.tight_layout()
    fig.savefig(out_path, dpi=200, bbox_inches="tight")
    plt.close(fig)

    return out_path



def save_model_performance_chart(face_m, audio_m, fusion_m):
    """
    Create a bar chart comparing Face, Audio, and Fusion model performance.
    """
    metrics = ["Accuracy", "Precision", "Recall", "Macro-F1"]

    face_vals = [face_m[0], face_m[1], face_m[2], face_m[3]]
    audio_vals = [audio_m[0], audio_m[1], audio_m[2], audio_m[3]]
    fusion_vals = [fusion_m[0], fusion_m[1], fusion_m[2], fusion_m[3]]

    x = np.arange(len(metrics))
    width = 0.25

    fig, ax = plt.subplots(figsize=(8,5))

    ax.bar(x - width, face_vals, width, label="Face Model")
    ax.bar(x, audio_vals, width, label="Audio Model")
    ax.bar(x + width, fusion_vals, width, label="Fusion Model")

    ax.set_ylabel("Score")
    ax.set_title("Model Performance Comparison")
    ax.set_xticks(x)
    ax.set_xticklabels(metrics)
    ax.set_ylim(0,1)
    ax.legend()

    fig.tight_layout()

    out_path = OUT_DIR / "model_performance_comparison.png"
    fig.savefig(out_path, dpi=200)
    plt.close(fig)

    return out_path

def save_fusion_class_performance(y_true, y_pred):
    """
    Create a bar chart showing class-wise F1 score for the fusion model.
    """
    report = classification_report(
        y_true,
        y_pred,
        labels=CANON_CLASSES,
        target_names=CANON_CLASSES,
        output_dict=True,
        zero_division=0
    )

    classes = CANON_CLASSES
    f1_scores = [report[c]["f1-score"] for c in classes]

    fig, ax = plt.subplots(figsize=(6,4))

    ax.bar(classes, f1_scores)

    ax.set_ylim(0,1)
    ax.set_ylabel("F1 Score")
    ax.set_title("Fusion Model Class Prediction Performance")

    for i,v in enumerate(f1_scores):
        ax.text(i, v+0.02, f"{v:.2f}", ha='center')

    fig.tight_layout()

    out_path = OUT_DIR / "fusion_class_performance.png"
    fig.savefig(out_path, dpi=200)
    plt.close(fig)

    return out_path


# ---------------------------------------------------------
# MAIN
# ---------------------------------------------------------
def main():
    print("ROOT      :", ROOT)
    print("PAIRED_DIR:", PAIRED_DIR)
    print("OUT_DIR   :", OUT_DIR)
    print("CLASSES   :", CANON_CLASSES)

    if not PAIRED_DIR.exists():
        print(f"\n❌ PAIRED_DIR not found: {PAIRED_DIR}")
        return

    samples = build_test_samples()

    if len(samples) == 0:
        print("\n❌ No paired samples found.")
        print("Expected example: low/face_0001.jpg and low/audio_0001.wav")
        return

    counts = {c: 0 for c in CLASS_DIRS}
    for _, _, label in samples:
        counts[label] += 1

    print("\n✅ Paired sample counts:", counts)
    print("✅ Total paired samples:", len(samples))

    y_true, y_face, y_audio, y_fusion = [], [], [], []

    for face_path, audio_path, label in samples:
        face_bytes = face_path.read_bytes()
        audio_bytes = audio_path.read_bytes()

        p_face = safe_probs(predict_face(face_bytes))
        p_audio = safe_probs(predict_audio(audio_bytes))
        p_fuse = safe_probs(fuse(p_face, p_audio))

        y_true.append(label)
        y_face.append(probs_to_label(p_face))
        y_audio.append(probs_to_label(p_audio))
        y_fusion.append(probs_to_label(p_fuse))

    face_m = eval_metrics(y_true, y_face)
    audio_m = eval_metrics(y_true, y_audio)
    fusion_m = eval_metrics(y_true, y_fusion)

    print("\n" + "=" * 70)
    print("FINAL SUMMARY TABLE")
    print("=" * 70)
    print("Model\tAccuracy\tPrecision\tRecall\tMacroF1")
    print(f"Face\t{face_m[0]:.4f}\t{face_m[1]:.4f}\t{face_m[2]:.4f}\t{face_m[3]:.4f}")
    print(f"Audio\t{audio_m[0]:.4f}\t{audio_m[1]:.4f}\t{audio_m[2]:.4f}\t{audio_m[3]:.4f}")
    print(f"Fusion\t{fusion_m[0]:.4f}\t{fusion_m[1]:.4f}\t{fusion_m[2]:.4f}\t{fusion_m[3]:.4f}")

    summary_csv = save_summary_csv(face_m, audio_m, fusion_m)
    perf_chart = save_model_performance_chart(face_m, audio_m, fusion_m)
    class_perf = save_fusion_class_performance(y_true, y_fusion)

    face_cm_img = save_confusion_matrix(
        face_m[4],
        "Face Model Confusion Matrix",
        "face_confusion_matrix.png"
    )

    audio_cm_img = save_confusion_matrix(
        audio_m[4],
        "Audio Model Confusion Matrix",
        "audio_confusion_matrix.png"
    )

    fusion_cm_img = save_confusion_matrix(
        fusion_m[4],
        "Fusion Model Confusion Matrix",
        "fusion_confusion_matrix.png"
    )

    print("\nSaved files:")
    print(" -", summary_csv)
    print(" -", face_cm_img)
    print(" -", audio_cm_img)
    print(" -", fusion_cm_img)
    print(" -", perf_chart)
    print(" -", class_perf)


if __name__ == "__main__":
    main()