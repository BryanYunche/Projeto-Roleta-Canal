"""
Servidor de voz do narrador: clona uma voz com o Qwen3-TTS, ou usa a voz padrão, e devolve WAV.

    GET  /saude  -> {"ok": true, "modelo": ..., "dispositivo": ...}
    POST /boca   {"audio_b64": "..."} -> {"boca": [{"t": 0.12, "forma": "D"}]}  (Rhubarb Lip Sync)
    POST /falar  {"texto": "...", "ref_audio_b64": "<wav/mp3 em base64>", "ref_texto": "...", "idioma": "Portuguese"}
                 -> audio/wav  (cabeçalho X-Segundos-Gerando com o tempo de geração)

Sem ref_audio_b64, usa a voz padrão em português (Piper), que dispensa gravação.
O áudio de referência vai em base64 para o mesmo servidor rodar local (Docker, CPU)
ou num GPU remoto (Colab/RunPod) sem compartilhar arquivos. O prompt de clonagem de
cada referência fica em memória, então só a primeira fala de uma voz paga esse custo.

Variáveis: VOZ_MODELO (padrão Qwen/Qwen3-TTS-12Hz-0.6B-Base), VOZ_DISPOSITIVO (cpu|cuda:0),
VOZ_PORTA (8765), VOZ_PADRAO (arquivo .onnx da voz padrão), VOZ_THREADS (threads do PyTorch na CPU).
"""

import base64
import hashlib
import io
import json
import os
import subprocess
import tempfile
import threading
import time
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import soundfile as sf

MODELO = os.environ.get("VOZ_MODELO", "Qwen/Qwen3-TTS-12Hz-0.6B-Base")
DISPOSITIVO = os.environ.get("VOZ_DISPOSITIVO", "cpu")
PORTA = int(os.environ.get("VOZ_PORTA", "8765"))
RHUBARB = os.environ.get("RHUBARB", "/opt/rhubarb/rhubarb")
VOZ_PADRAO = os.environ.get("VOZ_PADRAO", "/vozes/pt_BR-faber-medium.onnx")

# Cada motor carrega no primeiro uso: quem só testa com a voz padrão não espera o Qwen.
_qwen = None
_piper = None
prompts: dict[str, object] = {}
trava = threading.Lock()  # o modelo não é thread-safe: uma fala por vez
trava_piper = threading.Lock()


def qwen():
    """Modelo de clonagem. Chame com `trava` adquirida."""
    global _qwen
    if _qwen is None:
        import torch
        from qwen_tts import Qwen3TTSModel

        if os.environ.get("VOZ_THREADS"):
            torch.set_num_threads(int(os.environ["VOZ_THREADS"]))
        print(f"[voz] carregando {MODELO} em {DISPOSITIVO}…", flush=True)
        inicio = time.time()
        _qwen = Qwen3TTSModel.from_pretrained(
            MODELO,
            device_map=DISPOSITIVO,
            # bfloat16 só compensa em GPU; na CPU o float32 é o caminho seguro.
            dtype=torch.bfloat16 if DISPOSITIVO.startswith("cuda") else torch.float32,
        )
        print(f"[voz] modelo pronto em {time.time() - inicio:.1f}s", flush=True)
    return _qwen


def falar_padrao(texto: str) -> bytes:
    """Voz padrão (Piper): leve, sem clonagem."""
    global _piper
    from piper import PiperVoice

    with trava_piper:
        if _piper is None:
            if not os.path.exists(VOZ_PADRAO):
                raise RuntimeError(f"Voz padrão não instalada neste servidor ({VOZ_PADRAO}).")
            _piper = PiperVoice.load(VOZ_PADRAO)
        saida = io.BytesIO()
        with wave.open(saida, "wb") as wav:
            _piper.synthesize_wav(texto, wav)
    return saida.getvalue()


