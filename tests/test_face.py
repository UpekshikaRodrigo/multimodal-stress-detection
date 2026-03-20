import torch, torch.nn as nn
from torchvision import models, transforms
from PIL import Image

STRESS = ["high", "low", "medium"]
MODEL_PATH = "models/BEST_FACE_MODEL.pt"

def build_face():
    m = models.efficientnet_b0(weights=None)
    m.classifier[1] = nn.Linear(m.classifier[1].in_features, 3)
    return m

tfm = transforms.Compose([
    transforms.Grayscale(num_output_channels=3),
    transforms.Resize((224,224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406],[0.229,0.224,0.225])
])

m = build_face()
m.load_state_dict(torch.load(MODEL_PATH, map_location="cpu"))
m.eval()

img = Image.open("sample_face.jpg").convert("RGB")
x = tfm(img).unsqueeze(0)

with torch.no_grad():
    logits = m(x)
    pred = logits.argmax(1).item()

print("Face predicted:", STRESS[pred])