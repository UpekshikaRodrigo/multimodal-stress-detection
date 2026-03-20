from pathlib import Path
import numpy as np

import torch
import torch.nn as nn
from torchvision import models

import librosa

# -----------------------
# CONFIG
# -----------------------
STRESS_CLASSES = ["high", "low", "medium"]
MODEL_PATH = Path("models/BEST_AUDIO_MODEL.pt")

# MUST match your training settings
SR = 16000
DUR = 4.0
N_MELS = 64
N_FFT = 512
HOP = 160

device = torch.device("cpu")
torch.set_num_threads(4)

# -----------------------
# MODEL
# -----------------------
def build_audio_model():
    m = models.resnet18(weights=None)
    m.conv1 = nn.Conv2d(3, 64, kernel_size=7, stride=2, padding=3, bias=False)
    m.fc = nn.Linear(m.fc.in_features, 3)
    return m

# -----------------------
# AUDIO PREPROCESS
# -----------------------
def wav_to_fixed(y: np.ndarray) -> np.ndarray:
    """Pad/trim to exactly DUR seconds at SR."""
    L = int(SR * DUR)
    if len(y) < L:
        y = np.pad(y, (0, L - len(y)))
    else:
        y = y[:L]
    return y.astype(np.float32)

def wav_to_logmel_tensor(y: np.ndarray) -> torch.Tensor:
    """Create normalized log-mel and return tensor (1,3,mels,time)."""
    mel = librosa.feature.melspectrogram(
        y=y, sr=SR, n_fft=N_FFT, hop_length=HOP, n_mels=N_MELS
    )
    logmel = librosa.power_to_db(mel, ref=np.max)

    # normalize per-sample (MUST match training)
    logmel = (logmel - logmel.mean()) / (logmel.std() + 1e-6)

    x = torch.tensor(logmel, dtype=torch.float32).unsqueeze(0)  # (1, mels, time)
    x = x.unsqueeze(0)  # (1, 1, mels, time)
    x = x.repeat(1, 3, 1, 1)  # (1, 3, mels, time)
    return x

def load_audio(path: Path) -> np.ndarray:
    """
    Robust loader:
    - resample to SR
    - force mono
    - pad/trim to fixed length
    """
    y, _ = librosa.load(str(path), sr=SR, mono=True)  # mono=True is important
    y = wav_to_fixed(y)
    return y

# -----------------------
# PREDICT
# -----------------------
def predict_wav(path: Path):
    y = load_audio(path)
    x = wav_to_logmel_tensor(y).to(device)

    # Debug: confirm shape matches training
    print("✅ logmel tensor shape:", tuple(x.shape), "(should be 1, 3, 64, T)")

    with torch.inference_mode():
        logits = model(x)                      # torch tensor (1,3)
        probs = torch.softmax(logits, dim=1)   # torch softmax (safer)
        probs = probs.cpu().numpy().reshape(-1)

    pred = int(np.argmax(probs))
    return pred, probs

# -----------------------
# MAIN
# -----------------------
if __name__ == "__main__":
    # Check model exists
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"❌ Missing model: {MODEL_PATH.resolve()}")

    # Check sample exists
    wav_path = Path("sample.wav")  # put a real WAV here
    if not wav_path.exists():
        raise FileNotFoundError(
            f"❌ Missing sample.wav.\n"
            f"Put a WAV file here:\n{wav_path.resolve()}\n\n"
            f"Tip: copy any RAVDESS wav and rename it to sample.wav"
        )

    # Load model
    model = build_audio_model()
    state = torch.load(MODEL_PATH, map_location=device)
    model.load_state_dict(state)
    model.to(device).eval()

    print("✅ Audio model loaded:", MODEL_PATH)

    # Predict
    pred, probs = predict_wav(wav_path)
    print("Predicted:", STRESS_CLASSES[pred])
    print("Probs:", {c: float(p) for c, p in zip(STRESS_CLASSES, probs)})