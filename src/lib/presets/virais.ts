import type { ThemeId } from "../roulette/types";
import { LIMITE_ROTULO, coresSolidas } from "../color/shade";
import { PESOS, tagPorPeso, type ItemPreset } from "./roulettes";

/**
 * Roletas temáticas pensadas para vídeo viral: Ordem Paranormal, Stranger Things,
 * séries famosas e memes. Cada atributo lista os valores do mais comum ao mais raro.
 * Com 15 valores os pesos seguem a escada PESOS inteira; com menos, os pesos são
 * escolhidos espalhados pela escada, então o primeiro é sempre 2 e o último 1000.
 */

export type AtributoViral = {
  titulo: string;
  icone: string;
  cor: string;
  itens: readonly string[];
};

export type RoletaViral = {
  nome: string;
  prefixo: string;
  tema: ThemeId;
  fonte: string;
  corFundoVideo: string;
  corLetraGlobal: string;
  estiloTick: "MADEIRA" | "SINO" | "DIGITAL" | "ARCADE" | "CRISTAL" | "TAMBOR" | "MOEDA" | "HARPA" | "GOTA";
  estiloSelecao: "IMPACTO" | "FANFARRA" | "CRISTAL" | "HARPA" | "CORO" | "MOEDA" | "SINO" | "VITORIA";
  atributos: AtributoViral[];
};

export type CategoriaViral = {
  nome: string;
  icone: string;
  corDestaque: string;
  itens: ItemPreset[];
};

