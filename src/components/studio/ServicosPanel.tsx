"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

const INPUT = "w-full rounded-lg border border-line bg-ink px-3 py-2";

type Painel = {
  roteiro: { provedor: string; ligada: boolean; chave_definida: boolean; chave_fim: string | null };
  voz: { local_no_ar: boolean; local_url: string; emocao_no_ar: boolean; emocao_url: string; kokoro_no_ar: boolean; kokoro_url: string; nuvem_ligada: boolean; chave_definida: boolean; chave_fim: string | null };
  imagem: { provedor: string; chave_definida: boolean; chave_fim: string | null };
  ciclo: { provedor: string | null; local: boolean; url: string };
};

export function ServicosPanel() {
  const [painel, setPainel] = useState<Painel | null>(null);
  const [claude, setClaude] = useState("");
  const [gemini, setGemini] = useState("");
  const [geminiImagem, setGeminiImagem] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [testando, setTestando] = useState<"roteiro" | "voz" | "imagem" | null>(null);
  const [testes, setTestes] = useState<Partial<Record<"roteiro" | "voz" | "imagem", { ok: boolean; mensagem: string }>>>({});

  const carregar = useCallback(async () => {
    setPainel(await api<Painel>("/api/v1/servicos"));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void carregar().catch((error: unknown) => setAviso(error instanceof Error ? error.message : "Falha ao ler os serviços."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [carregar]);

  async function salvar(corpo: Record<string, unknown>, limpar: "claude" | "gemini" | "imagem" | null = null) {
    setOcupado(true);
    setAviso(null);
    try {
      setPainel(await api<Painel>("/api/v1/servicos", { method: "PUT", body: JSON.stringify(corpo) }));
      if (limpar === "claude") setClaude("");
      if (limpar === "gemini") setGemini("");
      if (limpar === "imagem") setGeminiImagem("");
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "Falha ao salvar.");
    } finally {
      setOcupado(false);
    }
  }

  async function testar(alvo: "roteiro" | "voz" | "imagem") {
    setTestando(alvo);
    setAviso(null);
    try {
      const resultado = await api<{ ok: boolean; mensagem: string }>("/api/v1/servicos/teste", { method: "POST", body: JSON.stringify({ alvo }) });
      setTestes((atual) => ({ ...atual, [alvo]: resultado }));
    } catch (error) {
      setTestes((atual) => ({ ...atual, [alvo]: { ok: false, mensagem: error instanceof Error ? error.message : "Falha ao testar." } }));
    } finally {
      setTestando(null);
    }
  }

  if (!painel) return <p className="text-mist">{aviso ?? "Carregando serviços…"}</p>;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl text-stone-50">Serviços</h2>
        <p className="mt-1 max-w-2xl text-sm text-mist">O que sai deste computador e o que fica nele. A chave fica no .env e não volta para a tela: só aparece o final dela.</p>
      </div>
      {aviso && <p className="rounded-xl border border-red-900 bg-red-950/50 px-4 py-3 text-sm text-red-200">{aviso}</p>}

      <section className="space-y-3 rounded-2xl border border-line bg-panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm text-ember">Roteiro das falas</h3>
            <p className="mt-1 max-w-xl text-xs text-mist">O texto de cada fala. Ligado, <b>Gerar roteiro</b> chama o {painel.roteiro.provedor}. Desligado, ninguém escreve por você: as falas se editam no take.</p>
          </div>
          <Interruptor ligado={painel.roteiro.ligada} rotuloLigado="Claude ligado" rotuloDesligado="Só na sua máquina" disabled={ocupado} onChange={(ligada) => void salvar({ roteiro_ia: ligada })} />
        </div>
        <Chave
          definida={painel.roteiro.chave_definida}
          fim={painel.roteiro.chave_fim}
          valor={claude}
          placeholder="Cole a ANTHROPIC_API_KEY"
          onChange={setClaude}
          onSalvar={() => void salvar({ anthropic_api_key: claude }, "claude")}
          onApagar={() => void salvar({ anthropic_api_key: "" })}
          ocupado={ocupado}
          testando={testando === "roteiro"}
          teste={testes.roteiro}
          onTestar={() => void testar("roteiro")}
        />
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm text-ember">Voz</h3>
            <p className="mt-1 max-w-xl text-xs text-mist">
              Servidor local ({painel.voz.local_url}): {painel.voz.local_no_ar ? "no ar" : "fora do ar — rode npm run voz"}. Kokoro ({painel.voz.kokoro_url}): {painel.voz.kokoro_no_ar ? "no ar" : "desligado — rode npm run voz:kokoro"}. Emoção local ({painel.voz.emocao_url}): {painel.voz.emocao_no_ar ? "no ar" : "desligada"}.
              Com o Gemini ligado, narrador sem gravação própria fala por esta chave. Desligado, a voz volta para esta máquina.
            </p>
          </div>
          <Interruptor ligado={painel.voz.nuvem_ligada} rotuloLigado="Gemini ligado" rotuloDesligado="Só na sua máquina" disabled={ocupado} onChange={(ligada) => void salvar({ voz_nuvem: ligada })} />
        </div>
        <Chave
          definida={painel.voz.chave_definida}
          fim={painel.voz.chave_fim}
          valor={gemini}
          placeholder="Cole a GEMINI_API_KEY"
          onChange={setGemini}
          onSalvar={() => void salvar({ gemini_api_key: gemini }, "gemini")}
          onApagar={() => void salvar({ gemini_api_key: "" })}
          ocupado={ocupado}
          testando={testando === "voz"}
          teste={testes.voz}
          onTestar={() => void testar("voz")}
        />
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-panel p-4">
        <div>
          <h3 className="text-sm text-ember">Imagem final</h3>
          <p className="mt-1 max-w-xl text-xs text-mist">Chave do {painel.imagem.provedor} para gerar a imagem do resultado. É outra chave, separada da voz. O prompt continua o do take. Sem chave, você gera a imagem fora e envia o arquivo.</p>
        </div>
        <Chave
          definida={painel.imagem.chave_definida}
          fim={painel.imagem.chave_fim}
          valor={geminiImagem}
          placeholder="Cole a chave do Gemini para imagens"
          onChange={setGeminiImagem}
          onSalvar={() => void salvar({ gemini_imagem_api_key: geminiImagem }, "imagem")}
          onApagar={() => void salvar({ gemini_imagem_api_key: "" })}
          ocupado={ocupado}
          testando={testando === "imagem"}
          teste={testes.imagem}
          onTestar={() => void testar("imagem")}
        />
      </section>

      <section className="space-y-2 rounded-2xl border border-line bg-panel p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm text-ember">Ciclo automático</h3>
            <p className="mt-1 max-w-xl text-xs text-mist">Sorteio, painel e MP4 rodam neste computador. Outra IA opera o mesmo estúdio pelo MCP em {painel.ciclo.url}/api/mcp: chaves, roletas, takes, render e a galeria.</p>
          </div>
          <EstadoLocal />
        </div>
      </section>
    </div>
  );
}

function EstadoLocal() {
  return <span className="rounded-full border border-line px-3 py-1 text-xs text-stone-200">Nesta máquina</span>;
}

function Interruptor({ ligado, rotuloLigado, rotuloDesligado, disabled, onChange }: { ligado: boolean; rotuloLigado: string; rotuloDesligado: string; disabled: boolean; onChange: (ligado: boolean) => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={ligado}
      onClick={() => onChange(!ligado)}
      className={`rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50 ${ligado ? "bg-ember text-ink" : "border border-line text-stone-200"}`}
    >
      {ligado ? rotuloLigado : rotuloDesligado}
    </button>
  );
}

function Chave({ definida, fim, valor, placeholder, onChange, onSalvar, onApagar, ocupado, testando, teste, onTestar }: { definida: boolean; fim: string | null; valor: string; placeholder: string; onChange: (valor: string) => void; onSalvar: () => void; onApagar: () => void; ocupado: boolean; testando: boolean; teste?: { ok: boolean; mensagem: string }; onTestar: () => void }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input type="password" autoComplete="off" className={`${INPUT} max-w-md text-sm`} placeholder={definida ? "Chave salva — cole outra para trocar" : placeholder} value={valor} onChange={(event) => onChange(event.target.value)} />
        <button type="button" disabled={ocupado || testando || !valor.trim()} onClick={onSalvar} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50">Salvar chave</button>
        <button type="button" disabled={ocupado || testando || !definida} onClick={onTestar} className="rounded-xl border border-line px-3 py-2 text-sm text-stone-200 disabled:opacity-50">{testando ? "Testando…" : "Testar conexão"}</button>
        {definida && <button type="button" disabled={ocupado || testando} onClick={onApagar} className="rounded-xl border border-line px-3 py-2 text-sm text-mist disabled:opacity-50">Apagar</button>}
      </div>
      <p className={`text-sm ${definida ? "text-green-400" : "text-amber-200"}`}>{definida ? `Chave salva · termina em ${fim}` : "Nenhuma chave salva"}</p>
      {teste && <p className={`text-sm ${teste.ok ? "text-green-400" : "text-red-300"}`}>{teste.mensagem}</p>}
    </div>
  );
}
