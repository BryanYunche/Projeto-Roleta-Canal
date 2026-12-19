"""
Voz pronta em português com o Kokoro-82M (ONNX). Rápida na CPU, sem clonagem.

    GET  /saude -> {"ok": true, "modelo": "kokoro-82m", "dispositivo": "cpu", "vozes": [...]}
    GET  /vozes -> {"vozes": [{"id": "pf_dora", "jeito": "..."}]}
    POST /falar {"texto": "...", "voz": "pf_dora", "velocidade": 1.08}
                -> audio/wav

Variáveis: VOZ_PORTA (8767), KOKORO_MODELO, KOKORO_VOZES, KOKORO_VOZ (padrão pf_dora).
"""

import io
import json
import os
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import soundfile as sf

PORTA = int(os.environ.get("VOZ_PORTA", "8767"))
MODELO = os.environ.get("KOKORO_MODELO", "/model/kokoro-v1.0.onnx")
VOZES_ARQUIVO = os.environ.get("KOKORO_VOZES", "/model/voices-v1.0.bin")
VOZ_PADRAO = os.environ.get("KOKORO_VOZ", "pf_dora")
# Um pouco acima de 1: fala de shorts soa mais solta, sem atropelar.
VELOCIDADE_PADRAO = float(os.environ.get("KOKORO_VELOCIDADE", "1.08"))
PAUSA_FRASE = 0.12
PAUSA_VIRGULA = 0.05

VOZES_PT = {
    "pf_dora": "feminina, clara",
    "pm_alex": "masculina, jovem",
    "pm_santa": "masculina, grave",
}

_kokoro = None
trava = threading.Lock()


def kokoro():
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro

        if not os.path.exists(MODELO) or not os.path.exists(VOZES_ARQUIVO):
            raise RuntimeError("Arquivos do Kokoro não estão em /model. Rode npm run voz:kokoro:build.")
        print("[kokoro] carregando modelo…", flush=True)
        inicio = time.time()
        _kokoro = Kokoro(MODELO, VOZES_ARQUIVO)
        print(f"[kokoro] pronto em {time.time() - inicio:.1f}s", flush=True)
    return _kokoro


def lista_vozes():
    return [{"id": nome, "jeito": jeito, "idioma": "pt-BR"} for nome, jeito in VOZES_PT.items()]


def preparar_texto(texto: str) -> str:
    """Reticências viram vírgula: o Kokoro pausa 0,25 s em cada '…', o que deixa a fala truncada."""
    limpo = texto.replace("…", ",").replace("...", ",")
    limpo = re.sub(r"[ \t]+", " ", limpo)
    limpo = re.sub(r"\s+,", ",", limpo)
    limpo = re.sub(r",{2,}", ",", limpo)
    return limpo.strip(" ,")


def falar(texto: str, voz: str, velocidade: float) -> bytes:
    preparado = preparar_texto(texto)
    with trava:
        modelo = kokoro()
        try:
            amostras, taxa = modelo.create(
                preparado,
                voice=voz,
                speed=velocidade,
                lang="pt-br",
                trim=True,
                sentence_pause=PAUSA_FRASE,
                clause_pause=PAUSA_VIRGULA,
                continuous=True,
            )
        except (TypeError, ValueError):
            amostras, taxa = modelo.create(preparado, voice=voz, speed=velocidade, lang="pt-br")
    buf = io.BytesIO()
    sf.write(buf, amostras, taxa, format="WAV")
    return buf.getvalue()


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
            self._json(200, {"ok": True, "modelo": "kokoro-82m", "dispositivo": "cpu", "carregado": _kokoro is not None, "vozes": list(VOZES_PT), "fluido": True})
            return
        if self.path == "/vozes":
            self._json(200, {"vozes": lista_vozes()})
            return
        self._json(404, {"erro": "Rota desconhecida."})

    def do_POST(self):
        if self.path != "/falar":
            self._json(404, {"erro": "Rota desconhecida."})
            return
        try:
            tamanho = int(self.headers.get("Content-Length", "0"))
            if tamanho > 1_000_000:
                self._json(413, {"erro": "Pedido grande demais."})
                return
            corpo = json.loads(self.rfile.read(tamanho) or b"{}")
            texto = str(corpo.get("texto") or "").strip()
            if not texto:
                self._json(400, {"erro": "Informe o texto."})
                return
            voz = str(corpo.get("voz") or VOZ_PADRAO).strip()
            if voz not in VOZES_PT:
                self._json(400, {"erro": f"Voz desconhecida. Use uma destas: {', '.join(VOZES_PT)}."})
                return
            velocidade = float(corpo.get("velocidade") or VELOCIDADE_PADRAO)
            if not 0.7 <= velocidade <= 1.4:
                self._json(400, {"erro": "A velocidade fica entre 0,7 e 1,4."})
                return
            inicio = time.time()
            wav = falar(texto, voz, velocidade)
        except Exception as erro:
            self._json(500, {"erro": str(erro)[:500]})
            return
        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(len(wav)))
        self.send_header("X-Segundos-Gerando", f"{time.time() - inicio:.2f}")
        self.end_headers()
        self.wfile.write(wav)

    def log_message(self, fmt: str, *args):
        print("[kokoro]", fmt % args, flush=True)


if __name__ == "__main__":
    print(f"[kokoro] escutando na porta {PORTA}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORTA), Handler).serve_forever()
