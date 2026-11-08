# RouletteForge Studio

Plataforma local para montar roletas de atributos, simular a ficha de um personagem e gravar um vídeo vertical 1080×1920.

O painel em `/` cobre o catálogo de atributos, o banco de memes e os projetos de roleta. As mesmas ações existem em `/api/v1`, descritas em `openapi.json` e em `/docs`. O arquivo `mcp-server.ts` expõe essas rotas como tools MCP.

## Subir o estúdio

```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npx playwright install chromium
npm run dev
```

Abra `http://localhost:3000`. O seed cria a roleta **Canal Anime Dark #1**, o laboratório com seis pesos de 2 a 1000, três trilhas nativas e cinco memes. O meme do esqueleto traz áudio de 2,2s; o gato triste fica 3,5s sem áudio. Cada roleta escolhe um dos cinco temas e o modo de música (fixa, aleatória ou só efeitos).

## Render headless

`POST /api/v1/roulettes/{id}/render` abre `/render-view/{id}` no Chromium, avança o quadro pelo relógio da animação, grava JPEG em sequência e entrega um `.mp4` em `output/videos/`. O corpo aceita `seed` e `fps` (8 a 60, padrão 30). O painel pede 24 fps para a espera ficar mais curta.

```bash
npx tsx mcp-server.ts --call list_roulettes
npx tsx mcp-server.ts --call simulate_roulette '{"id":"ID","seed":42}'
npx tsx mcp-server.ts --call render_roulette '{"id":"ID","fps":24}'
```

Para usar o protocolo MCP, rode `npx tsx mcp-server.ts` com a API já no ar. A base é `ROULETTE_API_URL` (padrão `http://localhost:3000`).

## Regras que o vídeo segue

- A chance de cada item cai com o peso. A curva 50 usa `peso` elevado a `-0.45`. O controle global em Atributos vai de 0 (chance igual) a 100 (comuns ainda mais prováveis), com teto de 50% e piso de 0,01%. A fatia desenhada é igual para todos; a chance é que muda.
- A roleta desenha a versão normalizada dessas chances, somando 360°.
- O giro dura `tempo_giro_segundos` com ease-out quártica. Cada divisória que passa no ponteiro dispara um tick.
- Se o item vencedor tem `meme_tag` e existe meme com essa tag, um deles aparece por `tempo_meme_segundos` (0,7 s no seed).
- A duração base é `N × (giro + transição) + ficha`. O máximo soma `0,7 s` para cada atributo que pode disparar meme.
