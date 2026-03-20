import torch, numpy as np
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image

STRESS =  ["low", "medium", "high"]
FACE_PT = "models/BEST_FACE_MODEL.pt"
IMG_PATH = "ha.jpg"   # use the same image

device = "cpu"

m = models.efficientnet_b0(weights=None)
m.classifier[1] = nn.Linear(m.classifier[1].in_features, 3)
m.load_state_dict(torch.load(FACE_PT, map_location=device))
m.eval()

tfm = transforms.Compose([
    transforms.Grayscale(num_output_channels=3),
    transforms.Resize((224,224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406],[0.229,0.224,0.225])
])

img = Image.open(IMG_PATH).convert("RGB")
x = tfm(img).unsqueeze(0)

with torch.no_grad():
    logits = m(x).squeeze().numpy()

# stable softmax
logits = logits - logits.max()
probs = np.exp(logits) / (np.exp(logits).sum() + 1e-9)

print("logits:", logits)
print("probs :", probs)
print("pred  :", STRESS[int(probs.argmax())])
print("as dict:", {c: float(p) for c,p in zip(STRESS, probs)})