export const ROLETAS_VIRAIS: RoletaViral[] = [
  {
    nome: "Ordem Paranormal",
    prefixo: "Ordem",
    tema: "RPG",
    fonte: "Oswald",
    corFundoVideo: "#0a0505",
    corLetraGlobal: "#f5ede6",
    estiloTick: "TAMBOR",
    estiloSelecao: "IMPACTO",
    atributos: [
      {
        titulo: "Agente",
        icone: "🕵️",
        cor: "#7f1d1d",
        itens: ["Civil Curioso", "Recruta Novato", "Agente Sem Nome", "Fernando", "Luciano", "Erin Parker", "Beatrice", "Rubens Naluti", "Thiago Fritz", "Liz Webber", "Joui Jouki", "Kaiser", "Arthur Cervero", "Dante", "Sr. Veríssimo"],
      },
      {
        titulo: "Origem",
        icone: "📜",
        cor: "#78350f",
        itens: ["Vítima", "Amnésico", "Universitário", "Trab. Rural", "Operário", "Chef", "Artista", "T.I.", "Acadêmico", "Investigador", "Policial", "Lutador", "Mercenário", "Militar", "Ex-Cultista"],
      },
      {
        titulo: "Trilha",
        icone: "⚔️",
        cor: "#b91c1c",
        itens: ["Negociador", "Técnico", "Médico de Campo", "Infiltrador", "Atirador Elite", "Tropa de Choque", "Guerreiro", "Comandante", "Op. Especiais", "Aniquilador", "Intuitivo", "Graduado", "Flagelador", "Lâmina Oculta", "Conduíte"],
      },
      {
        titulo: "Elemento",
        icone: "🩸",
        cor: "#9f1239",
        itens: ["Mundano", "Sangue", "Energia", "Morte", "Conhecimento", "Medo"],
      },
      {
        titulo: "NEX",
        icone: "📈",
        cor: "#4c1d95",
        itens: ["NEX 5%", "NEX 10%", "NEX 15%", "NEX 20%", "NEX 25%", "NEX 30%", "NEX 35%", "NEX 40%", "NEX 50%", "NEX 60%", "NEX 70%", "NEX 80%", "NEX 90%", "NEX 95%", "NEX 99%"],
      },
      {
        titulo: "Ritual",
        icone: "🔮",
        cor: "#6d28d9",
        itens: ["Luz", "Amaldiçoar Arma", "Tecer Ilusão", "Decadência", "Eletrocussão", "Definhar", "Terceiro Olho", "Cinerária", "Polarização", "Veloc. Mortal", "Possessão", "Convocação", "Controle Mental", "Distorção Tempo", "Fim Inevitável"],
      },
      {
        titulo: "Arma",
        icone: "🔪",
        cor: "#374151",
        itens: ["Lanterna", "Faca de Cozinha", "Taco de Beisebol", "Pé de Cabra", "Machadinha", "Pistola", "Revólver", "Escopeta", "Machete", "Katana", "Fuzil de Assalto", "Motosserra", "Lança-Chamas", "Arma Amaldiçoada", "Relíquia Oculta"],
      },
      {
        titulo: "Destino",
        icone: "💀",
        cor: "#1f2937",
        itens: ["Morre no 1º Ep", "Corre e Tropeça", "Perde a Sanidade", "Vira Cultista", "Traumatizado", "Possuído", "Some na Névoa", "Sobrevive Ferido", "Salva o Time", "Vira Veterano", "Desconjura o Mal", "Fecha a Fenda", "Lidera a Ordem", "Transcende", "Vira Entidade"],
      },
    ],
  },
  {
    nome: "Stranger Things",
    prefixo: "Stranger",
    tema: "Y2K",
    fonte: "Alegreya",
    corFundoVideo: "#050208",
    corLetraGlobal: "#ffe4e6",
    estiloTick: "DIGITAL",
    estiloSelecao: "CORO",
    atributos: [
      {
        titulo: "Personagem",
        icone: "🚲",
        cor: "#dc2626",
        itens: ["Barb", "Murray", "Erica", "Jonathan", "Robin", "Will", "Lucas", "Mike", "Dustin", "Nancy", "Max", "Steve", "Hopper", "Eddie Munson", "Onze"],
      },
      {
        titulo: "Poder",
        icone: "🧠",
        cor: "#be123c",
        itens: ["Nenhum", "Walkie-Talkie", "Estilingue", "Bicicleta Rápida", "Taco com Pregos", "Escopeta", "Solo de Guitarra", "Lábia do Steve", "Sentido do Will", "Entra no Vazio", "Música Salvadora", "Telecinese", "Controle Mental", "Onze 100%", "Poder do Vecna"],
      },
      {
        titulo: "Monstro",
        icone: "👹",
        cor: "#7f1d1d",
        itens: ["Valentão", "Polícia Hawkins", "Agente do Lab", "Soldado Russo", "Rato Possuído", "Jason Carver", "Billy Possuído", "Demobat", "Demodog", "Demogorgon", "Monstro de Carne", "Dr. Brenner", "Henry Creel", "Devorador Mentes", "Vecna"],
      },
      {
        titulo: "Local",
        icone: "🏚️",
        cor: "#1e3a8a",
        itens: ["Sala de Aula", "Porão do Mike", "Fliperama", "Rinque de Skate", "Ferro-Velho", "Casa dos Byers", "Mirkwood", "Ginásio", "Starcourt Mall", "Lago dos Amantes", "Califórnia", "Lab de Hawkins", "Base Russa", "Casa dos Creel", "Mundo Invertido"],
      },
      {
        titulo: "Destino",
        icone: "🎄",
        cor: "#166534",
        itens: ["Esquecido (Barb)", "Preso na Base", "Nariz Sangrando", "Possuído", "Preso no Avesso", "Fica de Castigo", "Muda de Cidade", "Salva os Amigos", "Fecha o Portal", "Herói da Cidade", "Hellfire Eterno", "Lenda de Hawkins", "Derrota o Vecna", "Volta dos Mortos", "Vira o Onze"],
      },
    ],
  },
  {
    nome: "Séries Virais",
    prefixo: "Séries",
    tema: "ANIME",
    fonte: "Montserrat",
    corFundoVideo: "#07060b",
    corLetraGlobal: "#ffffff",
    estiloTick: "MADEIRA",
    estiloSelecao: "VITORIA",
    atributos: [
      {
        titulo: "Personagem",
        icone: "🎬",
        cor: "#2563eb",
        itens: ["Michael Scott", "Dwight Schrute", "Tóquio", "Berlim", "Ellie", "Gi-hun (456)", "Joel Miller", "Vi", "Wandinha", "Tommy Shelby", "O Professor", "Walter White", "Jinx", "Daemon Targaryen", "Capitão Pátria"],
      },
      {
        titulo: "Universo",
        icone: "🌍",
        cor: "#4f46e5",
        itens: ["Dunder Mifflin", "Casa da Moeda", "Albuquerque", "Birmingham", "Ilha do Round 6", "Zona Quarentena", "Nevermore", "Zaun", "Piltover", "Torre Vought", "Hawkins", "Porto Real", "Pedra do Dragão", "Mundo Invertido", "O Hexcore"],
      },
      {
        titulo: "Habilidade",
        icone: "✨",
        cor: "#7c3aed",
        itens: ["Puxa-Saco", "Piada Sem Graça", "Sarcasmo Afiado", "Dança Wandinha", "Batatinha Frita", "Química Pura", "Plano Perfeito", "Imune Cordyceps", "Lábia Gângster", "Visões Psíquicas", "Gambiarra Hextec", "Caos da Jinx", "Domar Dragão", "Visão de Laser", "Telecinese"],
      },
      {
        titulo: "Item",
        icone: "🗡️",
        cor: "#0f766e",
        itens: ["Grampeador", "Cartão Ddakji", "Dalgona", "Bolinhas de Gude", "Máscara de Dalí", "Mãozinha", "Trailer do Walt", "Boné com Navalha", "Revólver do Joel", "Manopla Atlas", "Fishbones", "Cristal Hextec", "Composto V", "Irmã Sombria", "Dragão Caraxes"],
      },
      {
        titulo: "Frase",
        icone: "💬",
        cor: "#ca8a04",
        itens: ["Nããão!", "Declaro Falência", "Yeah, Science!", "Jogador 456", "Vamos Jogar?", "Bella Ciao", "Amigo Não Mente", "Peaky Blinders!", "Endure & Survive", "O Inverno Chega", "Fogo e Sangue", "Faço o Que Quero", "Say My Name", "Dracarys", "Eu Sou o Perigo"],
      },
      {
        titulo: "Destino",
        icone: "🏆",
        cor: "#b45309",
        itens: ["Demitido", "Morto no Piloto", "Eliminado", "Mordido", "Preso", "Cancelado", "Série Cancelada", "Final Odiado", "Vira Meme", "Spin-off Próprio", "Ganha Emmy", "Vence o Round 6", "Rei de Westeros", "Dono da Vought", "Vira Lenda"],
      },
    ],
  },
  {
    nome: "Memes Virais",
    prefixo: "Memes",
    tema: "TOON",
    fonte: "Titan One",
    corFundoVideo: "#14081c",
    corLetraGlobal: "#fff8ee",
    estiloTick: "ARCADE",
    estiloSelecao: "FANFARRA",
    atributos: [
      {
        titulo: "Seu Meme",
        icone: "😂",
        cor: "#f59e0b",
        itens: ["Ai Que Burro", "Senta Lá Cláudia", "Nazaré Confusa", "Gretchen", "Inês Brasil", "Receba!", "Chill Guy", "Pibble", "Low Cortisol", "Neysexual", "Rato Dançando", "Nervoso Surreal", "Que Show da Xuxa", "Risada da Sarah", "67 (Six Seven)"],
      },
      {
        titulo: "Aura",
        icone: "🔥",
        cor: "#ea580c",
        itens: ["-1000 de Aura", "-500 de Aura", "-100 de Aura", "Aura Zero", "+10 de Aura", "+50 de Aura", "+100 de Aura", "+500 de Aura", "+1000 de Aura", "Aura Farming", "Aura de Sigma", "Main Character", "Aura de Chefão", "+1 Milhão Aura", "Aura Infinita"],
      },
      {
        titulo: "Brainrot",
        icone: "🦈",
        cor: "#16a34a",
        itens: ["Trippi Troppi", "Frigo Camelo", "Boneca Ambalabu", "Bombombini", "Chimpanzini", "Lirilì Larilà", "Brr Brr Patapim", "La Vaca Saturno", "Capu Assassino", "Ballerina", "Udin Din Din Dun", "Tralalero", "Bombardiro", "Tung Tung Sahur"],
      },
      {
        titulo: "Personalidade",
        icone: "🗿",
        cor: "#475569",
        itens: ["NPC", "Figurante", "Beta", "Delulu", "Fofoqueiro", "Mewing", "Gym Rat", "Rizz Master", "Alpha", "Protagonista", "Sigma", "Gigachad", "Final Boss", "Lenda Viva", "Dono da Internet"],
      },
      {
        titulo: "Música Tema",
        icone: "🎵",
        cor: "#db2777",
        itens: ["Tubarão Te Amo", "Sigma Boy", "Espresso", "Passo Bem Solto", "APT.", "Die With A Smile", "Abracadabra", "Manchild", "Ordinary", "Soda Pop", "Tá OK", "Toca o Trompete", "Bichos Escrotos", "Puxa o Lança", "Golden"],
      },
      {
        titulo: "Destino",
        icone: "📱",
        cor: "#0891b2",
        itens: ["Ninguém Viu", "3 Views no Story", "Vira Figurinha", "Áudio no Zap", "Cancelado", "Print Vazado", "Trend no TikTok", "Remix de Funk", "1 Mi de Views", "Verificado", "Entra no BBB", "Feat com Anitta", "Documentário", "Meme Eterno", "Patrimônio BR"],
      },
    ],
  },
];

