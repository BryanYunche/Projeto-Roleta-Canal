# Kokoro-82M em ONNX: voz pronta em português, só CPU. O modelo baixa na imagem (~310 MB).
FROM python:3.12-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends espeak-ng libsndfile1 \
 && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir "kokoro-onnx>=0.4.7" soundfile

RUN mkdir -p /model \
 && python -c "import urllib.request; urllib.request.urlretrieve('https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx', '/model/kokoro-v1.0.onnx'); urllib.request.urlretrieve('https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin', '/model/voices-v1.0.bin')"

COPY servidor.py /app/servidor.py
ENV PYTHONUNBUFFERED=1
EXPOSE 8767
CMD ["python", "/app/servidor.py"]
