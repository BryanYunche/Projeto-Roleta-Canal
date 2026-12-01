# Voz com emoção (Chatterbox Multilingual pt-BR, só CPU). Separada de scripts/voz porque fixa outras versões de torch e transformers.
FROM python:3.11-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends git ffmpeg libsndfile1 \
 && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu

# Sem gradio, que o pacote lista mas só a demonstração usa.
RUN pip install --no-cache-dir "setuptools<81" "numpy<2" librosa==0.11.0 s3tokenizer transformers==5.2.0 diffusers==0.29.0 \
      conformer==0.3.2 safetensors==0.5.3 spacy-pkuseg pykakasi==2.3.0 pyloudnorm omegaconf soundfile \
 && pip install --no-cache-dir "resemble-perth @ git+https://github.com/resemble-ai/Perth.git@ff1c8ac55a976971245cdd53c18d6131ca00d993" \
 && pip install --no-cache-dir --no-deps "git+https://github.com/resemble-ai/chatterbox.git@ab55923c27757c90cfcc407baa57dc25a7d25217"

COPY servidor.py /app/servidor.py
ENV HF_HOME=/hf PYTHONUNBUFFERED=1
EXPOSE 8766
CMD ["python", "/app/servidor.py"]