/** Peso de cada posição: escada inteira com 15 valores, espalhada com menos. */
export function pesosEspalhados(quantidade: number): number[] {
  if (quantidade < 2 || quantidade > PESOS.length) {
    throw new Error(`Um atributo viral precisa de 2 a ${PESOS.length} valores; veio ${quantidade}.`);
  }
  return Array.from({ length: quantidade }, (_, index) => PESOS[Math.round((index * (PESOS.length - 1)) / (quantidade - 1))]);
}

function montar(): CategoriaViral[] {
  const categorias: CategoriaViral[] = [];
  for (const roleta of ROLETAS_VIRAIS) {
    for (const atributo of roleta.atributos) {
      const nome = `${roleta.prefixo} · ${atributo.titulo}`;
      const pesos = pesosEspalhados(atributo.itens.length);
      const cores = coresSolidas(atributo.itens.length);
      const itens = atributo.itens.map((rotulo, index) => {
        if ([...rotulo].length > LIMITE_ROTULO) throw new Error(`${nome}: "${rotulo}" passa de ${LIMITE_ROTULO} caracteres.`);
        return {
          ordem: index,
          nome: rotulo,
          peso: pesos[index],
          corFundo: cores[index].corFundo,
          corLetra: cores[index].corLetra,
          tipoLetra: roleta.fonte,
          memeTag: tagPorPeso(pesos[index]),
        };
      });
      categorias.push({ nome, icone: atributo.icone, corDestaque: atributo.cor, itens });
    }
  }
  return categorias;
}

