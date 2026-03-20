from pathlib import Path
import random
import shutil

random.seed(42)

# CHANGE THESE PATHS IF NEEDED

FACE_SRC  = Path(r"C:\Users\Asus\Desktop\multimodal_stress_app\data\paired_fusion_source_face")
AUDIO_SRC = Path(r"C:\Users\Asus\Desktop\multimodal_stress_app\data\paired_fusion_source_audio")

OUT_DIR   = Path(r"C:\Users\Asus\Desktop\multimodal_stress_app\data\paired_fusion_test")

CLASSES = ["low", "medium", "high"]
N_PER_CLASS = 100   # 100 pairs per class

# Create output folders
for c in CLASSES:
    (OUT_DIR / c).mkdir(parents=True, exist_ok=True)

for c in CLASSES:

    face_files = list((FACE_SRC / c).glob("*.*"))
    audio_files = list((AUDIO_SRC / c).glob("*.wav"))

    random.shuffle(face_files)
    random.shuffle(audio_files)

    if len(face_files) < N_PER_CLASS or len(audio_files) < N_PER_CLASS:
        raise RuntimeError(f"Not enough files in class {c}")

    for i in range(N_PER_CLASS):

        face_src = face_files[i]
        audio_src = audio_files[i]

        face_dst = OUT_DIR / c / f"face_{i:04d}{face_src.suffix}"
        audio_dst = OUT_DIR / c / f"audio_{i:04d}.wav"

        shutil.copy2(face_src, face_dst)
        shutil.copy2(audio_src, audio_dst)

    print(f"{c} done")

print("Finished creating paired fusion test dataset")