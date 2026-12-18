"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Mic, Plus, Save, Square, Trash2, Upload, Volume2 } from "lucide-react";
import { api, type ApiNarrador } from "@/lib/api";
import { EMOCOES, type AmostraVoz, type Emocao, type MotorVoz } from "@/lib/roulette/types";
import { AvatarPrevia } from "@/components/studio/AvatarPrevia";
import { VOZES_GEMINI, VOZ_GEMINI_PADRAO } from "@/lib/presets/vozesGemini";
import { VOZES_KOKORO, VOZ_KOKORO_PADRAO } from "@/lib/presets/vozesKokoro";
import { AVATAR_3D_PADRAO, NARRADORES_EXEMPLO, NARRADOR_PADRAO } from "@/lib/presets/narradores";

const INPUT = "w-full rounded-lg border border-line bg-ink px-3 py-2";
const ROTULO_EMOCAO: Record<Emocao, string> = { neutro: "Neutro", hype: "Hype", choque: "Choque", rindo: "Rindo", triste: "Triste", suspense: "Suspense" };
const ROSTO: Record<Emocao, string> = { neutro: "🙂", hype: "🤩", choque: "😱", rindo: "😂", triste: "😢", suspense: "🤨" };
const DESCRICAO_EMOCAO: Record<Emocao, string> = {
  neutro: "expressão neutra e simpática, olhando para a câmera",
  hype: "empolgadíssimo, olhos brilhando, braços para cima",
  choque: "chocado, boca aberta e olhos arregalados",
  rindo: "gargalhando, olhos fechados de tanto rir",
  triste: "triste e decepcionado, sobrancelhas caídas",
  suspense: "desconfiado, uma sobrancelha levantada, mão no queixo",
};
const FRASES_EMOCAO: Record<Emocao, string> = {
  neutro: "Beleza, vamos ver o que a roleta separou dessa vez. Pode ser comum, pode ser raro, e eu conto tudo pra você.",
  hype: "Olha isso! Que resultado incrível! Eu sabia que hoje ia dar certo, vamos com tudo, meu povo!",
  choque: "Não! Não acredito! Mentira! Caiu justamente o mais raro de todos? Como é que pode?",
  rindo: "Ha ha ha ha! Não, para! Ha ha, olha a situação desse coitado! Ai, ai, essa foi boa demais.",
  triste: "Ah, não... Poxa vida. Estava indo tão bem... e acabou assim. Que tristeza, meu amigo.",
  suspense: "Calma... Está girando devagar... Será que vai cair? Ninguém respira... É agora.",
};
const FRASE_REFERENCIA =
  "Olá! Eu sou o narrador deste canal. Hoje a roleta vai decidir tudo, e eu vou reagir a cada resultado. Será que vai cair algo raro? Bora descobrir juntos!";

type Draft = { id?: string; nome: string; personalidade: string; vozRefUrl: string; vozRefTexto: string; avatar: Partial<Record<Emocao, string>>; modelo3dUrl: string; motorVoz: MotorVoz; vozGemini: string; vozKokoro: string; vozes: Partial<Record<Emocao, AmostraVoz>> };

const VAZIO: Draft = { nome: "", personalidade: "", vozRefUrl: "", vozRefTexto: "", avatar: {}, modelo3dUrl: AVATAR_3D_PADRAO, motorVoz: "auto", vozGemini: VOZ_GEMINI_PADRAO, vozKokoro: VOZ_KOKORO_PADRAO, vozes: {} };

function fromApi(narrador: ApiNarrador): Draft {
  return { id: narrador.id, nome: narrador.nome, personalidade: narrador.personalidade, vozRefUrl: narrador.voz_ref_url ?? "", vozRefTexto: narrador.voz_ref_texto ?? "", avatar: narrador.avatar ?? {}, modelo3dUrl: narrador.modelo3d_url ?? "", motorVoz: narrador.motor_voz ?? "auto", vozGemini: narrador.voz_gemini ?? VOZ_GEMINI_PADRAO, vozKokoro: narrador.voz_kokoro ?? VOZ_KOKORO_PADRAO, vozes: narrador.vozes ?? {} };
}

