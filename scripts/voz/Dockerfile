# Servidor de voz do narrador: clone (Qwen3-TTS) e voz padrão (Piper), só CPU. Para GPU, troque o índice do PyTorch e use VOZ_DISPOSITIVO=cuda:0.
FROM python:3.12-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg libsndfile1 sox \
 && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir torch torchaudio --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir qwen-tts soundfile

# Voz padrão: Piper pt_BR-cadu-medium. Dataset e base (rdh) em CC0; use a cópia atual, afinada na base rdh.
RUN pip install --no-cache-dir piper-tts==1.8.0 \
 && mkdir -p /vozes \
 && python -m piper.download_voices --data-dir /vozes pt_BR-cadu-medium

# Boca do avatar: Rhubarb Lip Sync 1.14.0 (MIT).
RUN python -c "import urllib.request; urllib.request.urlretrieve('https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v1.14.0/Rhubarb-Lip-Sync-1.14.0-Linux.zip', '/tmp/rhubarb.zip')" \
 && python -m zipfile -e /tmp/rhubarb.zip /opt \
 && mv /opt/Rhubarb-Lip-Sync-1.14.0-Linux /opt/rhubarb \
 && chmod 755 /opt/rhubarb/rhubarb \
 && rm /tmp/rhubarb.zip

COPY servidor.py /app/servidor.py
ENV HF_HOME=/hf PYTHONUNBUFFERED=1
EXPOSE 8765
CMD ["python", "/app/servidor.py"]