export const CATEGORIAS_VIRAIS: CategoriaViral[] = montar();

/** Projetos prontos no mesmo formato de prisma/projetos.json. */
export function projetosVirais() {
  return ROLETAS_VIRAIS.map((roleta) => ({
    nome: roleta.nome,
    tema: roleta.tema,
    corFundoVideo: roleta.corFundoVideo,
    corLetraGlobal: roleta.corLetraGlobal,
    tempoGiroSegundos: 4.5,
    tempoMemeSegundos: 0.7,
    tempoTransicaoSegundos: 0.8,
    tempoFichaFinalSegundos: 4,
    modoMusica: "ALEATORIA" as const,
    faixa: null,
    volumeMusica: 0.45,
    fadeInSegundos: 1.2,
    fadeOutSegundos: 1.4,
    estiloTick: roleta.estiloTick,
    volumeTick: 0.55,
    gapTickSegundos: 0.055,
    estiloSelecao: roleta.estiloSelecao,
    volumeSelecao: 0.7,
    categorias: roleta.atributos.map((atributo) => `${roleta.prefixo} · ${atributo.titulo}`),
  }));
}

export function resumoVirais() {
  return {
    roletas: ROLETAS_VIRAIS.length,
    atributos: CATEGORIAS_VIRAIS.length,
    valores: CATEGORIAS_VIRAIS.reduce((total, categoria) => total + categoria.itens.length, 0),
  };
}
