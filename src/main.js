import { Game } from './Game.js';

function reportError(err) {
  console.error(err);
  const box = document.getElementById('error-overlay');
  if (box) {
    box.classList.remove('hidden');
    box.textContent = 'LỖI KHỞI TẠO GAME: ' + (err && err.message ? err.message : String(err));
  }
}

try {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Không tìm thấy thẻ canvas #game-canvas');
  }
  const game = new Game(canvas);
  game.start();
} catch (err) {
  reportError(err);
}
