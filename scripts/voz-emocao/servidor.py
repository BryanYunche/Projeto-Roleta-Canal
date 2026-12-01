"""
Voz com emoção: Chatterbox Multilingual pt-BR.

    GET  /saude -> {"ok": true, "motor": "emocao", "carregado": bool}
    POST /falar {"texto": "...", "ref_audio_b64": "<áudio em base64>", "exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.8, "seed": 7}
                -> audio/wav (cabeçalhos X-Segundos-Gerando e X-Memoria-MB)

Sem ref_audio_b64, usa a voz embutida do modelo. O modelo carrega no primeiro pedido.
Variáveis: VOZ_DISPOSITIVO (cpu|cuda), VOZ_PORTA (8766), VOZ_THREADS.
"""

import base64
import hashlib
import io
import json
import os
import resource
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DISPOSITIVO = os.environ.get("VOZ_DISPOSITIVO", "cpu")
PORTA = int(os.environ.get("VOZ_PORTA", "8766"))
_modelo = None
_embutida = None
_vozes: dict[str, object] = {}
trava = threading.Lock()  # uma fala por vez


def modelo():
    """Chame com `trava` adquirida."""
    global _modelo, _embutida
    if _modelo is None:
        import torch
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS, S3Gen
        from huggingface_hub import hf_hub_download

        if os.environ.get("VOZ_THREADS"):
            torch.set_num_threads(int(os.environ["VOZ_THREADS"]))
        inicio = time.time()
        # Pesos pt-BR com os arquivos comuns do modelo base, na pasta que o carregador espera.
        pasta = Path(os.environ.get("HF_HOME", "/hf")) / "chatterbox-pt-br"
        pasta.mkdir(parents=True, exist_ok=True)
        base, ptbr = "ResembleAI/chatterbox", "ResembleAI/Chatterbox-Multilingual-pt-br"
        for repo, arquivo, nome in [
            (base, "ve.pt", "ve.pt"),
            (base, "conds.pt", "conds.pt"),
            (base, "Cangjie5_TC.json", "Cangjie5_TC.json"),
            (ptbr, "grapheme_mtl_merged_expanded_v1.json", "grapheme_mtl_merged_expanded_v1.json"),
            (ptbr, "s3gen_v3.pt", "s3gen.pt"),
            (ptbr, "t3_pt_br.safetensors", "t3_mtl23ls_v3.safetensors"),
        ]:
            destino = pasta / nome
            if not destino.exists():
                if destino.is_symlink():
                    destino.unlink()
                destino.symlink_to(os.path.realpath(hf_hub_download(repo, arquivo)))
        # O S3Gen v3 não traz dois buffers que o construtor já calcula; qualquer outra falta é erro.
        carregar = S3Gen.load_state_dict

        def sem_buffers(self, estado, strict=True, **kw):
            resultado = carregar(self, estado, strict=False, **kw)
            faltando = set(resultado.missing_keys) - {"tokenizer._mel_filters", "tokenizer.window"}
            if faltando or resultado.unexpected_keys:
                raise RuntimeError(f"Pesos do S3Gen incompatíveis: {sorted(faltando)} {resultado.unexpected_keys}")
            return resultado

        S3Gen.load_state_dict = sem_buffers
        _modelo = ChatterboxMultilingualTTS.from_local(pasta, DISPOSITIVO, t3_model="v3")
        _embutida = _modelo.conds
        print(f"[emocao] modelo pronto em {time.time() - inicio:.1f}s", flush=True)
    return _modelo


def usar_voz(m, ref_b64: str):
    """Deixa a voz de referência ativa; a análise de cada gravação fica em memória."""
    if not ref_b64:
        m.conds = _embutida
        return
    chave = hashlib.sha1(ref_b64.encode()).hexdigest()
    if chave not in _vozes:
        with tempfile.NamedTemporaryFile(suffix=".audio", delete=False) as arquivo:
            arquivo.write(base64.b64decode(ref_b64))
        try:
            m.prepare_conditionals(arquivo.name)
            _vozes[chave] = m.conds
        finally:
            os.unlink(arquivo.name)
    m.conds = _vozes[chave]


def falar(corpo: dict) -> tuple[bytes, float]:
    import soundfile as sf
    import torch

    with trava:
        m = modelo()
        usar_voz(m, str(corpo.get("ref_audio_b64") or ""))
        torch.manual_seed(int(corpo.get("seed", 7)))
        inicio = time.time()
        wav = m.generate(
            str(corpo["texto"]).strip()[:300],
            language_id="pt",
            exaggeration=float(corpo.get("exaggeration", 0.5)),
            cfg_weight=float(corpo.get("cfg_weight", 0.5)),
            temperature=float(corpo.get("temperature", 0.8)),
        )
        gasto = time.time() - inicio
        sr = m.sr
    saida = io.BytesIO()
    sf.write(saida, wav.squeeze(0).numpy(), sr, format="WAV", subtype="PCM_16")
    return saida.getvalue(), gasto


class Handler(BaseHTTPRequestHandler):
    def _enviar(self, status: int, dados: bytes, tipo: str, extras: dict | None = None):
        self.send_response(status)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(dados)))
        for chave, valor in (extras or {}).items():
            self.send_header(chave, valor)
        self.end_headers()
        self.wfile.write(dados)

    def _json(self, status: int, corpo: dict):
        self._enviar(status, json.dumps(corpo).encode(), "application/json")

    def do_GET(self):
        if self.path == "/saude":
            self._json(200, {"ok": True, "motor": "emocao", "dispositivo": DISPOSITIVO, "carregado": _modelo is not None})
        else:
            self._json(404, {"erro": "rota desconhecida"})

    def do_POST(self):
        if self.path != "/falar":
            self._json(404, {"erro": "rota desconhecida"})
            return
        try:
            corpo = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0"))) or b"{}")
            if not str(corpo.get("texto", "")).strip():
                self._json(400, {"erro": "Envie o texto da fala."})
                return
            dados, gasto = falar(corpo)
            memoria = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024
            self._enviar(200, dados, "audio/wav", {"X-Segundos-Gerando": f"{gasto:.2f}", "X-Memoria-MB": str(memoria)})
            print(f"[emocao] {len(corpo['texto'])} caracteres em {gasto:.1f}s, pico {memoria} MB", flush=True)
        except Exception as erro:  # devolve o erro para o estúdio mostrar
            self._json(500, {"erro": f"{type(erro).__name__}: {erro}"})

    def log_message(self, *_):
        pass


print(f"[emocao] ouvindo em http://0.0.0.0:{PORTA}", flush=True)
ThreadingHTTPServer(("0.0.0.0", PORTA), Handler).serve_forever()