export function NarradorPanel({ narradores, onChange }: { narradores: ApiNarrador[]; onChange: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft>(narradores[0] ? fromApi(narradores[0]) : VAZIO);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [status, setStatus] = useState<{ voz: { modelo: string; dispositivo: string } | null; voz_url: string; claude: boolean; voz_emocao: boolean; kokoro?: boolean; gemini: boolean; voz_nuvem?: boolean } | null>(null);
  const [gravando, setGravando] = useState<"principal" | Emocao | null>(null);
  const [teste, setTeste] = useState("");
  const [audioTeste, setAudioTeste] = useState<string | null>(null);
  const gravador = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    void api<typeof status>("/api/v1/narrators/status").then(setStatus).catch(() => setStatus(null));
  }, []);

  async function enviar(file: Blob, nome: string, tipo: "audio" | "imagem" | "vrm") {
    const form = new FormData();
    form.set("file", file, nome);
    if (tipo !== "imagem") form.set("tipo", tipo);
    return (await api<{ url: string }>("/api/v1/uploads", { method: "POST", body: form })).url;
  }

  async function salvar() {
    setMensagem(null);
    setOcupado("salvar");
    try {
      const corpo = JSON.stringify({ nome: draft.nome, personalidade: draft.personalidade, voz_ref_url: draft.vozRefUrl || null, voz_ref_texto: draft.vozRefTexto || null, avatar: draft.avatar, modelo3d_url: draft.modelo3dUrl || null, motor_voz: draft.motorVoz, voz_gemini: draft.vozGemini, voz_kokoro: draft.vozKokoro, vozes: draft.vozes });
      const salvo = draft.id
        ? await api<{ narrador: ApiNarrador }>(`/api/v1/narrators/${draft.id}`, { method: "PUT", body: corpo })
        : await api<{ narrador: ApiNarrador }>("/api/v1/narrators", { method: "POST", body: corpo });
      setDraft(fromApi(salvo.narrador));
      setMensagem("Narrador salvo.");
      await onChange();
    } catch (error) {
      setMensagem(error instanceof Error ? error.message : "Falha ao salvar.");
    } finally {
      setOcupado(null);
    }
  }

  async function excluir() {
    if (!draft.id || !confirm(`Excluir o narrador “${draft.nome}”? As roletas dele ficam sem narrador.`)) return;
    await api(`/api/v1/narrators/${draft.id}`, { method: "DELETE" });
    setDraft(VAZIO);
    await onChange();
  }

  async function gravar(alvo: "principal" | Emocao = "principal") {
    if (gravando) {
      gravador.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const partes: Blob[] = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (event) => partes.push(event.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setGravando(null);
        setOcupado("voz");
        try {
          const url = await enviar(new Blob(partes, { type: rec.mimeType }), "voz.webm", "audio");
          if (alvo !== "principal") {
            setDraft((d) => ({ ...d, vozes: { ...d.vozes, [alvo]: { url, texto: FRASES_EMOCAO[alvo] } } }));
            setMensagem(`Amostra “${ROTULO_EMOCAO[alvo]}” gravada. Salve o narrador para usar.`);
            return;
          }
          setDraft((d) => ({ ...d, vozRefUrl: url, vozRefTexto: d.vozRefTexto || FRASE_REFERENCIA }));
          setMensagem("Voz gravada. Confira se a transcrição bate palavra por palavra com o que você falou e salve.");
        } catch (error) {
          setMensagem(error instanceof Error ? error.message : "Falha ao enviar a gravação.");
        } finally {
          setOcupado(null);
        }
      };
      gravador.current = rec;
      rec.start();
      setGravando(alvo);
      if (alvo === "principal" && !draft.vozRefTexto) setDraft((d) => ({ ...d, vozRefTexto: FRASE_REFERENCIA }));
    } catch {
      setMensagem("Não consegui acessar o microfone. Libere a permissão ou envie um arquivo de áudio.");
    }
  }

  async function testarVoz(emocao: Emocao = "neutro") {
    if (!draft.id) {
      setMensagem("Salve o narrador antes de testar a voz.");
      return;
    }
    setOcupado("teste");
    setAudioTeste(null);
    const salvo = narradores.find((narrador) => narrador.id === draft.id);
    const pelaNuvem = Boolean(status?.voz_nuvem) && salvo?.motor_voz !== "emocao" && salvo?.motor_voz !== "kokoro" && (salvo?.motor_voz === "gemini" || !salvo?.voz_ref_url);
    setMensagem(salvo?.motor_voz === "kokoro" ? "Gerando com o Kokoro…" : pelaNuvem ? "Gerando com o Gemini…" : salvo?.motor_voz === "emocao" ? "Gerando com emoção… na CPU leva perto de um minuto (mais na primeira vez)." : salvo?.voz_ref_url ? "Gerando com a voz clonada… na CPU leva perto de um minuto (mais na primeira vez)." : "Gerando com a voz padrão…");
    try {
      const resposta = await api<{ audioUrl: string }>(`/api/v1/narrators/${draft.id}/test`, { method: "POST", body: JSON.stringify({ texto: teste || (salvo && salvo.motor_voz !== "auto" ? FRASES_EMOCAO[emocao] : ""), emocao }) });
      setAudioTeste(`${resposta.audioUrl}?t=${Date.now()}`);
      setMensagem(null);
    } catch (error) {
      setMensagem(error instanceof Error ? error.message : "Falha ao gerar a voz.");
    } finally {
      setOcupado(null);
    }
  }

  const promptAvatar = (emocao: Emocao) =>
    `Avatar 2D estilo cartoon de um personagem narrador chamado ${draft.nome || "Narrador"}. ${draft.personalidade.split(".")[0] || ""}. Busto centralizado, ${DESCRICAO_EMOCAO[emocao]}, traço limpo, cores vivas, fundo liso de uma cor só, formato quadrado 1:1. Mantenha o mesmo personagem, roupa e estilo em todas as expressões.`;

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <aside className="space-y-2">
        <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink" onClick={() => { setDraft(VAZIO); setMensagem(null); }}>
          <Plus size={16} /> Novo narrador
        </button>
        {narradores.map((narrador) => (
          <button
            key={narrador.id}
            onClick={() => { setDraft(fromApi(narrador)); setMensagem(null); setAudioTeste(null); }}
            className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm ${draft.id === narrador.id ? "border-ember bg-ember/10" : "border-line bg-panel"}`}
          >
            {narrador.avatar?.neutro ? <img src={narrador.avatar.neutro} alt="" className="h-7 w-7 rounded-full object-cover" /> : <span>🎙️</span>}
            <span className="flex-1">{narrador.nome}</span>
            {!narrador.voz_ref_url && <span className="text-xs text-mist">voz padrão</span>}
          </button>
        ))}
        <div className="rounded-xl border border-line bg-panel p-3 text-xs text-mist">
          <p>Servidor de voz: {status?.voz ? <span className="text-green-400">no ar ({status.voz.dispositivo})</span> : <span className="text-red-300">fora do ar — rode <code>npm run voz</code></span>}</p>
          <p className="mt-1">Roteiro (Claude): {status?.claude ? <span className="text-green-400">credencial ok</span> : <span className="text-amber-300">cadastre a chave em Serviços</span>}</p>
        </div>
      </aside>

      <section className="space-y-4 rounded-2xl border border-line bg-panel p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <label className="text-sm text-mist">Nome
            <input className={`mt-1 ${INPUT}`} maxLength={60} value={draft.nome} onChange={(e) => setDraft({ ...draft, nome: e.target.value })} />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            {[NARRADOR_PADRAO, ...NARRADORES_EXEMPLO].map((exemplo) => (
              <button key={exemplo.nome} type="button" className="rounded-lg border border-line px-2 py-2 text-xs" onClick={() => setDraft({ ...draft, nome: draft.nome || exemplo.nome, personalidade: exemplo.personalidade })}>
                Usar “{exemplo.nome}”
              </button>
            ))}
          </div>
        </div>
        <label className="block text-sm text-mist">Personalidade — quem é, como fala, do que ri, como reage ao raro e ao comum
          <textarea className={`mt-1 h-36 ${INPUT} text-sm`} maxLength={4000} value={draft.personalidade} onChange={(e) => setDraft({ ...draft, personalidade: e.target.value })} />
        </label>

        <fieldset className="space-y-2 rounded-xl border border-line p-3">
          <legend className="px-1 text-sm text-ember">Voz · {draft.vozRefUrl ? "clonada da sua gravação" : "padrão"}</legend>
          <p className="text-xs text-mist">Sem gravação, o narrador fala pelo Gemini se ele estiver ligado em Serviços. Com o Gemini desligado, usa a voz local em português. Para usar a sua, grave 10 a 20 s num lugar silencioso, lendo o texto abaixo com a energia que o narrador deve ter. Clone só a sua própria voz ou uma voz com autorização.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={ocupado === "voz"} onClick={() => void gravar()} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${gravando === "principal" ? "bg-red-500 text-white" : "bg-white text-ink"}`}>
              {gravando === "principal" ? <><Square size={14} /> Parar gravação</> : <><Mic size={14} /> Gravar voz</>}
            </button>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm">
              <Upload size={14} /> Enviar áudio
              <input type="file" accept="audio/*" className="hidden" onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setOcupado("voz");
                try {
                  const url = await enviar(file, file.name, "audio");
                  setDraft((d) => ({ ...d, vozRefUrl: url }));
                } catch (error) {
                  setMensagem(error instanceof Error ? error.message : "Falha ao enviar o áudio.");
                } finally {
                  setOcupado(null);
                }
              }} />
            </label>
            {draft.vozRefUrl && <audio src={draft.vozRefUrl} controls className="h-9" />}
            {draft.vozRefUrl && <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm text-mist" onClick={() => setDraft((d) => ({ ...d, vozRefUrl: "", vozRefTexto: "" }))}>Usar voz padrão</button>}
          </div>
          <label className="block text-xs text-mist">Transcrição exata do áudio (palavra por palavra)
            <textarea className={`mt-1 h-20 ${INPUT} text-sm`} maxLength={1000} placeholder={FRASE_REFERENCIA} value={draft.vozRefTexto} onChange={(e) => setDraft({ ...draft, vozRefTexto: e.target.value })} />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input className={`${INPUT} flex-1 text-sm`} placeholder="Frase de teste (opcional)" value={teste} onChange={(e) => setTeste(e.target.value)} />
            <button type="button" disabled={ocupado === "teste"} onClick={() => void testarVoz()} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm disabled:opacity-50">
              <Volume2 size={14} /> {ocupado === "teste" ? "Gerando…" : "Testar voz"}
            </button>
            {audioTeste && <audio src={audioTeste} controls autoPlay className="h-9" />}
          </div>
        </fieldset>

        <fieldset className="space-y-2 rounded-xl border border-line p-3">
          <legend className="px-1 text-sm text-ember">Motor da voz</legend>
          <label className="block text-sm text-mist">Motor da voz
            <select className={`mt-1 ${INPUT}`} value={draft.motorVoz} onChange={(e) => setDraft({ ...draft, motorVoz: e.target.value as MotorVoz })}>
              <option value="auto">Sem emoção: voz padrão ou a sua clonada</option>
              <option value="kokoro">Kokoro: voz pronta em português, rápida na CPU</option>
              <option value="gemini">Gemini: atua conforme a emoção de cada fala</option>
              <option value="emocao">Chatterbox local (experimental, lento)</option>
            </select>
          </label>
          {draft.motorVoz === "kokoro" && (
            <>
              {status && !status.kokoro && <p className="text-xs text-amber-200">O servidor está desligado: rode npm run voz:kokoro (antes, npm run voz:kokoro:build uma vez).</p>}
              <p className="text-xs text-mist">O Kokoro fala português neste computador, sem chave e sem clonar a sua voz. A primeira fala carrega o modelo; as seguintes saem rápido.</p>
              <label className="block text-sm text-mist">Voz
                <select className={`mt-1 ${INPUT}`} value={draft.vozKokoro} onChange={(e) => setDraft({ ...draft, vozKokoro: e.target.value })}>
                  {VOZES_KOKORO.map(([nome, jeito]) => <option key={nome} value={nome}>{nome} — {jeito}</option>)}
                </select>
              </label>
            </>
          )}
          {draft.motorVoz === "gemini" && (
            <>
              {status && !status.gemini && <p className="text-xs text-amber-200">Falta a chave: salve a GEMINI_API_KEY em Serviços.</p>}
              {status && !status.voz_nuvem && <p className="text-xs text-amber-200">O Gemini está desligado em Serviços. Ligue para esta voz sair da nuvem.</p>}
              <p className="text-xs text-mist">O texto das falas vai para o Google. Na camada grátis, ele pode ser usado para melhorar os produtos deles; na paga, não.</p>
              <label className="block text-sm text-mist">Voz
                <select className={`mt-1 ${INPUT}`} value={draft.vozGemini} onChange={(e) => setDraft({ ...draft, vozGemini: e.target.value })}>
                  {VOZES_GEMINI.map(([nome, jeito]) => <option key={nome} value={nome}>{nome} — {jeito}</option>)}
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-xs text-mist">Salve e ouça:</span>
                {EMOCOES.map((emocao) => <button key={emocao} type="button" disabled={ocupado === "teste"} onClick={() => void testarVoz(emocao)} className="rounded-full border border-line px-3 py-1 text-xs disabled:opacity-40">{ROSTO[emocao]} {ROTULO_EMOCAO[emocao]}</button>)}
                {audioTeste && <audio src={audioTeste} controls className="h-8" />}
              </div>
            </>
          )}
          {draft.motorVoz === "emocao" && (
            <>
              <p className="text-xs text-mist">Grave uma amostra de 6 a 10 s por emoção, <b>atuando</b> de verdade: o modelo copia o jeito da gravação. Sem a amostra de uma emoção, vale a “Neutro”; sem nenhuma, a voz embutida do modelo. {status?.voz_emocao ? "" : "O servidor está desligado: rode npm run voz:emocao (usa uns 7 GB de memória)."}</p>
              <div className="grid gap-2 xl:grid-cols-2">
                {EMOCOES.map((emocao) => (
                  <div key={emocao} className="space-y-1 rounded-xl bg-ink p-2">
                    <p className="text-sm font-semibold">{ROSTO[emocao]} {ROTULO_EMOCAO[emocao]}</p>
                    <p className="text-xs text-mist">“{FRASES_EMOCAO[emocao]}”</p>
                    <div className="flex flex-wrap items-center gap-1">
                      <button type="button" disabled={Boolean(gravando) && gravando !== emocao} onClick={() => void gravar(emocao)} className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold disabled:opacity-40 ${gravando === emocao ? "bg-red-500 text-white" : "bg-white text-ink"}`}>
                        {gravando === emocao ? <><Square size={11} /> Parar</> : <><Mic size={11} /> {draft.vozes[emocao] ? "Regravar" : "Gravar"}</>}
                      </button>
                      <label className="cursor-pointer rounded-lg border border-line px-2 py-1 text-xs">
                        Enviar
                        <input type="file" accept="audio/*" className="hidden" onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          try {
                            const url = await enviar(file, file.name, "audio");
                            setDraft((d) => ({ ...d, vozes: { ...d.vozes, [emocao]: { url, texto: "" } } }));
                          } catch (error) {
                            setMensagem(error instanceof Error ? error.message : "Falha ao enviar o áudio.");
                          }
                        }} />
                      </label>
                      <button type="button" disabled={ocupado === "teste"} onClick={() => void testarVoz(emocao)} className="rounded-lg border border-line px-2 py-1 text-xs disabled:opacity-40">Testar</button>
                      {draft.vozes[emocao] && (
                        <>
                          <audio src={draft.vozes[emocao].url} controls className="h-7 w-36" />
                          <button type="button" className="rounded-lg border border-line px-2 py-1 text-xs text-mist" onClick={() => setDraft((d) => { const vozes = { ...d.vozes }; delete vozes[emocao]; return { ...d, vozes }; })}>Tirar</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </fieldset>

        <fieldset className="space-y-3 rounded-xl border border-line p-3">
          <legend className="px-1 text-sm text-ember">Avatar 3D</legend>
          <p className="text-xs text-mist">O avatar mexe a boca com a fala, pisca e troca de expressão e gesto com a emoção. Use um modelo VRM seu (por exemplo, do VRoid Studio) e confira se a licença dele permite o uso no canal.</p>
          {draft.modelo3dUrl && <AvatarPrevia url={draft.modelo3dUrl} />}
          <div className="flex flex-wrap gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm">
              <Upload size={14} /> {ocupado === "vrm" ? "Enviando…" : "Enviar modelo .vrm"}
              <input type="file" accept=".vrm" className="hidden" disabled={ocupado === "vrm"} onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setOcupado("vrm");
                try {
                  const url = await enviar(file, file.name, "vrm");
                  setDraft((d) => ({ ...d, modelo3dUrl: url }));
                } catch (error) {
                  setMensagem(error instanceof Error ? error.message : "Falha ao enviar o modelo.");
                } finally {
                  setOcupado(null);
                }
              }} />
            </label>
            {draft.modelo3dUrl !== AVATAR_3D_PADRAO && <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm" onClick={() => setDraft((d) => ({ ...d, modelo3dUrl: AVATAR_3D_PADRAO }))}>Usar modelo padrão</button>}
            {draft.modelo3dUrl && <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm text-mist" onClick={() => setDraft((d) => ({ ...d, modelo3dUrl: "" }))}>Usar imagens no lugar</button>}
          </div>
        </fieldset>

        {!draft.modelo3dUrl && <fieldset className="space-y-2 rounded-xl border border-line p-3">
          <legend className="px-1 text-sm text-ember">Avatar (uma imagem por emoção)</legend>
          <p className="text-xs text-mist">Gere as imagens numa IA de imagem com o prompt de cada emoção (mesmo personagem em todas). Emoção sem imagem usa a “Neutro”.</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {EMOCOES.map((emocao) => (
              <div key={emocao} className="flex items-center gap-3 rounded-xl bg-ink p-2">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-line text-3xl">
                  {draft.avatar[emocao] ? <img src={draft.avatar[emocao]} alt={emocao} className="h-full w-full object-cover" /> : ROSTO[emocao]}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-semibold">{ROTULO_EMOCAO[emocao]}</p>
                  <div className="flex flex-wrap gap-1">
                    <label className="cursor-pointer rounded-lg border border-line px-2 py-0.5 text-xs">
                      {draft.avatar[emocao] ? "Trocar" : "Enviar"}
                      <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        try {
                          const url = await enviar(file, file.name, "imagem");
                          setDraft((d) => ({ ...d, avatar: { ...d.avatar, [emocao]: url } }));
                        } catch (error) {
                          setMensagem(error instanceof Error ? error.message : "Falha ao enviar a imagem.");
                        }
                      }} />
                    </label>
                    <button type="button" className="flex items-center gap-1 rounded-lg border border-line px-2 py-0.5 text-xs" onClick={() => void navigator.clipboard.writeText(promptAvatar(emocao)).then(() => setMensagem(`Prompt do avatar “${ROTULO_EMOCAO[emocao]}” copiado.`))}>
                      <Copy size={11} /> Prompt
                    </button>
                    {draft.avatar[emocao] && (
                      <button type="button" className="rounded-lg border border-line px-2 py-0.5 text-xs text-mist" onClick={() => setDraft((d) => { const avatar = { ...d.avatar }; delete avatar[emocao]; return { ...d, avatar }; })}>
                        Tirar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </fieldset>}

        {mensagem && <p className="text-sm text-mist">{mensagem}</p>}
        <div className="flex flex-wrap gap-2">
          <button disabled={ocupado === "salvar" || !draft.nome.trim() || draft.personalidade.trim().length < 10} onClick={() => void salvar()} className="flex items-center gap-2 rounded-xl bg-ember px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
            <Save size={16} /> Salvar narrador
          </button>
          {draft.id && (
            <button onClick={() => void excluir()} className="flex items-center gap-2 rounded-xl border border-red-900 px-4 py-2 text-sm text-red-200">
              <Trash2 size={14} /> Excluir
            </button>
          )}
        </div>
        <p className="text-xs text-mist">Para usar, escolha o narrador no formulário da roleta. Ele reage a cada resultado com voz e legenda.</p>
      </section>
    </div>
  );
}
