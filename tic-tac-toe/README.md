# Tic-Tac-Toe

A multiplayer tic-tac-toe game playable directly in this README. No login needed — just click a cell to place your mark.

## Play Tic-Tac-Toe

![Game Board](https://your-server-url/board.svg)

Click any empty cell above to make your move!

[Reset Game](https://your-server-url/reset)

---

## How it works

- The board is a live SVG image fetched from the server on every page load
- Each empty cell is a clickable link — clicking it sends your move to the server
- Two players share one board (honor system — open in two browser tabs)
- Game state persists on the server in `game.json`

## Running locally

```bash
npm install
npm start
```

Server runs on `http://localhost:3000`. After deploying, replace `your-server-url` in this README with your real URL.

## Endpoints

| Endpoint | Description |
|---|---|
| `GET /board.svg` | Current board as a clickable SVG |
| `GET /move?row=N&col=N` | Place current player's mark, redirect to board |
| `GET /reset` | Reset game to initial state, redirect to board |

## Deploy to Railway

1. Push this directory to a GitHub repo
2. Create a new project on [Railway](https://railway.app) and connect the repo
3. Railway auto-detects Node.js and runs `npm start`
4. Copy the generated URL and replace `your-server-url` in this README
