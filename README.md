# RouletteForge Studio

Estúdio local para montar roletas de atributos, sortear a ficha de um personagem e gravar um vídeo vertical de 1080×1920. O painel, a API e a renderização usam o mesmo catálogo: o que você salva em Atributos e Roletas é o que o teste e o MP4 sorteiam.

A interface fica em `http://localhost:3000`. A API está em `/api/v1`, descrita em `openapi.json` e na página `/docs`. O arquivo `mcp-server.ts` expõe as mesmas rotas como tools MCP.

## O que o projeto faz

Cada roleta é uma sequência de atributos. Um atributo, por exemplo **Anime · Classe**, tem vários valores com peso, cor, fonte e tag de meme. O vídeo gira um atributo por vez, para no valor sorteado, pode mostrar um meme da tag daquele valor e segue para o próximo. No fim aparece a ficha com o poder total e o rank.

O desenho da roleta dá o mesmo espaço a cada valor, para todos os nomes caberem na tela. A chance continua ligada ao peso: o valor mais leve é o mais comum e o mais pesado é o mais raro.

## Como subir

```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npx playwright install chromium
npm run dev
```

Abra `http://localhost:3000`. O seed grava as trilhas, os memes, os 48 atributos e as quatro roletas **RPG**, **Mitologia**, **Desenho** e **Anime**. Rodar o seed de novo regrava esse catálogo a partir do código. Roletas com outro nome, criadas por você no painel, permanecem.

O Chromium do Playwright precisa estar no cache do usuário (`~/.cache/ms-playwright`). O comando `npx playwright install chromium` faz isso. Sem ele, **Gerar Vídeo** falha ao abrir o quadro.

## Como usar o painel

O estúdio tem três abas.

### Atributos

Aqui ficam as categorias e os valores. Cada valor tem nome (até 16 caracteres), peso de 2 a 1000, cor de fundo, cor da letra, fonte e tag de meme. Dentro de um atributo, a mesma cor sólida entra no máximo duas vezes.

A **curva da sorte**, no topo da aba, vale para todos os atributos, para o teste e para o vídeo:

| Curva | Efeito |
| --- | --- |
| 0 | Cada valor do atributo tem a mesma chance. |
| 50 | Relação atual: a chance cai com `peso` elevado a `-0.45`. |
| 100 | Os comuns ficam ainda mais prováveis e os raros ainda menos. |

A maior chance de um valor fica em 50%. A menor fica em 0,01%. O gráfico ao lado da barra mostra o atributo selecionado: cada barra é um valor e o comprimento é a chance dele.

### Memes

Um meme é uma imagem, GIF ou vídeo com uma ou mais tags. Quando o valor sorteado tem a mesma tag, o vídeo sorteia um meme dessa tag. As tags de raridade são `comum`, `incomum`, `lendario`, `mitico`, `aura` e `ego`. As de reação são `engraçado`, `triste`, `surpreso` e `ansioso`.

O seed cadastra 129 GIFs tirados das buscas de meme do Tenor (`https://tenor.com/pt-BR/search/meme-gifs` e buscas parecidas, como meme brasileiro, gato, cachorro, vergonha, susto, aura e sigma). Os arquivos ficam em `public/memes/tenor/` e a lista, com título, tags, duração e link de origem, em `src/lib/presets/memes.ts`. Cada tag de raridade tem de 13 a 27 GIFs.

O GIF anima no teste e no MP4. O estúdio decodifica os quadros com `ImageDecoder` e escolhe o quadro pelo tempo do meme na tela, então a gravação quadro a quadro mostra a animação certa. O meme aparece sem título e sem borda. O GIF é recortado para preencher o quadro quadrado, sem esticar, e repete em loop se for mais curto que o tempo na tela. Ao subir um GIF no painel, escolha o tipo **GIF**.

