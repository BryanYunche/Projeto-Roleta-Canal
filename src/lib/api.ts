import { decorateItems } from "@/lib/roulette/engine";
import type { CategoriaModel, MemeModel, RoletaModel } from "@/lib/roulette/types";

export type ApiMeme = {
  id: string;
  titulo: string;
  arquivo_url: string;
  tipo_midia: MemeModel["tipoMidia"];
  tags: string[];
};

export type ApiCategoria = {
  id: string;
  titulo: string;
  icone: string;
  cor_destaque: string;
  itens: {
    id: string;
    nome: string;
    cor_fundo: string;
    cor_letra: string;
    tipo_letra: string;
    peso: number;
    meme_tag: string | null;
    chance_percent: number;
    angulo: number;
  }[];
};

export type ApiRoleta = {
  id: string;
  nome_projeto: string;
  cor_fundo_video: string;
  cor_letra_global: string;
  tempo_giro_segundos: number;
  tempo_meme_segundos: number;
  tempo_transicao_segundos: number;
  tempo_ficha_final_segundos: number;
  categorias: ApiCategoria[];
  duracao_estimada: {
    atributos: number;
    atributos_com_tag_ativa: number;
    tempo_base_segundos: number;
    tempo_maximo_segundos: number;
  };
};

export function toMeme(meme: ApiMeme): MemeModel {
  return {
    id: meme.id,
    titulo: meme.titulo,
    arquivoUrl: meme.arquivo_url,
    tipoMidia: meme.tipo_midia,
    tags: meme.tags,
  };
}

export function toCategoria(categoria: ApiCategoria): CategoriaModel {
  return {
    id: categoria.id,
    titulo: categoria.titulo,
    icone: categoria.icone,
    corDestaque: categoria.cor_destaque,
    itens: decorateItems(
      categoria.itens.map((item) => ({
        id: item.id,
        nome: item.nome,
        corFundo: item.cor_fundo,
        corLetra: item.cor_letra,
        tipoLetra: item.tipo_letra,
        peso: item.peso,
        memeTag: item.meme_tag,
      })),
    ),
  };
}

export function toRoleta(roleta: ApiRoleta): RoletaModel {
  return {
    id: roleta.id,
    nomeProjeto: roleta.nome_projeto,
    corFundoVideo: roleta.cor_fundo_video,
    corLetraGlobal: roleta.cor_letra_global,
    tempoGiroSegundos: roleta.tempo_giro_segundos,
    tempoMemeSegundos: roleta.tempo_meme_segundos,
    tempoTransicaoSegundos: roleta.tempo_transicao_segundos,
    tempoFichaFinalSegundos: roleta.tempo_ficha_final_segundos,
    categorias: roleta.categorias.map(toCategoria),
  };
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!(init?.body instanceof FormData) && !headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(path, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Erro ${response.status}`);
  return data;
}
