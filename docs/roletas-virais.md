# Roletas virais

O seed cria dez roletas temáticas, além das quatro do catálogo base. Os atributos estão em `src/lib/presets/virais.ts`. Para editar um valor, mude a lista ali e rode `npx tsx prisma/seed.ts` de novo.

| Roleta | Tema | Fonte | Atributos |
| --- | --- | --- | --- |
| Ordem Paranormal | RPG | Oswald | Agente, Origem, Trilha, Elemento, NEX, Ritual, Arma, Destino |
| Stranger Things | Anos 2000 | Alegreya | Personagem, Poder, Monstro, Local, Destino |
| Séries Virais | Anime | Montserrat | Personagem, Universo, Habilidade, Item, Frase, Destino |
| Memes Virais | Desenho | Titan One | Seu Meme, Aura, Brainrot, Personalidade, Música Tema, Destino |
| O Segredo na Floresta | RPG | Oswald | Agente, Local + Origem, Elemento, NEX, Ritual e Destino da Ordem |
| Calamidade | RPG | Oswald | Personagem, Lado + Trilha, Elemento, Arma, Ritual e Destino da Ordem |
| O Segredo na Ilha | Mitologia | Alegreya | Personagem, Local + Origem, Elemento, Ritual e Destino da Ordem |
| Sinais do Outro Lado | Anos 2000 | Bebas Neue | Personagem, Sinal + Elemento, NEX, Ritual e Destino da Ordem |
| Hexatombe | Anime | Orbitron | Alma, Corpo, Codinome, Equipe + Elemento, Arma e Destino da Ordem |
| A Roda do Tempo | Mitologia | Cinzel | Personagem, Nação, Ajah, Papel, Poder, Artefato, Inimigo, Destino |

As temporadas da Ordem reaproveitam atributos da roleta **Ordem Paranormal** (campo `extras` em `virais.ts`), então mudar **Ordem · Ritual** muda todas elas. Os personagens de cada temporada vêm da wiki de fãs da Ordem. Os locais e sinais são temáticos, sem pretensão de ser canônicos.

Cada lista vai do valor mais comum ao mais raro. Com 15 valores, o peso segue a escada de sempre, de 2 a 1000. Listas mais curtas, como **Ordem · Elemento** (6 valores) e **Memes · Brainrot** (14), espalham os pesos pela escada: o primeiro valor continua com peso 2 e o último com 1000, que dispara a tag `ego`.

## Memes reais: o que subir em cada tag

O seed já traz 129 GIFs do Tenor, cada um com tag de raridade e um efeito sonoro (veja `src/lib/presets/memes.ts`). Para pôr os memes da tabela abaixo, baixe o GIF ou MP4 e suba na aba **Memes** com a tag de raridade. Quando há mais de um meme na mesma tag, o vídeo sorteia um.

| Tag | Quando aparece | Memes que combinam |
| --- | --- | --- |
| `comum` | valor fraco, peso até 20 | Nazaré Confusa, "Ai que burro, dá zero pra ele", Gato Triste, Chloe desconfiada, "Senta lá, Cláudia" |
| `incomum` | peso 35 a 75 | "Receba!" (Luva de Pedreiro), Chill Guy, Pibble, "Rapaz, é um nervosismo surreal" |
| `lendario` | peso 100 a 220 | Risada da Sarah (BBB 26), ratos dançando com "Bichos Escrotos", "Que show da Xuxa é esse?" |
| `mitico` | peso 320 a 450 | Rock levantando a sobrancelha, Tung Tung Tung Sahur, "A jugar" (Maradona) |
| `aura` | peso 600 a 800 | edits de *aura farming* (o menino do barco), Gigachad, Sigma face |
| `ego` | peso 1000, o mais raro | Capitão Pátria sorrindo, "Say my name" (Walter White), "Eu sou o perigo", Gojo "Throughout Heaven and Earth" |

Para a Ordem Paranormal, cortes da própria série funcionam bem: a risada do Dante, um susto de jumpscare em `mitico` e uma cena do Sr. Veríssimo em `ego`. Em Stranger Things, o Eddie, a Max flutuando ao som de "Running Up That Hill" e o Onze com o nariz sangrando dão bons `aura` e `ego`.

Mantenha cada meme entre 2 e 3 segundos. Um áudio mais longo que a duração cadastrada estica o tempo do meme na tela. Para trocar o som de um meme, use **Editar** no card da aba **Memes**.

## Música de fundo

Músicas com direitos não entram no repositório. Há dois caminhos:

1. **Adicionar no TikTok, Reels ou Shorts depois de gerar o vídeo.** É o mais seguro: a plataforma tem a licença da faixa e o som entra na trend. Gere o MP4 com a música desligada ou baixa.
2. **Subir a faixa no estúdio** (Roletas → Música → fixa). Só faça isso com faixa sua, livre de direitos ou licenciada. Senão, o vídeo pode ser mutado ou derrubado.

Sugestões por roleta, para buscar na biblioteca de sons da plataforma:

| Roleta | Faixas que combinam |
| --- | --- |
| Ordem Paranormal | Remix do tema de abertura da Ordem, "Enigma do Medo" (trilha do jogo), phonk sombrio com clima de terror |
| Stranger Things | "Running Up That Hill" (Kate Bush), "Master of Puppets" (Metallica), o tema de sintetizador da abertura |
| Séries Virais | "Bella Ciao", o tema de Round 6 ("Pink Soldiers"), "Enemy" (Imagine Dragons, de Arcane), "Bloody Mary" (a trend da Wandinha) |
| Memes Virais | "Tá OK" (Dennis e Kevin O Chris), "Puxa o Lança" (MC Ig), "Golden" (KPop Demon Hunters), "Sigma Boy", "Passo Bem Solto" |

As tendências mudam toda semana. Antes de postar, veja o que está em alta no TikTok Creative Center ou no Top 50 Brasil do Spotify.

## Ideias para o título e o gancho

- "Girei a roleta e descobri meu agente da Ordem 👁️ (comenta o seu NEX)"
- "Se você tirar Vecna, você perdeu 😭"
- "Qual meme você seria? Para o vídeo no seu"
- "Sua ficha de série viral: comenta qual personagem caiu pra você"

Pedir o print do resultado nos comentários e postar uma parte 2 com o atributo mais pedido costuma aumentar o engajamento.