Cada meme do seed tem um efeito sonoro curto, de até 3 s, que toca no teste e entra na mixagem do MP4. São 100 sons do [MyInstants](https://www.myinstants.com) (vine boom, risada do El Risitas, violino triste, "Ai que burro", "É tetra" e outros), cortados, com fade-out e volume normalizado, em `public/memes/audio/`. Alguns memes dividem o mesmo som. São sons enviados por usuários e muitos são trechos de obras com direitos: use com o mesmo cuidado das músicas.

O meme fica na tela pela duração cadastrada. Um áudio mais longo estica esse tempo, e um mais curto não encurta. Os GIFs do seed ficam entre 2,2 s e 3,2 s.

Para mudar um meme salvo, clique em **Editar** no card, na aba **Memes**. Dá para trocar título, tags, duração, tipo, a mídia e o áudio (ou remover o áudio). Rodar o seed de novo não desfaz essas edições: ele só cria os memes que faltam e põe o som do catálogo em memes que ainda estão sem áudio. Um meme do catálogo que você excluiu volta se o seed rodar de novo, a menos que você o tire de `memes.ts`.

### Roletas

Uma roleta junta até 12 atributos, na ordem em que entram no vídeo. Dá para escolher tema visual, fundo, letra global, tempo de giro, música e os sons do ponteiro e da escolha.

Os temas visuais são RPG, Anime, Mitologia, Desenho e Anos 2000. A música pode ficar desligada, fixa numa faixa ou aleatória a cada geração. As faixas nativas são Runas Arcana, Prisma Astral e Mármore Solar.

**Testar Roleta** abre o vídeo no navegador, com som, sem gravar arquivo. **Gerar Vídeo (MP4)** salva a roleta aberta e grava em `output/videos/`. O painel pede 30 quadros por segundo.

## Catálogo que vem no repositório

Os atributos estão em `src/lib/presets/roulettes.ts`. São 12 famílias em quatro universos, 15 valores cada, 720 valores no total.

| Universo | Famílias |
| --- | --- |
| RPG | Raça, Força, Destreza, Constituição, Sabedoria, Maldição, Profissão, Classe, Mutação, Vigor, Destino, Universo |
| Mitologia | As mesmas, com nomes do panteão e dos mitos |
| Desenho | Personagem no lugar de Raça, mais as outras onze |
| Anime | Personagem no lugar de Raça, mais as outras onze |

O peso sobe nesta escada: 2, 5, 10, 20, 35, 50, 75, 100, 150, 220, 320, 450, 600, 800, 1000. A tag acompanha o peso:

| Peso | Tag | Meme |
| --- | --- | --- |
| até 20 | comum | Comum |
| até 75 | incomum | Incomum |
| até 220 | lendario | Lendário |
| até 450 | mitico | Mítico |
| até 800 | aura | Aura |
| 1000 | ego | Ego |

As quatro roletas prontas estão em `prisma/projetos.json`. Cada uma usa os 12 atributos do próprio universo, giro de 4,5 s, transição de 0,8 s, ficha de 4 s e música aleatória.

| Projeto | Tema | Ponteiro | Escolha |
| --- | --- | --- | --- |
| RPG | RPG | Madeira | Impacto |
| Mitologia | Mitologia | Harpa | Sino |
| Desenho | Desenho | Arcade | Fanfarra |
| Anime | Anime | Madeira | Impacto |

### Roletas virais

O seed também cria dez roletas temáticas: **Ordem Paranormal**, as temporadas **O Segredo na Floresta**, **Calamidade**, **O Segredo na Ilha**, **Sinais do Outro Lado** e **Hexatombe**, **A Roda do Tempo**, **Stranger Things**, **Séries Virais** e **Memes Virais**. São 45 atributos e 585 valores, definidos em `src/lib/presets/virais.ts`. O guia em [docs/roletas-virais.md](docs/roletas-virais.md) diz que meme real subir em cada tag de raridade e que músicas usar. O teste é `npx tsx src/lib/presets/virais.test.ts`.

## Regras do vídeo

- A fatia desenhada é `360° / quantidade de valores`. A última fatia absorve o resto da conta para fechar o círculo.
- O sorteio usa a chance, não o tamanho da fatia. Na curva 50, um atributo de 15 valores vai de cerca de 24,76% no mais leve a 1,51% no mais pesado.
- O giro usa ease-out quártica. Cada divisória que passa no ponteiro dispara um tick, com um intervalo mínimo entre um e outro.
- Os nomes ficam em pé, saindo do centro em direção à borda. A fonte encolhe até o texto caber na fatia.
- A barra de poder, à direita, enche até um oitavo da soma dos maiores pesos de cada atributo. Essa altura cheia é mostrada como 1000%. Se o poder passa disso, a porcentagem continua subindo, a ponta direita da barra racha e o excesso escorre por fora, sem cobrir a roleta.
- O rank da ficha segue o poder bruto: Comum, Incomum a partir de 40, Raro a partir de 100, Épico a partir de 300, Lendário a partir de 800 e Mítico a partir de 1500.
- A duração base é `quantidade de atributos × (giro + transição) + ficha`. Cada atributo que pode disparar meme soma a duração do meme mais longo daquela tag. Com as tags de raridade, uma roleta de 12 atributos fica em torno de 101 s.

## Exemplos

Testar no painel: abra **Roletas**, escolha **Desenho** e clique em **Testar Roleta**. O sorteio muda com a semente interna de cada clique.

Gerar o arquivo pelo painel: na mesma roleta, clique em **Gerar Vídeo (MP4)**. O progresso aparece no topo. No fim o navegador abre o arquivo e o caminho fica em `output/videos/`.

Simular a ficha sem desenhar o vídeo:

```bash
curl -X POST http://localhost:3000/api/v1/roulettes/$ID/simulate \
  -H 'content-type: application/json' \
  -d '{"seed":7}'
```

A resposta traz o poder total, o rank, a duração e o valor sorteado em cada atributo. A mesma `seed` reproduz o mesmo sorteio.

Gravar o MP4 pela API. O estúdio precisa estar no ar, porque o render abre `/render-view/{id}`:

```bash
curl -X POST http://localhost:3000/api/v1/roulettes/$ID/render \
  -H 'content-type: application/json' \
  -d '{"seed":7,"fps":30}'
```

Para acompanhar o progresso, peça `Accept: application/x-ndjson`. Cada linha é um JSON com `progress` e `label`. A última linha traz `download_url`.

Pela linha de comando, com o estúdio no ar:

```bash
npx tsx scripts/render-video.ts \
  --base http://localhost:3000 \
  --id "$ID" \
  --seed 7 \
  --fps 30 \
  --out output/videos/desenho-7.mp4
```

O id de cada roleta aparece em `GET /api/v1/roulettes`, no campo `id`.

Criar um atributo novo e usá-lo numa roleta:

```bash
curl -X POST http://localhost:3000/api/v1/attributes \
  -H 'content-type: application/json' \
  -d '{
    "titulo": "Canal · Clima",
    "icone": "☁️",
    "cor_destaque": "#38bdf8",
    "itens": [
      {"nome": "Sol", "cor_fundo": "#ca8a04", "cor_letra": "#111111", "tipo_letra": "Inter", "peso": 2, "meme_tag": "comum"},
      {"nome": "Tempestade", "cor_fundo": "#1d4ed8", "cor_letra": "#f8fafc", "tipo_letra": "Inter", "peso": 1000, "meme_tag": "ego"}
    ]
  }'
```

O `id` devolvido entra em `categoria_ids` no `POST /api/v1/roulettes`.

Mudar a curva global, de 0 a 100:

```bash
curl -X PUT http://localhost:3000/api/v1/settings \
  -H 'content-type: application/json' \
  -d '{"curva_chance":50}'
```

## MCP

Com a API no ar:

```bash
npx tsx mcp-server.ts --call list_roulettes
npx tsx mcp-server.ts --call simulate_roulette '{"id":"ID","seed":42}'
npx tsx mcp-server.ts --call render_roulette '{"id":"ID","fps":30}'
```

Para o protocolo MCP, rode `npx tsx mcp-server.ts`. A base é `ROULETTE_API_URL`, com padrão `http://localhost:3000`.
