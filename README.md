# RouletteForge Studio

Estúdio local para montar roletas de atributos, sortear a ficha de um personagem e gravar um vídeo vertical de 1080×1920. O painel, a API e a renderização usam o mesmo catálogo: o que você salva em Atributos e Roletas é o que o teste e o MP4 sorteiam.

A interface fica em `http://localhost:3000`. A API está em `/api/v1`, descrita em `openapi.json` e na página `/docs`. O arquivo `mcp-server.ts` expõe as mesmas rotas como tools MCP.

## O que o projeto faz

Cada roleta é uma sequência de atributos. Um atributo, por exemplo **D&D · Classe**, tem vários valores com peso, cor, fonte e descrição. O vídeo gira um atributo por vez, para no valor sorteado, o narrador reage com voz e legenda, e segue para o próximo. No fim aparece a ficha com o poder total e o rank.

O desenho da roleta dá o mesmo espaço a cada valor, para todos os nomes caberem na tela. A chance continua ligada ao peso: o valor mais leve é o mais comum e o mais pesado é o mais raro.

## Como subir

```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npx playwright install chromium
npm run dev
```

Abra `http://localhost:3000`. O seed grava as trilhas, os narradores de exemplo, os 20 atributos e as roletas **D&D** e **Evolução**. Rodar o seed de novo regrava esse catálogo a partir do código. Roletas com outro nome, criadas por você no painel, permanecem.

O Chromium do Playwright precisa estar no cache do usuário (`~/.cache/ms-playwright`). O comando `npx playwright install chromium` faz isso. Sem ele, **Gerar Vídeo** falha ao abrir o quadro.

## Como usar o painel

O estúdio tem três abas: Atributos, Narrador e Roletas.

### Atributos

Aqui ficam as categorias e os valores. Cada valor tem nome (até 16 caracteres), peso de 2 a 1000, cor de fundo, cor da letra, fonte e descrição. Dentro de um atributo, a mesma cor sólida entra no máximo duas vezes.

A **curva da sorte**, no topo da aba, vale para todos os atributos, para o teste e para o vídeo:

| Curva | Efeito |
| --- | --- |
| 0 | Cada valor do atributo tem a mesma chance. |
| 50 | Relação atual: a chance cai com `peso` elevado a `-0.45`. |
| 100 | Os comuns ficam ainda mais prováveis e os raros ainda menos. |

A maior chance de um valor fica em 50%. A menor fica em 0,01%. O gráfico ao lado da barra mostra o atributo selecionado: cada barra é um valor e o comprimento é a chance dele.

### Narrador

Um narrador é um personagem que assiste o take e reage: abre com um gancho, cria suspense enquanto cada roleta gira, reage ao resultado e fecha pedindo comentário. A fala aparece em legenda, com a voz clonada e um avatar que troca de expressão e balança com a voz.

1. **Aba Narrador**: nome, personalidade (há três exemplos: Mestre Gorgo, Dra. Célula e Caos), a voz (grave 10 a 20 s lendo o texto sugerido, ou envie um áudio, e confira a transcrição palavra por palavra) e uma imagem de avatar por emoção (neutro, hype, choque, rindo, triste, suspense; cada uma tem um prompt pronto para gerar numa IA de imagem). Clone só a sua própria voz ou uma voz com autorização.
2. **Formulário da roleta**: escolha o narrador.
3. **Take**: **Gerar roteiro** chama o Claude (`claude-opus-5-5`), que recebe a personalidade, o tema da roleta e a ficha completa do take (com descrições, chance e raridade de cada resultado) e devolve as falas em JSON. Dá para editar qualquer fala, trocar a emoção ou reescrever só uma. **Gerar vozes** manda cada fala para o servidor de voz; o áudio fica em cache, então só falas novas ou editadas são geradas de novo. **Gravar este take** salva o take e grava o MP4 com voz, legenda, avatar e a música abaixando sob a voz.