def boca(audio: bytes) -> list[dict]:
    """Formas de boca ao longo do áudio. O reconhecedor fonético não depende do idioma."""
    with tempfile.TemporaryDirectory() as pasta:
        entrada, wav = os.path.join(pasta, "entrada"), os.path.join(pasta, "fala.wav")
        with open(entrada, "wb") as arquivo:
            arquivo.write(audio)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", entrada, "-ac", "1", "-ar", "16000", wav], check=True, timeout=60)
        saida = subprocess.run(
            [RHUBARB, "-r", "phonetic", "-f", "json", "--extendedShapes", "GHX", "-q", wav],
            check=True, capture_output=True, timeout=300,
        )
    return [{"t": marca["start"], "forma": marca["value"]} for marca in json.loads(saida.stdout)["mouthCues"]]


def prompt_da_voz(ref_b64: str, ref_texto: str):
    chave = hashlib.sha1((ref_b64 + "\n" + ref_texto).encode()).hexdigest()
    if chave not in prompts:
        with tempfile.NamedTemporaryFile(suffix=".audio", delete=False) as arquivo:
            arquivo.write(base64.b64decode(ref_b64))
            caminho = arquivo.name
        try:
            prompts[chave] = qwen().create_voice_clone_prompt(ref_audio=caminho, ref_text=ref_texto, x_vector_only_mode=False)
        finally:
            os.unlink(caminho)
    return prompts[chave]


class Handler(BaseHTTPRequestHandler):
    def _json(self, status: int, corpo: dict):
        dados = json.dumps(corpo).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(dados)))
        self.end_headers()
        self.wfile.write(dados)

    def do_GET(self):
        if self.path == "/saude":
            self._json(200, {"ok": True, "modelo": MODELO, "dispositivo": DISPOSITIVO, "voz_padrao": os.path.exists(VOZ_PADRAO)})
        else:
            self._json(404, {"erro": "rota desconhecida"})

    def do_POST(self):
        if self.path == "/boca":
            try:
                corpo = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0"))) or b"{}")
                self._json(200, {"boca": boca(base64.b64decode(corpo["audio_b64"]))})
            except Exception as erro:
                self._json(500, {"erro": f"{type(erro).__name__}: {erro}"})
            return
        if self.path != "/falar":
            self._json(404, {"erro": "rota desconhecida"})
            return
        try:
            corpo = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0"))) or b"{}")
            texto = str(corpo.get("texto", "")).strip()
            ref_b64 = str(corpo.get("ref_audio_b64", ""))
            ref_texto = str(corpo.get("ref_texto", "")).strip()
            if not texto:
                self._json(400, {"erro": "Envie o texto da fala."})
                return
            if ref_b64 and not ref_texto:
                self._json(400, {"erro": "Para clonar a voz, envie também ref_texto."})
                return
            if ref_b64:
                with trava:
                    modelo = qwen()
                    inicio = time.time()
                    wavs, sr = modelo.generate_voice_clone(
                        text=texto,
                        language=corpo.get("idioma", "Portuguese"),
                        voice_clone_prompt=prompt_da_voz(ref_b64, ref_texto),
                    )
                    gasto = time.time() - inicio
                saida = io.BytesIO()
                sf.write(saida, wavs[0], sr, format="WAV")
                dados = saida.getvalue()
            else:
                inicio = time.time()
                dados = falar_padrao(texto)
                gasto = time.time() - inicio
            self.send_response(200)
            self.send_header("Content-Type", "audio/wav")
            self.send_header("Content-Length", str(len(dados)))
            self.send_header("X-Segundos-Gerando", f"{gasto:.2f}")
            self.end_headers()
            self.wfile.write(dados)
            print(f"[voz] {len(texto)} caracteres em {gasto:.1f}s", flush=True)
        except Exception as erro:  # devolve o erro para o estúdio mostrar
            self._json(500, {"erro": f"{type(erro).__name__}: {erro}"})

    def log_message(self, *_):
        pass


print(f"[voz] ouvindo em http://0.0.0.0:{PORTA}", flush=True)
ThreadingHTTPServer(("0.0.0.0", PORTA), Handler).serve_forever()
