# Agentic Chess

Play chess against any LLM. Point it at any OpenAI-compatible endpoint
(LM Studio, Ollama, OpenAI, ...) and the model plays Black or White by
reading a templated prompt of the position (FEN, PGN, legal moves) and
replying in standard algebraic notation. Optionally it can offer draws and
resign.

## Setup

Requires [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io).

```
pnpm install
pnpm build
```

## Run

```
pnpm server
```

Then open http://localhost:3000. Set `PORT` or `HOST` to change where it
listens.

## Developing

`pnpm dev:sync` builds the client, runs the server on
http://localhost:3000, and serves it through browser-sync with live reload.

Other scripts:

- `pnpm dev:build` — esbuild watch only
- `pnpm dev:server` — server with `node --watch`
- `pnpm dev:bs` — browser-sync proxy with live reload only
- `pnpm build` — one-off client build
- `pnpm server` — run the server without watching
- `pnpm format` — write Prettier formatting
- `pnpm format:check` — check formatting without writing
- `pnpm test` — not set up yet

## Layout

- `src/client/` — SPA (board, game loop, history, prompt templating)
- `src/server/` — Express API that proxies move requests to the LLM endpoint
- `src/public/` — HTML and static assets
- `esbuild.mjs` — client bundler (outputs to `dist/`)

Built with Express, chess.js, and chessground on a vanilla
TypeScript client.

## License

This project is licensed under the GNU General Public License v3.0. See the [COPYING](COPYING) file for details.