O roteiro precisa de `ANTHROPIC_API_KEY` no `.env` (ou `ant auth login`). A voz vem do **servidor de voz** em `scripts/voz/`, que usa o [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (modelo `0.6B-Base`, clonagem a partir de poucos segundos de áudio, fala português) num contêiner Docker:

```bash
npm run voz:build   # uma vez: baixa PyTorch (CPU) e o qwen-tts (~3,4 GB)
npm run voz         # sobe em http://127.0.0.1:8765 (o modelo baixa na primeira vez)
```

Na CPU, cada fala leva perto de 12× a sua duração (um take de 10 roletas tem umas 22 falas: ~15 min). Para acelerar, rode o mesmo `scripts/voz/servidor.py` numa máquina com GPU (`VOZ_DISPOSITIVO=cuda:0`, PyTorch com CUDA) e aponte `VOZ_URL` para ela.

**Kokoro (voz pronta, rápida):** no narrador, escolha o motor Kokoro e uma das vozes em português (`pf_dora`, `pm_alex`, `pm_santa`). O modelo é o Kokoro-82M, roda nesta máquina e não clona a sua voz nem manda o texto para fora. A fala sai contínua, com pausas curtas, para o português soar mais solto.

```bash
npm run voz:kokoro:build   # uma vez: baixa o ONNX (~310 MB)
npm run voz:kokoro         # sobe em http://127.0.0.1:8767
```

**Voz com atuação (Gemini):** no narrador, escolha o motor Gemini e uma das 30 vozes. Cada fala leva uma direção de atuação conforme a emoção, além de sons como risada e suspiro (`src/server/narrador/gemini.ts`). Precisa de `GEMINI_API_KEY` no `.env`; o texto das falas vai para o Google.

**Voz com emoção local (experimental):** em `scripts/voz-emocao/`, o [Chatterbox](https://github.com/resemble-ai/chatterbox) com os pesos pt-BR muda a interpretação conforme a emoção da fala. Grave uma amostra por emoção na aba Narrador. Rode `npm run voz:emocao:build` uma vez e depois `npm run voz:emocao` (porta 8766, pico de ~7 GB de memória, cerca de 12× o tempo da fala na CPU). O áudio leva uma marca d'água inaudível.

**Avatar 3D:** modelo VRM desenhado com [three-vrm](https://github.com/pixiv/three-vrm), com piscada, gesto e expressão por emoção e a boca sincronizada pelo [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) (modo fonético, dentro do servidor de voz). O modelo que vem no estúdio é o `HairSample_Male` do VRoid Studio, CC0. No MP4 ele se move a 15 quadros por segundo.

Um narrador sem gravação usa a **voz padrão** em português ([Piper](https://github.com/OHF-Voice/piper1-gpl), voz `pt_BR-cadu-medium`, cadeia CC0), que é rápida na CPU e serve para testar; ao gravar a sua voz, **Atualizar vozes** no take refaz as falas. Falas sem áudio gerado entram só como legenda, com duração estimada.

### Roletas

Uma roleta junta até 12 atributos, na ordem em que entram no vídeo. Dá para escolher tema visual, fundo, letra global, tempo de giro, música e os sons do ponteiro e da escolha.

Os temas visuais são RPG, Anime, Mitologia, Desenho e Anos 2000. A música pode ficar desligada, fixa numa faixa ou aleatória a cada geração. As faixas nativas são Runas Arcana, Prisma Astral e Mármore Solar.

**Testar Roleta** abre o vídeo no navegador, com som, sem gravar arquivo. **Gerar Vídeo (MP4)** salva a roleta aberta e grava em `output/videos/`. O painel pede 30 quadros por segundo.

## Catálogo que vem no repositório

O catálogo fica em `src/lib/presets/catalogo.ts`. São duas roletas de 10 atributos cada, e **tudo tem descrição**: a roleta diz o tema e o objetivo, cada atributo diz o que define e cada valor diz como ele é visualmente. As descrições montam o prompt da imagem de IA da revelação final.

| Roleta | Tema | Atributos | Revelação |
| --- | --- | --- | --- |
| D&D: Ficha de Personagem | RPG | Espécie, Classe, Antecedente, Alinhamento, Atributo Forte, Arma, Magia Marcante, Item Mágico, Traço, Destino | "Seu personagem:" com retrato de fantasia |
| Evolução: Forma de Vida | Desenho | Berço da Vida, Célula, Energia, Corpo, Habitat, Locomoção, Revestimento, Sentido, Defesa, Ápice | "Evoluiu para:" com foto de documentário de natureza |

Cada lista vai do valor mais comum ao mais raro. Com 15 valores, o peso segue a escada 2, 5, 10, 20, 35, 50, 75, 100, 150, 220, 320, 450, 600, 800, 1000; com menos, os pesos se espalham por ela (o primeiro é 2 e o último 1000). A raridade que o narrador usa para dosar a reação acompanha o peso:

| Peso | Raridade |
| --- | --- |
| até 20 | comum |
| até 75 | incomum |
| até 220 | lendária |
| até 450 | mítica |
| até 800 | raríssima |
| 1000 | a mais rara de todas |

Para mudar o catálogo, edite `catalogo.ts` e rode `npm run db:seed`, que cria ou atualiza as duas roletas sem apagar o que você fez no estúdio. `npm run db:reset-catalogo` apaga **todas** as roletas e atributos do banco e recria só o catálogo (narradores e músicas ficam). O teste é `npx tsx src/lib/presets/catalogo.test.ts`. O guia de músicas e ganchos está em [docs/catalogo.md](docs/catalogo.md).

### Prompt da imagem de IA

No take, o estúdio mostra o prompt pronto. Sem modelo, ele junta a descrição da roleta e a ficha descrita (`- Categoria (o que define): Item, como ele é`). No modelo da roleta valem estes marcadores:

| Marcador | Vira |
| --- | --- |
| `{Espécie}` | nome do item sorteado naquele atributo |
| `{Espécie:descricao}` | descrição do item sorteado |
| `{roleta}` | descrição da roleta |
| `{ficha}` | todos os resultados com as descrições |

## Regras do vídeo

- A fatia desenhada é `360° / quantidade de valores`. A última fatia absorve o resto da conta para fechar o círculo.
- O sorteio usa a chance, não o tamanho da fatia. Na curva 50, um atributo de 15 valores vai de cerca de 24,76% no mais leve a 1,51% no mais pesado.
- O giro usa ease-out quártica. Cada divisória que passa no ponteiro dispara um tick, com um intervalo mínimo entre um e outro.
- Os nomes ficam em pé, saindo do centro em direção à borda. A fonte encolhe até o texto caber na fatia.
- A barra de poder, à direita, enche até um oitavo da soma dos maiores pesos de cada atributo. Essa altura cheia é mostrada como 1000%. Se o poder passa disso, a porcentagem continua subindo, a ponta direita da barra racha e o excesso escorre por fora, sem cobrir a roleta.
- O rank da ficha segue o poder bruto: Comum, Incomum a partir de 40, Raro a partir de 100, Épico a partir de 300, Lendário a partir de 800 e Mítico a partir de 1500.
- A duração base é `quantidade de atributos × (giro + transição) + ficha`. As falas do narrador somam a duração delas; antes do roteiro, o estúdio usa uma folga de 4 s + 4,5 s por atributo.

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
      {"nome": "Sol", "cor_fundo": "#ca8a04", "cor_letra": "#111111", "tipo_letra": "Inter", "peso": 2},
      {"nome": "Tempestade", "cor_fundo": "#1d4ed8", "cor_letra": "#f8fafc", "tipo_letra": "Inter", "peso": 1000}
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

## Galeria

A aba **Galeria** lista os MP4 de `output/videos/`. Cada um toca na página e tem **Baixar MP4**. A lista também sai em `GET /api/v1/videos`. O download de um arquivo é `GET /api/v1/videos/{arquivo}`; `?inline=1` abre no navegador em vez de forçar o download.

## Docker na VPS

Na VPS, com Docker e o arquivo `.env` preenchido (chave da Anthropic e, se a porta estiver aberta na internet, `ROULETTE_API_TOKEN`):

```bash
git clone <url-deste-repositorio>
cd Projeto-Roleta-Canal
cp .env.example .env
docker compose up -d --build
```

O estúdio fica em `http://SEU_VPS:3000`. O contêiner `voz` fala em português (Piper, ou Qwen3 quando o narrador tem uma gravação). Os vídeos, os uploads e o banco SQLite ficam em volumes. A primeira subida baixa o Chromium e, no contêiner de voz, o PyTorch.

## MCP

Com a API no ar, neste computador:

```bash
npx tsx mcp-server.ts --call list_roulettes
npx tsx mcp-server.ts --call list_videos
npx tsx mcp-server.ts --call render_roulette '{"id":"ID","fps":30}'
```

O arquivo para outras IAs é o [roleta-mcp.json](roleta-mcp.json), na raiz do projeto. Copie o bloco `mcpServers` para a configuração de MCP do cliente (Claude Desktop, outro Cursor, Cline, Windsurf). O estúdio precisa estar no ar em `http://127.0.0.1:3000`. A chave, se existir no `.env`, o processo lê sozinho. Não cole a chave dentro do JSON.

Para o Cursor ou o Claude controlarem a VPS de longe, use a URL `http://SEU_VPS:3000/api/mcp`. Se `ROULETTE_API_TOKEN` estiver definida, mande o header `Authorization: Bearer SUA_CHAVE`. No Cursor, em MCP:

```json
{
  "mcpServers": {
    "rouletteforge": {
      "url": "http://SEU_VPS:3000/api/mcp",
      "headers": { "Authorization": "Bearer SUA_CHAVE" }
    }
  }
}
```

Dá para, no lugar da URL, rodar o processo local apontando para a VPS: `ROULETTE_API_URL=http://SEU_VPS:3000` e `ROULETTE_API_TOKEN` no `npx tsx mcp-server.ts`.

As ferramentas cobrem o que o painel faz:

| Grupo | Ferramentas |
| --- | --- |
| Relatório | `studio_report`, `health`, `list_roulettes`, `get_roulette`, `list_videos`, `list_media`, `list_takes` |
| Credenciais | `save_credential`, `delete_credential`, `test_connection`, `set_services`, `list_services` |
| Catálogo | atributos, faixas, roletas, curva (`get_settings`, `update_settings`), simular e renderizar |
| Narrador | criar, editar, apagar, testar voz (inclusive Kokoro), status dos motores |
| Take | criar, ler, apagar; `draft_take_script` (esqueleto vazio), `set_take_narration` (escrever à mão), `write_take_script` (Claude) e gerar vozes |
| Mídia | `upload_file`, `download_media` (com `destino` grava o arquivo na máquina do MCP), `delete_video`, `delete_media` |

`save_credential` com `nome` `claude`, `voz` ou `imagem` grava a chave. `delete_credential` apaga. `test_connection` confere se o serviço aceita. `download_media` aceita o nome do MP4 ou o caminho `narracao/arquivo.mp3`.
