"use client";

import { FormEvent, useState } from "react";
import { api } from "@/lib/api";

export default function LoginPage() {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function entrar(event: FormEvent) {
    event.preventDefault();
    setOcupado(true);
    setErro(null);
    try {
      await api("/api/v1/sessao", { method: "POST", body: JSON.stringify({ usuario, senha }) });
      const voltar = new URLSearchParams(window.location.search).get("voltar") || "/";
      window.location.href = /^\/(?!\/)/.test(voltar) ? voltar : "/";
    } catch (reason) {
      setErro(reason instanceof Error ? reason.message : "Não deu para entrar.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form className="w-full max-w-sm space-y-3 rounded-2xl border border-line bg-panel p-5" onSubmit={(event) => void entrar(event)}>
        <p className="text-xs uppercase tracking-[0.28em] text-ember">RouletteForge</p>
        <h1 className="font-display text-3xl text-stone-50">Entrar</h1>
        <p className="text-sm text-mist">Usuário e senha do estúdio.</p>
        <label className="block text-xs text-mist">
          Usuário
          <input className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm text-stone-100" autoComplete="username" value={usuario} onChange={(event) => setUsuario(event.target.value)} />
        </label>
        <label className="block text-xs text-mist">
          Senha
          <input type="password" className="mt-1 w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm text-stone-100" autoComplete="current-password" value={senha} onChange={(event) => setSenha(event.target.value)} />
        </label>
        {erro && <p className="text-sm text-red-300">{erro}</p>}
        <button className="w-full rounded-xl bg-ember px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50" type="submit" disabled={ocupado || !usuario.trim() || !senha}>
          {ocupado ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
