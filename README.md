# Multimodal Stress Detection System

This project detects stress using facial expressions and speech signals.

Models:
- Face: EfficientNet-B0
- Audio: ResNet18 with Log-Mel Spectrogram
- Fusion: Late fusion weighted averaging

Run the system:

1. Install requirements
pip install -r requirements.txt

2. Run the app
python app.py

3. Open browser
http://127.0.0.1:5000