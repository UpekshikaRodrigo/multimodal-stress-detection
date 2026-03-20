from torchvision import datasets
from pathlib import Path

DATA_DIR = Path(r"D:\multimoda_stress_detection\data\paired_fusion_source_face")  # change to your face train root
ds = datasets.ImageFolder(DATA_DIR)
print("class_to_idx:", ds.class_to_idx)
print("classes:", ds.classes)