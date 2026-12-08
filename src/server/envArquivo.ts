import { readFile } from "node:fs/promises";
import path from "node:path";

const ARQUIVO_ENV = path.join(process.cwd(), ".env");

/** Lê o valor de uma linha NOME= no .env. O Next embute process.env na hora de compilar, então a tela lê o arquivo. */
export function lerValor(texto: string, nome: string) {
  const linha = texto.split(/\r?\n/).find((item) => item.startsWith(`${nome}=`));
  if (!linha) return "";
  const bruto = linha.slice(nome.length + 1).trim();
  if (!bruto) return "";
  if (bruto.startsWith('"')) {
    try {
      const valor = JSON.parse(bruto) as unknown;
      return typeof valor === "string" ? valor.trim() : "";
    } catch {
      return bruto.replace(/^"|"$/g, "").trim();
    }
  }
  return bruto.replace(/^'|'$/g, "").trim();
}

/** Valor salvo no .env, com o process.env dinâmico na frente. */
export async function lerChaveArquivo(nome: string) {
  const dinamica = process.env[nome]?.trim();
  if (dinamica) return dinamica;
  try {
    return lerValor(await readFile(ARQUIVO_ENV, "utf8"), nome);
  } catch {
    return "";
  }
}
