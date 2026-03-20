# Use Python base image
FROM python:3.10-slim

# Avoid python buffering
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# System deps needed for: opencv, librosa, soundfile
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libsndfile1 \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first (faster rebuilds)
COPY requirements.txt /app/

RUN pip install --no-cache-dir --default-timeout=1000 -r requirements.txt && \
    pip install --no-cache-dir --default-timeout=1000 torch==2.3.1+cpu torchvision==0.18.1+cpu --index-url https://download.pytorch.org/whl/cpu

# Copy the rest of the project
COPY . /app/

EXPOSE 5000

CMD ["python", "app.py"]