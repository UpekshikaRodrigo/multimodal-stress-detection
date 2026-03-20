@echo off
echo ================================
echo Multimodal Stress Detection App
echo Starting Application...
echo ================================

cd /d %~dp0

echo Activating virtual environment...
call venv\Scripts\activate

echo Installing requirements...
pip install -r requirements.txt

echo Starting Flask server...
python app.py

pause