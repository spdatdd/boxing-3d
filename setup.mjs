import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.basename(process.cwd()) === 'boxing-3d'
  ? process.cwd()
  : path.resolve(process.cwd(), 'boxing-3d');

const LADDER_ORDER = ['ironJaw', 'flashKid', 'iceCold', 'goldenKing'];

const files = {
  'note.md': `# First-Person Arcade Boxing 3D
- Stack: HTML5, CSS3, JS ES Modules, Three.js (Toon + Outline), Web Audio API
- [x] Giai đoạn 1: Camera FPS + PlayerArms + AnimationController (Jab, Cross, Hook, Uppercut, Block, Dodge, Hit, KO)
- [x] Giai đoạn 2: Arena.js (Võ đài 3D + dây đài + đèn sân khấu + khán giả InstancedMesh)
- [x] Giai đoạn 3: Opponent.js (Võ sĩ 3D Cel-Shaded, 4 ngoại hình, animation chiến đấu & hurtbox)
- [x] Giai đoạn 4: BoxingController.js + CombatSystem.js (Hit detection 3D thật, Health/Stamina, Combo, Crit, Guard Break, Hit Sparks)
- [x] Giai đoạn 5: OpponentAI.js (11 trạng thái AI, di chuyển võ đài, combo, phòng thủ/né, phản công, Knockdown/Get Up/KO)
- [x] Giai đoạn 6: HUD.js (7 màn hình Menu + đồng hồ/hiệp/điểm/combo) + MobileControls.js (đa chạm tối ưu mobile)
- [x] Giai đoạn 7: AudioManager.js (Web Audio arcade) + Slow-Motion K.O. + Cài đặt SFX/BGM
- [x] Chế độ Arcade Ladder (4 trận liên tiếp) & lưu điểm cao localStorage
`,

  'index.html': `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Arcade Boxing 3D</title>
  <link rel="stylesheet" href="./style.css?v=9" />
  <script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
    }
  }
  </script>
</head>
<body>
  <canvas id="game-canvas"></canvas>

  <div id="error-overlay" class="hidden"></div>
  <div id="screen-flash"></div>
  <div id="floating-layer"></div>

  <div id="round-banner" class="hidden">
    <div id="round-banner-title">HIỆP 1</div>
    <div id="round-banner-sub">FIGHT!</div>
  </div>

  <!-- 1. HUD CHIẾN ĐẤU -->
  <div id="fight-hud" class="hidden">
    <div class="hud-top">
      <div class="fighter-hud">
        <div class="bar-label">
          <span>BẠN</span>
          <span id="p-hp-val">100</span>
        </div>
        <div class="bar-track"><div id="p-hp-fill" class="bar-fill hp-player"></div></div>
        <div class="bar-track thin"><div id="p-st-fill" class="bar-fill st-player"></div></div>
        <div class="score-line">
          <span>ĐIỂM: <b id="hud-score">0</b></span>
          <span class="best-tag">KỶ LỤC: <b id="hud-best">0</b></span>
        </div>
      </div>

      <div class="hud-center">
        <div class="round-pill" id="hud-round">HIỆP 1/3</div>
        <div class="timer-box" id="hud-timer">01:30</div>
        <div class="ladder-pill hidden" id="hud-ladder">LADDER 1/4</div>
        <button id="btn-pause" class="icon-btn" aria-label="Tạm dừng">❚❚</button>
      </div>

      <div class="fighter-hud right">
        <div class="bar-label">
          <span id="o-hp-val">115</span>
          <span id="o-name">IRON JAW</span>
        </div>
        <div class="bar-track"><div id="o-hp-fill" class="bar-fill hp-opp"></div></div>
        <div class="bar-track thin"><div id="o-stun-fill" class="bar-fill stun-opp"></div></div>
        <div class="score-line right">CHOÁNG</div>
      </div>
    </div>

    <div id="combo-badge" class="hidden">
      <span id="combo-count">x2</span>
      <small>COMBO</small>
    </div>
  </div>

  <!-- 2. ĐIỀU KHIỂN CẢM ỨNG MOBILE -->
  <div id="mobile-controls" class="hidden">
    <div class="touch-cluster left-cluster">
      <button class="touch-btn def-btn" data-action="dodgeLeft">◄<span>NÉ TRÁI</span></button>
      <button class="touch-btn block-btn" data-action="block">⛨<span>ĐỠ</span></button>
      <button class="touch-btn def-btn" data-action="dodgeRight">►<span>NÉ PHẢI</span></button>
    </div>
    <div class="touch-cluster right-cluster">
      <button class="touch-btn atk-btn jab" data-action="jab">JAB<span>NHANH</span></button>
      <button class="touch-btn atk-btn cross" data-action="cross">CROSS<span>THẲNG</span></button>
      <button class="touch-btn atk-btn hook" data-action="hook">HOOK<span>XUYÊN THỦ</span></button>
      <button class="touch-btn atk-btn upper" data-action="uppercut">UPPER<span>MẠNH</span></button>
    </div>
  </div>

  <!-- 3. MAIN MENU -->
  <div id="screen-menu" class="menu-overlay">
    <div class="arcade-card">
      <div class="game-tag">FIRST-PERSON 3D</div>
      <h1 class="game-title">ARCADE<br /><span>BOXING</span></h1>
      <p class="menu-subtitle">ĐẤU ĐÀI CEL-SHADING • MOBILE &amp; DESKTOP</p>
      <div class="highscore-banner">ĐIỂM CAO NHẤT: <span id="menu-best-score">0</span></div>
      <div class="menu-actions">
        <button id="btn-menu-ladder" class="arcade-btn warn">ARCADE LADDER (4 TRẬN)</button>
        <button id="btn-menu-play" class="arcade-btn primary">ĐẤU TỰ DO</button>
        <button id="btn-menu-settings" class="arcade-btn secondary">CÀI ĐẶT</button>
      </div>
      <div class="controls-hint">
        Desktop: <b>J</b> Jab • <b>K</b> Cross • <b>U</b> Hook • <b>I</b> Upper • <b>Space</b> Đỡ • <b>A/D</b> Né • <b>Esc</b> Dừng
      </div>
    </div>
  </div>

  <!-- 4. CHỌN ĐỐI THỦ & MÀU GĂNG -->
  <div id="screen-select" class="menu-overlay hidden">
    <div class="arcade-card wide select-card">
      <h2 id="select-heading" class="panel-title">CHỌN TRẬN ĐẤU</h2>

      <div class="select-section">
        <div class="section-label">MÀU GĂNG CỦA BẠN</div>
        <div id="glove-picker" class="choice-row">
          <button class="swatch-btn active" data-glove="red"><span class="dot red"></span>ĐỎ</button>
          <button class="swatch-btn" data-glove="blue"><span class="dot blue"></span>XANH</button>
          <button class="swatch-btn" data-glove="black"><span class="dot black"></span>ĐEN</button>
          <button class="swatch-btn" data-glove="yellow"><span class="dot yellow"></span>VÀNG</button>
        </div>
      </div>

      <div id="free-opp-section" class="select-section">
        <div class="section-label">ĐỐI THỦ AI</div>
        <div id="opponent-picker" class="opp-grid">
          <button class="opp-card active" data-opp="ironJaw">
            <strong>IRON JAW</strong>
            <small>115 HP • Thủ chắc</small>
          </button>
          <button class="opp-card" data-opp="flashKid">
            <strong>FLASH KID</strong>
            <small>105 HP • Né nhanh</small>
          </button>
          <button class="opp-card" data-opp="iceCold">
            <strong>ICE COLD</strong>
            <small>125 HP • Phản công gắt</small>
          </button>
          <button class="opp-card" data-opp="goldenKing">
            <strong>GOLDEN KING</strong>
            <small>145 HP • Boss combo</small>
          </button>
        </div>
      </div>

      <div id="ladder-preview-section" class="select-section hidden">
        <div class="section-label">LỘ TRÌNH 4 VÕ SĨ LIÊN TIẾP</div>
        <div class="ladder-steps">
          <span class="step-chip">1. IRON JAW</span>
          <span class="step-chip">2. FLASH KID</span>
          <span class="step-chip">3. ICE COLD</span>
          <span class="step-chip boss">4. GOLDEN KING</span>
        </div>
      </div>

      <div class="menu-actions row">
        <button id="btn-select-back" class="arcade-btn secondary">QUAY LẠI</button>
        <button id="btn-select-fight" class="arcade-btn primary">LÊN SÀN!</button>
      </div>
    </div>
  </div>

  <!-- 5. PAUSE MENU -->
  <div id="screen-pause" class="menu-overlay hidden">
    <div class="arcade-card">
      <h2 class="panel-title">TẠM DỪNG</h2>
      <div class="menu-actions">
        <button id="btn-pause-resume" class="arcade-btn primary">TIẾP TỤC</button>
        <button id="btn-pause-restart" class="arcade-btn warn">ĐẤU LẠI</button>
        <button id="btn-pause-settings" class="arcade-btn secondary">CÀI ĐẶT</button>
        <button id="btn-pause-menu" class="arcade-btn danger">MENU CHÍNH</button>
      </div>
    </div>
  </div>

  <!-- 6. VICTORY / DEFEAT -->
  <div id="screen-result" class="menu-overlay hidden">
    <div class="arcade-card">
      <div id="result-badge" class="result-badge victory">CHIẾN THẮNG!</div>
      <h2 id="result-title" class="panel-title">K.O. ĐỐI THỦ</h2>
      <div id="new-record-pill" class="record-pill hidden">KỶ LỤC MỚI!</div>
      <div class="result-stats">
        <div><span>ĐIỂM SỐ</span><strong id="res-score">0</strong></div>
        <div><span>COMBO MAX</span><strong id="res-combo">x0</strong></div>
        <div><span>KỶ LỤC</span><strong id="res-best">0</strong></div>
      </div>
      <div class="menu-actions">
        <button id="btn-result-next" class="arcade-btn primary hidden">ĐỐI THỦ TIẾP THEO</button>
        <button id="btn-result-rematch" class="arcade-btn warn">ĐẤU LẠI</button>
        <button id="btn-result-select" class="arcade-btn secondary">ĐỔI ĐỐI THỦ</button>
        <button id="btn-result-menu" class="arcade-btn secondary">MENU CHÍNH</button>
      </div>
    </div>
  </div>

  <!-- 7. SETTINGS -->
  <div id="screen-settings" class="menu-overlay hidden">
    <div class="arcade-card">
      <h2 class="panel-title">CÀI ĐẶT</h2>
      <div class="settings-list">
        <label class="setting-row">
          <span>Âm thanh hiệu ứng (SFX)</span>
          <input id="set-sfx" type="checkbox" checked />
        </label>
        <label class="setting-row">
          <span>Nhạc nền Arcade (BGM)</span>
          <input id="set-bgm" type="checkbox" checked />
        </label>
        <label class="setting-row">
          <span>Chất lượng đồ họa</span>
          <select id="set-quality">
            <option value="high">Cao (Nét nhất)</option>
            <option value="medium" selected>Trung bình (60 FPS)</option>
            <option value="low">Thấp (Tiết kiệm pin)</option>
          </select>
        </label>
        <label class="setting-row">
          <span>Đổ bóng 3D</span>
          <input id="set-shadows" type="checkbox" checked />
        </label>
        <label class="setting-row">
          <span>Nút cảm ứng Mobile</span>
          <select id="set-touch">
            <option value="auto" selected>Tự động</option>
            <option value="show">Luôn hiện</option>
            <option value="hide">Ẩn</option>
          </select>
        </label>
      </div>
      <div class="menu-actions">
        <button id="btn-settings-close" class="arcade-btn primary">XONG</button>
      </div>
    </div>
  </div>

  <script>
    (function () {
      function showFatalError(msg) {
        var box = document.getElementById('error-overlay');
        if (!box) return;
        box.classList.remove('hidden');
        box.textContent = 'LỖI KHỞI CHẠY: ' + msg;
      }
      window.addEventListener('error', function (e) {
        showFatalError(e.message || 'Lỗi JavaScript không xác định');
      });
      window.addEventListener('unhandledrejection', function (e) {
        var reason = e.reason && e.reason.message ? e.reason.message : String(e.reason);
        showFatalError(reason);
      });
    })();
  </script>
  <script type="module" src="./src/main.js?v=9"></script>
</body>
</html>
`,

  'style.css': `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #101426;
  touch-action: none;
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
}

#game-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.hidden {
  display: none !important;
}

#error-overlay {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  max-width: 90vw;
  padding: 16px 20px;
  background: rgba(180, 20, 35, 0.96);
  color: #fff;
  border: 3px solid #ffd166;
  border-radius: 10px;
  font-weight: 800;
  font-size: 14px;
  z-index: 999;
  white-space: pre-wrap;
}

#screen-flash {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  z-index: 6;
  transition: opacity 0.16s ease-out;
}

#floating-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 15;
}

.float-text {
  position: absolute;
  left: 50%;
  top: 40%;
  transform: translate(-50%, -50%);
  font-weight: 900;
  font-size: 30px;
  color: #ffd166;
  text-shadow: 3px 3px 0 #111, -2px -2px 0 #111;
  animation: popUp 0.72s cubic-bezier(0.2, 0.85, 0.3, 1) forwards;
  white-space: nowrap;
}

.float-text.crit { color: #ff4d6d; font-size: 38px; }
.float-text.block { color: #8ecae6; font-size: 22px; }
.float-text.dodge { color: #06d6a0; font-size: 32px; }
.float-text.ko { color: #ffbe0b; font-size: 54px; }

@keyframes popUp {
  0% { opacity: 0; transform: translate(-50%, -30%) scale(0.6); }
  20% { opacity: 1; transform: translate(-50%, -60%) scale(1.15); }
  100% { opacity: 0; transform: translate(-50%, -145%) scale(0.95); }
}

#round-banner {
  position: fixed;
  top: 42%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  z-index: 25;
  pointer-events: none;
}

#round-banner-title {
  font-size: clamp(30px, 6vw, 54px);
  font-weight: 900;
  color: #fff;
  letter-spacing: 3px;
  text-shadow: 4px 4px 0 #111, -2px -2px 0 #111;
}

#round-banner-sub {
  font-size: clamp(40px, 9vw, 76px);
  font-weight: 900;
  color: #ffbe0b;
  letter-spacing: 4px;
  text-shadow: 5px 5px 0 #d90429, -3px -3px 0 #111;
}

/* HUD CHIẾN ĐẤU */
#fight-hud {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 12;
}

.hud-top {
  position: fixed;
  top: max(10px, env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  width: min(96vw, 860px);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.fighter-hud {
  flex: 1;
  max-width: 315px;
}

.bar-label {
  display: flex;
  justify-content: space-between;
  color: #fff;
  font-weight: 900;
  font-size: clamp(12px, 2vw, 15px);
  text-shadow: 2px 2px 0 #111;
  margin-bottom: 3px;
}

.bar-track {
  height: 19px;
  background: #14192d;
  border: 3px solid #111;
  border-radius: 7px;
  overflow: hidden;
  margin-bottom: 4px;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.45);
}

.bar-track.thin { height: 10px; }

.bar-fill {
  height: 100%;
  width: 100%;
  transition: width 0.09s linear;
}

.hp-player { background: linear-gradient(90deg, #06d6a0, #4cc9f0); }
.st-player { background: linear-gradient(90deg, #ffb703, #ffd166); }
.hp-opp { background: linear-gradient(90deg, #ef233c, #ff6b6b); margin-left: auto; }
.stun-opp { background: linear-gradient(90deg, #9b5de5, #f15bb5); width: 0%; margin-left: auto; }

.score-line {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 900;
  color: #ffd166;
  text-shadow: 2px 2px 0 #111;
  letter-spacing: 0.4px;
}

.best-tag {
  color: #06d6a0;
}

.score-line.right {
  justify-content: flex-end;
  color: #f15bb5;
}

.hud-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 102px;
}

.round-pill {
  background: #e63946;
  color: #fff;
  border: 2px solid #111;
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.6px;
}

.ladder-pill {
  background: #9b5de5;
  color: #fff;
  border: 2px solid #111;
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.5px;
}

.timer-box {
  background: #11162a;
  color: #ffd166;
  border: 3px solid #ffd166;
  border-radius: 10px;
  padding: 2px 10px;
  font-size: clamp(20px, 3.5vw, 28px);
  font-weight: 900;
  letter-spacing: 1px;
  box-shadow: 0 3px 0 #111;
}

.icon-btn {
  pointer-events: auto;
  width: 36px;
  height: 28px;
  border: 2px solid #111;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.9);
  color: #111;
  font-weight: 900;
  font-size: 12px;
  cursor: pointer;
}

.icon-btn:active {
  transform: scale(0.92);
  background: #ffd166;
}

#combo-badge {
  position: fixed;
  top: 116px;
  left: 50%;
  transform: translateX(-50%);
  min-width: 92px;
  padding: 6px 14px;
  background: #ffbe0b;
  border: 3px solid #111;
  border-radius: 12px;
  text-align: center;
  color: #111;
  font-weight: 900;
  line-height: 1;
  box-shadow: 4px 4px 0 #111;
}

#combo-count {
  display: block;
  font-size: 28px;
}

#combo-badge small {
  font-size: 10px;
  letter-spacing: 1.2px;
}

/* ĐIỀU KHIỂN CẢM ỨNG MOBILE */
#mobile-controls {
  position: fixed;
  inset: 0;
  pointer-events: none;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 12px max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  z-index: 14;
}

.touch-cluster {
  pointer-events: auto;
  display: grid;
  gap: 8px;
}

.left-cluster { grid-template-columns: repeat(3, minmax(56px, 68px)); }
.right-cluster { grid-template-columns: repeat(2, minmax(72px, 84px)); }

.touch-btn {
  height: 58px;
  border: 3px solid #111;
  border-radius: 14px;
  color: #111;
  font-weight: 900;
  font-size: 15px;
  line-height: 1.05;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 0 #111;
  touch-action: none;
  opacity: 0.88;
  transition: transform 0.06s ease, background 0.06s ease;
}

.touch-btn span {
  font-size: 9px;
  letter-spacing: 0.5px;
  opacity: 0.85;
  margin-top: 2px;
}

.def-btn { background: rgba(76, 201, 240, 0.9); }
.block-btn { background: rgba(6, 214, 160, 0.92); }
.atk-btn.jab { background: rgba(255, 209, 102, 0.92); }
.atk-btn.cross { background: rgba(255, 159, 28, 0.92); }
.atk-btn.hook { background: rgba(247, 127, 0, 0.92); color: #fff; }
.atk-btn.upper { background: rgba(230, 57, 70, 0.94); color: #fff; }

.touch-btn.pressed {
  transform: translateY(3px) scale(0.94);
  box-shadow: 0 1px 0 #111;
  filter: brightness(1.18);
  opacity: 1;
}

/* MÀN HÌNH MENU ARCADE */
.menu-overlay {
  position: fixed;
  inset: 0;
  background: radial-gradient(circle at center, rgba(16, 22, 46, 0.52), rgba(8, 11, 24, 0.84));
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 30;
}

.arcade-card {
  width: min(92vw, 430px);
  max-height: 92vh;
  overflow-y: auto;
  background: rgba(20, 27, 54, 0.94);
  border: 4px solid #ffd166;
  border-radius: 18px;
  padding: 22px 20px;
  text-align: center;
  color: #fff;
  box-shadow: 0 10px 0 #090d1c, 0 0 28px rgba(0, 0, 0, 0.65);
}

.arcade-card.wide { width: min(94vw, 540px); }
.select-card { background: rgba(20, 27, 54, 0.86); }

.game-tag {
  display: inline-block;
  background: #e63946;
  color: #fff;
  font-weight: 900;
  font-size: 11px;
  letter-spacing: 2px;
  padding: 4px 12px;
  border-radius: 999px;
  border: 2px solid #111;
  margin-bottom: 8px;
}

.game-title {
  font-size: clamp(36px, 8vw, 52px);
  line-height: 0.95;
  font-weight: 900;
  color: #fff;
  text-shadow: 4px 4px 0 #111;
  margin-bottom: 8px;
}

.game-title span {
  color: #ffd166;
  text-shadow: 4px 4px 0 #d90429;
}

.menu-subtitle {
  font-size: 12px;
  color: #a8dadc;
  font-weight: 700;
  letter-spacing: 1px;
  margin-bottom: 10px;
}

.highscore-banner {
  display: inline-block;
  background: #11162a;
  border: 2px solid #06d6a0;
  color: #06d6a0;
  border-radius: 999px;
  padding: 4px 14px;
  font-size: 12px;
  font-weight: 900;
  margin-bottom: 16px;
}

.highscore-banner span {
  color: #ffd166;
}

.panel-title {
  font-size: 26px;
  font-weight: 900;
  color: #ffd166;
  text-shadow: 3px 3px 0 #111;
  letter-spacing: 1px;
  margin-bottom: 14px;
}

.menu-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.menu-actions.row { flex-direction: row; }

.arcade-btn {
  flex: 1;
  padding: 13px 16px;
  border: 3px solid #111;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.8px;
  cursor: pointer;
  box-shadow: 0 4px 0 #111;
  transition: transform 0.08s ease;
}

.arcade-btn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #111;
}

.arcade-btn.primary { background: #ffd166; color: #111; }
.arcade-btn.secondary { background: #457b9d; color: #fff; }
.arcade-btn.warn { background: #06d6a0; color: #111; }
.arcade-btn.danger { background: #e63946; color: #fff; }

.controls-hint {
  margin-top: 14px;
  font-size: 11px;
  color: #cbd5e1;
  line-height: 1.5;
}

.select-section {
  margin-bottom: 14px;
  text-align: left;
}

.section-label {
  font-size: 12px;
  font-weight: 900;
  color: #8ecae6;
  letter-spacing: 1px;
  margin-bottom: 8px;
}

.choice-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.swatch-btn {
  padding: 8px 6px;
  border: 3px solid #111;
  border-radius: 10px;
  background: #1f2a4d;
  color: #fff;
  font-weight: 800;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.swatch-btn.active {
  border-color: #ffd166;
  background: #2c3e75;
}

.dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #fff;
  display: inline-block;
}
.dot.red { background: #e63946; }
.dot.blue { background: #1d70ff; }
.dot.black { background: #262930; }
.dot.yellow { background: #ffc300; }

.opp-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.opp-card {
  padding: 10px;
  border: 3px solid #111;
  border-radius: 12px;
  background: #1f2a4d;
  color: #fff;
  text-align: left;
  cursor: pointer;
}

.opp-card strong {
  display: block;
  font-size: 14px;
  color: #ffd166;
}

.opp-card small {
  font-size: 11px;
  color: #cbd5e1;
}

.opp-card.active {
  border-color: #06d6a0;
  background: #274060;
}

.ladder-steps {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.step-chip {
  background: #141b36;
  border: 2px solid #457b9d;
  border-radius: 10px;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 900;
  color: #ffd166;
}

.step-chip.boss {
  border-color: #ffbe0b;
  color: #ff595e;
}

.record-pill {
  display: inline-block;
  background: #ffbe0b;
  color: #111;
  border: 2px solid #111;
  border-radius: 999px;
  padding: 3px 12px;
  font-size: 12px;
  font-weight: 900;
  margin-bottom: 10px;
}

.result-badge {
  display: inline-block;
  padding: 5px 14px;
  border-radius: 999px;
  border: 3px solid #111;
  font-weight: 900;
  font-size: 14px;
  margin-bottom: 8px;
}

.result-badge.victory { background: #06d6a0; color: #111; }
.result-badge.defeat { background: #e63946; color: #fff; }

.result-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}

.result-stats > div {
  background: #141b36;
  border: 2px solid #2c3e75;
  border-radius: 10px;
  padding: 10px 6px;
}

.result-stats span {
  display: block;
  font-size: 10px;
  color: #8ecae6;
  font-weight: 800;
}

.result-stats strong {
  font-size: 20px;
  color: #ffd166;
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
  text-align: left;
}

.setting-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #141b36;
  border: 2px solid #2c3e75;
  border-radius: 10px;
  padding: 9px 12px;
  font-weight: 700;
  font-size: 14px;
}

.setting-row select {
  padding: 6px 8px;
  border-radius: 7px;
  border: 2px solid #111;
  font-weight: 800;
  background: #f8f9fa;
  color: #111;
}

.setting-row input[type="checkbox"] {
  width: 22px;
  height: 22px;
  accent-color: #ffd166;
}

@media (max-height: 460px) {
  .bar-track { height: 14px; }
  .timer-box { font-size: 18px; padding: 1px 8px; }
  .touch-btn { height: 50px; font-size: 13px; }
  .arcade-card { padding: 14px 16px; }
  .game-title { font-size: 32px; }
}
`,

  'src/HUD.js': `export class HUD {
  constructor(callbacks) {
    this.cb = callbacks || {};

    this.screens = {
      menu: document.getElementById('screen-menu'),
      select: document.getElementById('screen-select'),
      pause: document.getElementById('screen-pause'),
      result: document.getElementById('screen-result'),
      settings: document.getElementById('screen-settings')
    };

    this.fightHud = document.getElementById('fight-hud');
    this.floatingLayer = document.getElementById('floating-layer');
    this.screenFlash = document.getElementById('screen-flash');
    this.roundBanner = document.getElementById('round-banner');
    this.roundBannerTitle = document.getElementById('round-banner-title');
    this.roundBannerSub = document.getElementById('round-banner-sub');

    this.els = {
      menuBest: document.getElementById('menu-best-score'),
      hudBest: document.getElementById('hud-best'),
      hudLadder: document.getElementById('hud-ladder'),
      selectHeading: document.getElementById('select-heading'),
      freeOppSection: document.getElementById('free-opp-section'),
      ladderPreviewSection: document.getElementById('ladder-preview-section'),
      pHpFill: document.getElementById('p-hp-fill'),
      pHpVal: document.getElementById('p-hp-val'),
      pStFill: document.getElementById('p-st-fill'),
      oHpFill: document.getElementById('o-hp-fill'),
      oHpVal: document.getElementById('o-hp-val'),
      oName: document.getElementById('o-name'),
      oStunFill: document.getElementById('o-stun-fill'),
      round: document.getElementById('hud-round'),
      timer: document.getElementById('hud-timer'),
      score: document.getElementById('hud-score'),
      comboBadge: document.getElementById('combo-badge'),
      comboCount: document.getElementById('combo-count'),
      newRecordPill: document.getElementById('new-record-pill'),
      btnResultNext: document.getElementById('btn-result-next'),
      resBadge: document.getElementById('result-badge'),
      resTitle: document.getElementById('result-title'),
      resScore: document.getElementById('res-score'),
      resCombo: document.getElementById('res-combo'),
      resBest: document.getElementById('res-best'),
      setSfx: document.getElementById('set-sfx'),
      setBgm: document.getElementById('set-bgm'),
      setQuality: document.getElementById('set-quality'),
      setShadows: document.getElementById('set-shadows'),
      setTouch: document.getElementById('set-touch')
    };

    this.flashTimeout = null;
    this.bannerTimeout = null;
    this.bindMenuEvents();
  }

  bindClick(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }

  bindMenuEvents() {
    this.bindClick('btn-menu-ladder', () => this.cb.onOpenSelect?.('ladder'));
    this.bindClick('btn-menu-play', () => this.cb.onOpenSelect?.('free'));
    this.bindClick('btn-menu-settings', () => this.cb.onOpenSettings?.('menu'));

    this.bindClick('btn-select-back', () => this.cb.onOpenMenu?.());
    this.bindClick('btn-select-fight', () => this.cb.onStartFight?.());

    this.bindClick('btn-pause', () => this.cb.onTogglePause?.());
    this.bindClick('btn-pause-resume', () => this.cb.onTogglePause?.());
    this.bindClick('btn-pause-restart', () => this.cb.onRestartFight?.());
    this.bindClick('btn-pause-settings', () => this.cb.onOpenSettings?.('pause'));
    this.bindClick('btn-pause-menu', () => this.cb.onOpenMenu?.());

    this.bindClick('btn-result-next', () => this.cb.onNextLadderOpponent?.());
    this.bindClick('btn-result-rematch', () => this.cb.onRestartFight?.());
    this.bindClick('btn-result-select', () => this.cb.onOpenSelect?.());
    this.bindClick('btn-result-menu', () => this.cb.onOpenMenu?.());

    this.bindClick('btn-settings-close', () => this.cb.onCloseSettings?.());

    const gloveBtns = document.querySelectorAll('#glove-picker .swatch-btn');
    gloveBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        gloveBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onSelectGlove?.(btn.dataset.glove);
      });
    });

    const oppBtns = document.querySelectorAll('#opponent-picker .opp-card');
    oppBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        oppBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onSelectOpponent?.(btn.dataset.opp);
      });
    });

    if (this.els.setSfx) {
      this.els.setSfx.addEventListener('change', (e) => {
        this.cb.onChangeSfx?.(e.target.checked);
      });
    }
    if (this.els.setBgm) {
      this.els.setBgm.addEventListener('change', (e) => {
        this.cb.onChangeBgm?.(e.target.checked);
      });
    }
    if (this.els.setQuality) {
      this.els.setQuality.addEventListener('change', (e) => {
        this.cb.onChangeQuality?.(e.target.value);
      });
    }
    if (this.els.setShadows) {
      this.els.setShadows.addEventListener('change', (e) => {
        this.cb.onChangeShadows?.(e.target.checked);
      });
    }
    if (this.els.setTouch) {
      this.els.setTouch.addEventListener('change', (e) => {
        this.cb.onChangeTouchMode?.(e.target.value);
      });
    }
  }

  configureSelectMode(mode) {
    const isLadder = mode === 'ladder';
    if (this.els.selectHeading) {
      this.els.selectHeading.textContent = isLadder ? 'ARCADE LADDER (4 TRẬN)' : 'CHỌN TRẬN ĐẤU';
    }
    if (this.els.freeOppSection) {
      this.els.freeOppSection.classList.toggle('hidden', isLadder);
    }
    if (this.els.ladderPreviewSection) {
      this.els.ladderPreviewSection.classList.toggle('hidden', !isLadder);
    }
  }

  setBestScore(best) {
    const text = String(best || 0);
    if (this.els.menuBest) this.els.menuBest.textContent = text;
    if (this.els.hudBest) this.els.hudBest.textContent = text;
    if (this.els.resBest) this.els.resBest.textContent = text;
  }

  hideAllScreens() {
    Object.values(this.screens).forEach((s) => {
      if (s) s.classList.add('hidden');
    });
  }

  showScreen(name) {
    this.hideAllScreens();
    if (name && this.screens[name]) {
      this.screens[name].classList.remove('hidden');
    }
    if (this.fightHud) {
      const showHud = name === null || name === 'pause';
      this.fightHud.classList.toggle('hidden', !showHud);
    }
  }

  showResult(isVictory, reasonTitle, stats) {
    this.showScreen('result');
    if (this.els.resBadge) {
      this.els.resBadge.textContent = isVictory ? 'CHIẾN THẮNG!' : 'THẤT BẠI!';
      this.els.resBadge.className = 'result-badge ' + (isVictory ? 'victory' : 'defeat');
    }
    if (this.els.resTitle) this.els.resTitle.textContent = reasonTitle;
    if (this.els.resScore) this.els.resScore.textContent = String(stats.score || 0);
    if (this.els.resCombo) this.els.resCombo.textContent = 'x' + String(stats.maxCombo || 0);
    if (this.els.resBest) this.els.resBest.textContent = String(stats.bestScore || 0);
    if (this.els.newRecordPill) {
      this.els.newRecordPill.classList.toggle('hidden', !stats.isNewRecord);
    }
    if (this.els.btnResultNext) {
      this.els.btnResultNext.classList.toggle('hidden', !stats.canAdvanceLadder);
    }
  }

  showRoundBanner(title, subtitle, durationMs = 1350) {
    if (!this.roundBanner) return;
    if (this.roundBannerTitle) this.roundBannerTitle.textContent = title;
    if (this.roundBannerSub) this.roundBannerSub.textContent = subtitle;
    this.roundBanner.classList.remove('hidden');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => {
      if (this.roundBanner) this.roundBanner.classList.add('hidden');
    }, durationMs);
  }

  formatTime(sec) {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  updateFightHud(data) {
    const pHpPct = (data.playerHp / data.playerMaxHp) * 100;
    const pStPct = (data.playerStamina / data.playerMaxStamina) * 100;
    const oHpPct = (data.oppHp / data.oppMaxHp) * 100;
    const oStunPct = (data.oppStun / data.oppMaxStun) * 100;

    if (this.els.pHpFill) this.els.pHpFill.style.width = pHpPct + '%';
    if (this.els.pHpVal) this.els.pHpVal.textContent = String(Math.ceil(data.playerHp));
    if (this.els.pStFill) this.els.pStFill.style.width = pStPct + '%';

    if (this.els.oHpFill) this.els.oHpFill.style.width = oHpPct + '%';
    if (this.els.oHpVal) this.els.oHpVal.textContent = String(Math.ceil(data.oppHp));
    if (this.els.oName) this.els.oName.textContent = data.oppName;
    if (this.els.oStunFill) this.els.oStunFill.style.width = oStunPct + '%';

    if (this.els.round) this.els.round.textContent = 'HIỆP ' + data.round + '/' + data.maxRounds;
    if (this.els.timer) this.els.timer.textContent = this.formatTime(data.timeLeft);
    if (this.els.score) this.els.score.textContent = String(data.score);
    if (this.els.hudBest) this.els.hudBest.textContent = String(data.bestScore || 0);

    if (this.els.hudLadder) {
      this.els.hudLadder.classList.toggle('hidden', !data.isLadder);
      if (data.isLadder) {
        this.els.hudLadder.textContent = 'LADDER ' + data.ladderIndex + '/' + data.ladderTotal;
      }
    }

    if (this.els.comboBadge && this.els.comboCount) {
      if (data.combo >= 2) {
        this.els.comboBadge.classList.remove('hidden');
        this.els.comboCount.textContent = 'x' + data.combo;
      } else {
        this.els.comboBadge.classList.add('hidden');
      }
    }
  }

  spawnFloatingText(text, extraClass = '') {
    if (!this.floatingLayer || !text) return;
    const el = document.createElement('div');
    el.className = 'float-text ' + extraClass;
    el.textContent = text;
    el.style.left = (43 + Math.random() * 14) + '%';
    el.style.top = (34 + Math.random() * 12) + '%';
    this.floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), 750);
  }

  flashScreen(rgbaColor) {
    if (!this.screenFlash) return;
    this.screenFlash.style.background = rgbaColor;
    this.screenFlash.style.opacity = '1';
    clearTimeout(this.flashTimeout);
    this.flashTimeout = setTimeout(() => {
      if (this.screenFlash) this.screenFlash.style.opacity = '0';
    }, 115);
  }
}
`,

  'src/Game.js': `import { SceneManager } from './SceneManager.js';
import { CameraController } from './CameraController.js';
import { PlayerArms } from './PlayerArms.js';
import { Arena } from './Arena.js';
import { Opponent } from './Opponent.js';
import { BoxingController } from './BoxingController.js';
import { CombatSystem } from './CombatSystem.js';
import { OpponentAI } from './OpponentAI.js';
import { HUD } from './HUD.js';
import { MobileControls } from './MobileControls.js';
import { AudioManager } from './AudioManager.js';

const LADDER_LINEUP = ['ironJaw', 'flashKid', 'iceCold', 'goldenKing'];
const STORAGE_BEST_KEY = 'arcade_boxing_3d_best_score_v1';

export class Game {
  constructor(canvas) {
    this.sceneManager = new SceneManager(canvas);
    this.cameraCtrl = new CameraController();
    this.sceneManager.scene.add(this.cameraCtrl.camera);

    this.arena = new Arena(this.sceneManager);
    this.opponent = new Opponent(this.sceneManager, 'ironJaw');
    this.playerArms = new PlayerArms(this.sceneManager, this.cameraCtrl.camera);
    this.boxingCtrl = new BoxingController(this.playerArms, this.cameraCtrl);
    this.combatSystem = new CombatSystem(
      this.sceneManager,
      this.cameraCtrl,
      this.playerArms,
      this.boxingCtrl,
      this.opponent,
      (ev) => this.handleCombatEvent(ev)
    );
    this.opponentAI = new OpponentAI(
      this.opponent,
      this.boxingCtrl,
      this.combatSystem,
      (ev) => this.handleCombatEvent(ev)
    );
    this.audio = new AudioManager();

    this.state = 'menu';
    this.settingsReturnState = 'menu';
    this.mode = 'free'; // 'free' | 'ladder'
    this.ladderIndex = 0;

    this.selectedGlove = 'red';
    this.selectedOpponent = 'ironJaw';
    this.bestScore = this.loadBestScore();
    this.isNewRecordInRun = false;

    this.maxRounds = 3;
    this.roundDuration = 90;
    this.round = 1;
    this.roundTimeLeft = this.roundDuration;
    this.roundIntroTimer = 0;
    this.koEndTimer = 0;
    this.maxCombo = 0;

    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.footstepTimer = 0;

    this.hud = new HUD({
      onOpenMenu: () => this.openMenu(),
      onOpenSelect: (m) => this.openSelect(m || this.mode),
      onStartFight: () => this.startNewMatch(),
      onRestartFight: () => this.startNewMatch(),
      onNextLadderOpponent: () => this.advanceLadderMatch(),
      onTogglePause: () => this.togglePause(),
      onOpenSettings: (from) => this.openSettings(from),
      onCloseSettings: () => this.closeSettings(),
      onSelectGlove: (color) => this.setGlove(color),
      onSelectOpponent: (key) => this.setOpponent(key),
      onChangeSfx: (en) => this.audio.setSfxEnabled(en),
      onChangeBgm: (en) => {
        this.audio.setBgmEnabled(en);
        if (en && this.state === 'fight') this.audio.startBGM();
      },
      onChangeQuality: (q) => this.sceneManager.setQuality(q),
      onChangeShadows: (en) => this.sceneManager.setShadowsEnabled(en),
      onChangeTouchMode: (m) => this.mobileControls.setMode(m)
    });

    this.mobileControls = new MobileControls({
      onPunch: (type) => this.performPlayerPunch(type),
      onBlock: (active) => this.setPlayerBlock(active),
      onDodge: (dir) => this.performPlayerDodge(dir)
    });

    this.hud.setBestScore(this.bestScore);
    this.lastTime = 0;
    this.bindGlobalEvents();
    this.openMenu();
  }

  loadBestScore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_BEST_KEY);
      const parsed = Number.parseInt(raw || '0', 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch (_) {
      return 0;
    }
  }

  saveBestScore(score) {
    if (score > this.bestScore) {
      this.bestScore = score;
      this.isNewRecordInRun = true;
      this.hud.setBestScore(this.bestScore);
      try {
        window.localStorage.setItem(STORAGE_BEST_KEY, String(this.bestScore));
      } catch (_) {}
    }
  }

  setGlove(colorKey) {
    this.selectedGlove = colorKey;
    this.playerArms.setGloveColor(colorKey);
  }

  setOpponent(presetKey) {
    this.selectedOpponent = presetKey;
    this.opponent.applyPreset(presetKey);
    this.combatSystem.oppMaxHealth = this.opponentAI.getProfile().maxHealth;
  }

  triggerSlowMo(duration = 1.2, scale = 0.28) {
    this.slowMoTimer = duration;
    this.timeScale = scale;
  }

  openMenu() {
    this.state = 'menu';
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.audio.stopBGM();
    this.resetSingleFightState(this.mode === 'ladder' ? LADDER_LINEUP[0] : this.selectedOpponent);
    this.opponentAI.setEnabled(false);
    this.mobileControls.setFightActive(false);
    this.hud.showScreen('menu');
  }

  openSelect(mode) {
    this.mode = mode;
    this.state = 'select';
    this.audio.stopBGM();
    this.hud.configureSelectMode(mode);
    const previewOpp = mode === 'ladder' ? LADDER_LINEUP[0] : this.selectedOpponent;
    this.resetSingleFightState(previewOpp);
    this.opponentAI.setEnabled(false);
    this.mobileControls.setFightActive(false);
    this.hud.showScreen('select');
  }

  openSettings(fromState) {
    this.settingsReturnState = fromState || 'menu';
    this.state = 'settings';
    this.audio.stopBGM();
    this.mobileControls.setFightActive(false);
    this.hud.showScreen('settings');
  }

  closeSettings() {
    if (this.settingsReturnState === 'pause') {
      this.state = 'paused';
      this.hud.showScreen('pause');
    } else {
      this.state = 'menu';
      this.hud.showScreen('menu');
    }
  }

  togglePause() {
    if (this.state === 'fight') {
      this.state = 'paused';
      this.audio.stopBGM();
      this.boxingCtrl.setBlock(false);
      this.mobileControls.setFightActive(false);
      this.hud.showScreen('pause');
    } else if (this.state === 'paused') {
      this.state = 'fight';
      this.hud.showScreen(null);
      this.mobileControls.setFightActive(true);
      this.audio.startBGM();
    }
  }

  resetSingleFightState(oppKey) {
    this.playerArms.setGloveColor(this.selectedGlove);
    this.opponent.applyPreset(oppKey);
    this.combatSystem.oppMaxHealth = this.opponentAI.getProfile().maxHealth;
    this.boxingCtrl.reset();
    this.opponent.reset();
    this.combatSystem.reset();
    this.opponentAI.reset();
  }

  startNewMatch() {
    this.audio.unlock();
    this.ladderIndex = 0;
    this.maxCombo = 0;
    this.koEndTimer = 0;
    this.isNewRecordInRun = false;
    this.timeScale = 1;
    this.slowMoTimer = 0;

    const firstOpp = this.mode === 'ladder' ? LADDER_LINEUP[0] : this.selectedOpponent;
    this.resetSingleFightState(firstOpp);
    this.beginRound(1);
  }

  advanceLadderMatch() {
    if (this.mode !== 'ladder') return;
    if (this.ladderIndex + 1 >= LADDER_LINEUP.length) return;

    this.audio.unlock();
    this.ladderIndex++;
    const savedScore = this.boxingCtrl.score;
    this.koEndTimer = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;

    const nextOpp = LADDER_LINEUP[this.ladderIndex];
    this.resetSingleFightState(nextOpp);
    // Giữ điểm tích lũy xuyên suốt chuỗi 4 trận Ladder
    this.boxingCtrl.score = savedScore;
    this.beginRound(1);
  }

  beginRound(roundNum) {
    this.round = roundNum;
    this.roundTimeLeft = this.roundDuration;
    this.roundIntroTimer = 1.35;
    this.state = 'fight';

    if (roundNum > 1) {
      this.boxingCtrl.stamina = this.boxingCtrl.maxStamina;
      this.boxingCtrl.health = Math.min(this.boxingCtrl.maxHealth, this.boxingCtrl.health + 18);
      this.combatSystem.oppHealth = Math.min(this.combatSystem.oppMaxHealth, this.combatSystem.oppHealth + 18);
      this.combatSystem.oppStun = 0;
      this.opponent.reset();
      this.opponentAI.reset();
    }

    this.opponentAI.setEnabled(false);
    this.hud.showScreen(null);
    this.mobileControls.setFightActive(true);

    const prefix = this.mode === 'ladder'
      ? 'TRẬN ' + (this.ladderIndex + 1) + '/' + LADDER_LINEUP.length + ' • '
      : '';
    this.hud.showRoundBanner(prefix + 'HIỆP ' + roundNum, 'FIGHT!', 1350);
    this.audio.playBell(1);
    this.audio.startBGM();
    this.syncHud();
  }

  finishMatch(isVictory, reasonTitle) {
    this.state = 'result';
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.audio.stopBGM();
    this.opponentAI.setEnabled(false);
    this.mobileControls.setFightActive(false);

    if (isVictory) {
      this.boxingCtrl.score += this.mode === 'ladder' ? 500 : 250;
      this.audio.playCrowdCheer(1.6);
    }

    this.saveBestScore(this.boxingCtrl.score);

    const isLadderMidWin =
      this.mode === 'ladder' &&
      isVictory &&
      this.ladderIndex < LADDER_LINEUP.length - 1;

    const finalTitle =
      this.mode === 'ladder' && isVictory && !isLadderMidWin
        ? 'VÔ ĐỊCH LADDER!'
        : reasonTitle;

    this.hud.showResult(isVictory, finalTitle, {
      score: this.boxingCtrl.score,
      maxCombo: this.maxCombo,
      bestScore: this.bestScore,
      isNewRecord: this.isNewRecordInRun,
      canAdvanceLadder: isLadderMidWin
    });
  }

  canPlayerAct() {
    return this.state === 'fight' && this.roundIntroTimer <= 0 && !this.combatSystem.matchEnded;
  }

  performPlayerPunch(type) {
    this.audio.unlock();
    if (!this.canPlayerAct()) return;
    const launched = this.boxingCtrl.tryPunch(type);
    if (launched) {
      this.audio.playWhoosh();
      this.opponentAI.onPlayerAttack(type);
    }
  }

  setPlayerBlock(active) {
    if (this.state !== 'fight' && active) return;
    this.boxingCtrl.setBlock(active);
  }

  performPlayerDodge(dir) {
    this.audio.unlock();
    if (!this.canPlayerAct()) return;
    if (this.boxingCtrl.tryDodge(dir)) {
      this.audio.playWhoosh();
    }
  }

  bindGlobalEvents() {
    const unlockOnce = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.cameraCtrl.resize(w, h);
      this.sceneManager.resize(w, h);
      this.mobileControls.refreshVisibility();
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();

      if (e.key === 'Escape') {
        if (this.state === 'fight' || this.state === 'paused') {
          this.togglePause();
        } else if (this.state === 'settings') {
          this.closeSettings();
        }
        return;
      }

      if (this.state !== 'fight') return;

      if (k === 'j') this.performPlayerPunch('jab');
      else if (k === 'k') this.performPlayerPunch('cross');
      else if (k === 'u') this.performPlayerPunch('hook');
      else if (k === 'i') this.performPlayerPunch('uppercut');
      else if (e.code === 'Space') { e.preventDefault(); this.setPlayerBlock(true); }
      else if (k === 'a') this.performPlayerDodge(-1);
      else if (k === 'd') this.performPlayerDodge(1);
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.setPlayerBlock(false);
    });
  }

  handleCombatEvent(ev) {
    this.opponentAI.onCombatEvent(ev);
    if (this.boxingCtrl.comboCount > this.maxCombo) {
      this.maxCombo = this.boxingCtrl.comboCount;
    }

    this.saveBestScore(this.boxingCtrl.score);

    if (ev.type === 'playerHit') {
      this.audio.playPunchHit(false, false);
    } else if (ev.type === 'critHit') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(0.9);
    } else if (ev.type === 'oppStun') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.2);
    } else if (ev.type === 'oppBlock' || ev.type === 'playerBlock') {
      this.audio.playBlock();
    } else if (ev.type === 'playerDamaged') {
      this.audio.playPunchHit(true, false);
    } else if (ev.type === 'oppKnockdown') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.4);
      this.arena.triggerRopeShake(0.04, 0.45);
    } else if (ev.type === 'oppKO' || ev.type === 'playerKO') {
      this.audio.playPunchHit(true, true);
      this.audio.playBell(3);
      this.audio.playCrowdCheer(1.8);
      this.arena.triggerRopeShake(0.085, 0.9);
      this.triggerSlowMo(1.25, 0.26);
      this.koEndTimer = 1.65;
    }

    let cls = '';
    if (ev.type === 'critHit' || ev.type === 'oppStun' || ev.type === 'aiCounter') cls = 'crit';
    else if (ev.type === 'oppBlock' || ev.type === 'playerBlock') cls = 'block';
    else if (ev.type === 'perfectDodge' || ev.type === 'oppDodge' || ev.type === 'aiGetUp') cls = 'dodge';
    else if (ev.type === 'oppKO' || ev.type === 'oppKnockdown' || ev.type === 'playerKO') cls = 'ko';

    if (ev.label) this.hud.spawnFloatingText(ev.label, cls);

    if (ev.type === 'playerDamaged' || ev.type === 'playerKO') {
      this.hud.flashScreen('rgba(230, 57, 70, 0.45)');
    } else if (ev.type === 'perfectDodge') {
      this.hud.flashScreen('rgba(6, 214, 160, 0.24)');
    } else if (ev.type === 'oppKO') {
      this.hud.flashScreen('rgba(255, 209, 102, 0.35)');
    }
  }

  syncHud() {
    this.hud.updateFightHud({
      playerHp: this.boxingCtrl.health,
      playerMaxHp: this.boxingCtrl.maxHealth,
      playerStamina: this.boxingCtrl.stamina,
      playerMaxStamina: this.boxingCtrl.maxStamina,
      oppHp: this.combatSystem.oppHealth,
      oppMaxHp: this.combatSystem.oppMaxHealth,
      oppStun: this.combatSystem.oppStun,
      oppMaxStun: this.combatSystem.oppMaxStun,
      oppName: this.opponent.name,
      round: this.round,
      maxRounds: this.maxRounds,
      timeLeft: this.roundTimeLeft,
      score: this.boxingCtrl.score,
      bestScore: this.bestScore,
      combo: this.boxingCtrl.comboCount,
      isLadder: this.mode === 'ladder',
      ladderIndex: this.ladderIndex + 1,
      ladderTotal: LADDER_LINEUP.length
    });
  }

  updateFight(realDt) {
    if (this.roundIntroTimer > 0) {
      this.roundIntroTimer = Math.max(0, this.roundIntroTimer - realDt);
      if (this.roundIntroTimer <= 0) {
        this.opponentAI.setEnabled(true);
      }
    }

    if (this.combatSystem.matchEnded) {
      this.koEndTimer -= realDt;
      if (this.koEndTimer <= 0) {
        const playerWon = this.combatSystem.winner === 'player';
        this.finishMatch(playerWon, playerWon ? 'K.O. ĐỐI THỦ!' : 'BẠN BỊ K.O.!');
      }
      return;
    }

    if (this.opponent.state === 'move') {
      this.footstepTimer -= realDt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = 0.32;
        this.audio.playFootstep();
      }
    }

    if (this.roundIntroTimer <= 0) {
      this.roundTimeLeft -= realDt;
      if (this.roundTimeLeft <= 0) {
        this.audio.playBell(2);
        if (this.round < this.maxRounds) {
          this.beginRound(this.round + 1);
          return;
        }
        const pRatio = this.boxingCtrl.health / this.boxingCtrl.maxHealth;
        const oRatio = this.combatSystem.oppHealth / this.combatSystem.oppMaxHealth;
        const playerWon = pRatio >= oRatio;
        this.finishMatch(playerWon, playerWon ? 'THẮNG TÍNH ĐIỂM!' : 'THUA TÍNH ĐIỂM!');
      }
    }
  }

  start() {
    this.lastTime = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const realDt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.state !== 'paused') {
        if (this.slowMoTimer > 0) {
          this.slowMoTimer = Math.max(0, this.slowMoTimer - realDt);
          if (this.slowMoTimer <= 0) this.timeScale = 1;
        }
        const dt = realDt * this.timeScale;

        this.arena.update(dt);

        if (this.state === 'fight') {
          this.boxingCtrl.update(dt);
          this.opponentAI.update(dt);
          this.opponent.update(dt);
          this.cameraCtrl.setLookTarget(this.opponent.root.position.x, this.opponent.root.position.z);
          this.cameraCtrl.update(dt);
          this.playerArms.update(dt);
          this.combatSystem.update(dt);
          this.updateFight(realDt);
          this.syncHud();
        } else {
          this.opponent.update(dt);
          this.cameraCtrl.setLookTarget(0, 0.34);
          this.cameraCtrl.update(dt);
          this.playerArms.update(dt);
        }
      }

      this.sceneManager.render(this.cameraCtrl.camera);
    };
    requestAnimationFrame(loop);
  }
}
`
};

for (const [relPath, content] of Object.entries(files)) {
  const fullPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
  console.log('Updated:', relPath);
}

console.log('\nHoàn tất cập nhật Arcade Ladder & lưu điểm cao localStorage tại:', ROOT);