const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const STATE_FILE = path.join(__dirname, 'game.json');

const CELL_SIZE = 120;
const PADDING = 40;
const BOARD_SIZE = CELL_SIZE * 3 + PADDING * 2;

function loadState() {
  return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function checkWinner(board) {
  const lines = [
    [[0,0],[0,1],[0,2]],
    [[1,0],[1,1],[1,2]],
    [[2,0],[2,1],[2,2]],
    [[0,0],[1,0],[2,0]],
    [[0,1],[1,1],[2,1]],
    [[0,2],[1,2],[2,2]],
    [[0,0],[1,1],[2,2]],
    [[0,2],[1,1],[2,0]],
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (
      board[a[0]][a[1]] &&
      board[a[0]][a[1]] === board[b[0]][b[1]] &&
      board[a[0]][a[1]] === board[c[0]][c[1]]
    ) {
      return { winner: board[a[0]][a[1]], line };
    }
  }
  return null;
}

function isWinningCell(row, col, winLine) {
  if (!winLine) return false;
  return winLine.some(([r, c]) => r === row && c === col);
}

function buildSVG(state, baseUrl) {
  const { board, currentPlayer, winner, isDraw } = state;
  const winResult = winner ? checkWinner(board) : null;
  const winLine = winResult ? winResult.line : null;

  let statusText;
  if (winner) statusText = `${winner} wins! 🎉`;
  else if (isDraw) statusText = "It's a draw!";
  else statusText = `${currentPlayer}'s turn`;

  const cells = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const x = PADDING + col * CELL_SIZE;
      const y = PADDING + row * CELL_SIZE + 30;
      const cx = x + CELL_SIZE / 2;
      const cy = y + CELL_SIZE / 2;
      const mark = board[row][col];
      const winning = isWinningCell(row, col, winLine);

      const fillColor = winning ? '#d4edda' : '#fff';

      cells.push(`<rect x="${x}" y="${y}" width="${CELL_SIZE}" height="${CELL_SIZE}" fill="${fillColor}" stroke="#555" stroke-width="2"/>`);

      if (mark === 'X') {
        const pad = 25;
        cells.push(`
          <line x1="${x+pad}" y1="${y+pad}" x2="${x+CELL_SIZE-pad}" y2="${y+CELL_SIZE-pad}" stroke="#e74c3c" stroke-width="8" stroke-linecap="round"/>
          <line x1="${x+CELL_SIZE-pad}" y1="${y+pad}" x2="${x+pad}" y2="${y+CELL_SIZE-pad}" stroke="#e74c3c" stroke-width="8" stroke-linecap="round"/>
        `);
      } else if (mark === 'O') {
        cells.push(`<circle cx="${cx}" cy="${cy}" r="${CELL_SIZE/2 - 25}" fill="none" stroke="#3498db" stroke-width="8"/>`);
      } else if (!winner && !isDraw) {
        const href = `${baseUrl}/move?row=${row}&col=${col}`;
        cells.push(`
          <a href="${href}" target="_parent">
            <rect x="${x}" y="${y}" width="${CELL_SIZE}" height="${CELL_SIZE}" fill="transparent" stroke="none" cursor="pointer"/>
          </a>
        `);
      }
    }
  }

  const gridLines = [];
  for (let i = 1; i < 3; i++) {
    const x = PADDING + i * CELL_SIZE;
    const y = PADDING + i * CELL_SIZE + 30;
    gridLines.push(`<line x1="${x}" y1="${PADDING + 30}" x2="${x}" y2="${PADDING + 30 + CELL_SIZE * 3}" stroke="#555" stroke-width="2"/>`);
    gridLines.push(`<line x1="${PADDING}" y1="${y}" x2="${PADDING + CELL_SIZE * 3}" y2="${y}" stroke="#555" stroke-width="2"/>`);
  }

  const resetY = BOARD_SIZE + 15;
  const totalHeight = resetY + 40;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
  width="${BOARD_SIZE}" height="${totalHeight}" viewBox="0 0 ${BOARD_SIZE} ${totalHeight}">
  <rect width="${BOARD_SIZE}" height="${totalHeight}" fill="#f9f9f9" rx="12"/>
  <text x="${BOARD_SIZE / 2}" y="28" text-anchor="middle" font-family="sans-serif"
    font-size="20" font-weight="bold" fill="#333">${statusText}</text>
  ${gridLines.join('\n  ')}
  ${cells.join('\n  ')}
  <a href="${baseUrl}/reset" target="_parent">
    <rect x="${BOARD_SIZE/2 - 60}" y="${resetY}" width="120" height="30" rx="6"
      fill="#555" cursor="pointer"/>
    <text x="${BOARD_SIZE/2}" y="${resetY + 20}" text-anchor="middle"
      font-family="sans-serif" font-size="14" fill="#fff" cursor="pointer">Reset Game</text>
  </a>
</svg>`;
}

app.get('/board.svg', (req, res) => {
  const state = loadState();
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers['x-forwarded-host'] || req.get('host');
  const baseUrl = `${proto}://${host}`;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.send(buildSVG(state, baseUrl));
});

app.get('/move', (req, res) => {
  const row = parseInt(req.query.row, 10);
  const col = parseInt(req.query.col, 10);
  const state = loadState();

  if (
    !state.winner &&
    !state.isDraw &&
    row >= 0 && row < 3 &&
    col >= 0 && col < 3 &&
    state.board[row][col] === null
  ) {
    state.board[row][col] = state.currentPlayer;

    const result = checkWinner(state.board);
    if (result) {
      state.winner = result.winner;
    } else if (state.board.flat().every(c => c !== null)) {
      state.isDraw = true;
    } else {
      state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
    }

    saveState(state);
  }

  res.redirect('/board.svg');
});

app.get('/reset', (req, res) => {
  saveState({
    board: [[null,null,null],[null,null,null],[null,null,null]],
    currentPlayer: 'X',
    winner: null,
    isDraw: false,
  });
  res.redirect('/board.svg');
});

app.listen(PORT, () => {
  console.log(`Tic-tac-toe server running on port ${PORT}`);
});
