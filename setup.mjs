import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.basename(process.cwd()) === 'boxing-3d'
  ? process.cwd()
  : path.resolve(process.cwd(), 'boxing-3d');

const files = {
  'note.md': `# First-Person Arcade Boxing 3D
- Stack: HTML5, CSS3, JS ES Modules, Three.js (Toon + Outline), Web Audio API
- [x] Giai đoạn 1: Camera FPS + PlayerArms + AnimationController (Jab, Cross, Hook, Uppercut, Block, Dodge, Hit, KO)
- [x] Giai đoạn 2: Arena.js (Võ đài 3D + dây đài + đèn sân khấu + khán giả InstancedMesh)
- [x] Giai đoạn 3: Opponent.js (Võ sĩ 3D Cel-Shaded, 6 ngoại hình, telegraph riêng & hurtbox)
- [x] Giai đoạn 4: BoxingController.js + CombatSystem.js (Hit detection 3D thật, Health/Stamina, Combo, Crit, Guard Break, Hit Sparks)
- [x] Giai đoạn 5: OpponentAI.js (11 trạng thái AI, telegraph riêng, hành vi theo mức máu, 6 đấu sĩ)
- [x] Giai đoạn 6: HUD.js (7 màn hình Menu + đồng hồ/hiệp/điểm/combo) + MobileControls.js (đa chạm tối ưu mobile)
- [x] Giai đoạn 7: AudioManager.js (Web Audio arcade) + Slow-Motion K.O. + Cài đặt SFX/BGM
- [x] Arcade Ladder (6 trận liên tiếp) & lưu điểm cao localStorage
- [x] Hitstop (dừng nhịp ngắn khi đánh mạnh/crit) & cơ chế Counter Hit
- [x] Chiều sâu AI: Telegraph riêng từng đấu sĩ, hành vi theo mức máu (<35% HP) & 6 võ sĩ
- [x] Đồ họa, VFX & Âm thanh: Viền trạng thái màn hình, sao choáng 3D, tiếng đếm/thở/chuông 10s & chỉnh nút cảm ứng
`,

  'index.html': `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Arcade Boxing 3D</title>
  <link rel="stylesheet" href="./style.css?v=12" />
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
  <!-- Khung viền trạng thái màn hình: LOW HP / STUN / COUNTER -->
  <div id="state-vignette"></div>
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
        <div class="ladder-pill hidden" id="hud-ladder">LADDER 1/6</div>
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
        <button id="btn-menu-ladder" class="arcade-btn warn">ARCADE LADDER (6 TRẬN)</button>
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
        <div class="section-label">ĐỐI THỦ AI (6 VÕ SĨ)</div>
        <div id="opponent-picker" class="opp-grid">
          <button class="opp-card active" data-opp="ironJaw">
            <strong>IRON JAW</strong>
            <small>115 HP • Thủ chắc • Máu thấp đánh liều</small>
          </button>
          <button class="opp-card" data-opp="flashKid">
            <strong>FLASH KID</strong>
            <small>105 HP • Telegraph nhanh • Né cao</small>
          </button>
          <button class="opp-card" data-opp="iceCold">
            <strong>ICE COLD</strong>
            <small>125 HP • Phản công gắt • Máu thấp thủ chặt</small>
          </button>
          <button class="opp-card" data-opp="goldenKing">
            <strong>GOLDEN KING</strong>
            <small>145 HP • Boss combo • Máu thấp đánh liều</small>
          </button>
          <button class="opp-card" data-opp="viperFang">
            <strong>VIPER FANG</strong>
            <small>110 HP • Đòn móc lắt léo • Máu thấp đánh liều</small>
          </button>
          <button class="opp-card" data-opp="titanRex">
            <strong>TITAN REX</strong>
            <small>160 HP • Telegraph nặng • Máu thấp thủ chặt</small>
          </button>
        </div>
      </div>

      <div id="ladder-preview-section" class="select-section hidden">
        <div class="section-label">LỘ TRÌNH 6 VÕ SĨ LIÊN TIẾP</div>
        <div class="ladder-steps">
          <span class="step-chip">1. IRON JAW</span>
          <span class="step-chip">2. FLASH KID</span>
          <span class="step-chip">3. ICE COLD</span>
          <span class="step-chip">4. GOLDEN KING</span>
          <span class="step-chip">5. VIPER FANG</span>
          <span class="step-chip boss">6. TITAN REX</span>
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
        <label class="setting-row">
          <span>Vị trí nút cảm ứng</span>
          <select id="set-touch-pos">
            <option value="default" selected>Mặc định</option>
            <option value="wide">Đẩy ra góc (Tránh che găng)</option>
          </select>
        </label>
        <label class="setting-row">
          <span>Độ mờ nút cảm ứng</span>
          <select id="set-touch-opacity">
            <option value="0.9" selected>Rõ (90%)</option>
            <option value="0.68">Vừa (68%)</option>
            <option value="0.45">Nhẹ (45%)</option>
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
  <script type="module" src="./src/main.js?v=12"></script>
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

/* Viền trạng thái màn hình: LOW HP / STUN / COUNTER */
#state-vignette {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  z-index: 7;
  transition: opacity 0.16s ease-out, box-shadow 0.16s ease-out;
}

#state-vignette.low-hp {
  opacity: 0.9;
  box-shadow: inset 0 0 70px rgba(239, 35, 60, 0.78);
  animation: pulseVignette 0.75s ease-in-out infinite;
}

#state-vignette.stun {
  opacity: 0.85;
  box-shadow: inset 0 0 65px rgba(155, 93, 229, 0.72);
}

#state-vignette.counter {
  opacity: 0.9;
  box-shadow: inset 0 0 65px rgba(0, 245, 212, 0.72);
}

@keyframes pulseVignette {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 0.95; }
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
  --touch-opacity: 0.9;
  position: fixed;
  inset: 0;
  pointer-events: none;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 12px max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  z-index: 14;
}

#mobile-controls.wide-layout {
  align-items: center;
  padding: 16px max(8px, env(safe-area-inset-right)) 16px max(8px, env(safe-area-inset-left));
}

#mobile-controls.wide-layout .left-cluster {
  grid-template-columns: 54px;
  gap: 10px;
}

#mobile-controls.wide-layout .right-cluster {
  grid-template-columns: 64px;
  gap: 8px;
}

#mobile-controls.wide-layout .touch-btn {
  height: 52px;
  font-size: 13px;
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
  opacity: var(--touch-opacity);
  transition: transform 0.06s ease, background 0.06s ease;
}

.touch-btn span {
  font-size: 9px;
  letter-spacing: 0.5px;
  opacity: 0.85;
  margin-top: 2px;
}

.def-btn { background: rgba(76, 201, 240, 0.92); }
.block-btn { background: rgba(6, 214, 160, 0.94); }
.atk-btn.jab { background: rgba(255, 209, 102, 0.94); }
.atk-btn.cross { background: rgba(255, 159, 28, 0.94); }
.atk-btn.hook { background: rgba(247, 127, 0, 0.94); color: #fff; }
.atk-btn.upper { background: rgba(230, 57, 70, 0.96); color: #fff; }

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
  width: min(92vw, 440px);
  max-height: 92vh;
  overflow-y: auto;
  background: rgba(20, 27, 54, 0.94);
  border: 4px solid #ffd166;
  border-radius: 18px;
  padding: 20px 18px;
  text-align: center;
  color: #fff;
  box-shadow: 0 10px 0 #090d1c, 0 0 28px rgba(0, 0, 0, 0.65);
}

.arcade-card.wide { width: min(94vw, 560px); }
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
  font-size: 25px;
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
  padding: 12px 14px;
  border: 3px solid #111;
  border-radius: 12px;
  font-size: 15px;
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
  margin-bottom: 12px;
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
  gap: 7px;
}

.opp-card {
  padding: 8px 10px;
  border: 3px solid #111;
  border-radius: 12px;
  background: #1f2a4d;
  color: #fff;
  text-align: left;
  cursor: pointer;
}

.opp-card strong {
  display: block;
  font-size: 13px;
  color: #ffd166;
}

.opp-card small {
  font-size: 10.5px;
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
  gap: 8px;
  margin-bottom: 14px;
  text-align: left;
}

.setting-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #141b36;
  border: 2px solid #2c3e75;
  border-radius: 10px;
  padding: 8px 12px;
  font-weight: 700;
  font-size: 13px;
}

.setting-row select {
  padding: 5px 8px;
  border-radius: 7px;
  border: 2px solid #111;
  font-weight: 800;
  background: #f8f9fa;
  color: #111;
  font-size: 12px;
}

.setting-row input[type="checkbox"] {
  width: 20px;
  height: 20px;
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

  'src/Opponent.js': `import * as THREE from 'three';

export const OPPONENT_PRESETS = {
  ironJaw: {
    name: 'IRON JAW',
    skin: 0xd99b72,
    shorts: 0xd90429,
    trim: 0xffd166,
    glove: 0x222222,
    shoe: 0xd90429,
    hair: 0x1b1b1e,
    headStyle: 'headband',
    scale: 1.04,
    windupRatio: 0.42
  },
  flashKid: {
    name: 'FLASH KID',
    skin: 0xf1be95,
    shorts: 0x06d6a0,
    trim: 0x111111,
    glove: 0xffc300,
    shoe: 0x111111,
    hair: 0xff595e,
    headStyle: 'mohawk',
    scale: 0.96,
    windupRatio: 0.35
  },
  iceCold: {
    name: 'ICE COLD',
    skin: 0x8d5524,
    shorts: 0x1d70ff,
    trim: 0xf8f9fa,
    glove: 0xf8f9fa,
    shoe: 0x1d70ff,
    hair: 0x141414,
    headStyle: 'spiky',
    scale: 1.0,
    windupRatio: 0.4
  },
  goldenKing: {
    name: 'GOLDEN KING',
    skin: 0xc68642,
    shorts: 0x7209b7,
    trim: 0xffd166,
    glove: 0xffbe0b,
    shoe: 0xffbe0b,
    hair: 0x240046,
    headStyle: 'headband',
    scale: 1.08,
    windupRatio: 0.44
  },
  viperFang: {
    name: 'VIPER FANG',
    skin: 0xe6b89c,
    shorts: 0x2b9348,
    trim: 0xeeef20,
    glove: 0x55a630,
    shoe: 0x111111,
    hair: 0x007f5f,
    headStyle: 'mohawk',
    scale: 0.98,
    windupRatio: 0.37
  },
  titanRex: {
    name: 'TITAN REX',
    skin: 0xb5764a,
    shorts: 0xff6b00,
    trim: 0xffffff,
    glove: 0xd90429,
    shoe: 0x222222,
    hair: 0x370617,
    headStyle: 'spiky',
    scale: 1.13,
    windupRatio: 0.49
  }
};

export class Opponent {
  constructor(sceneManager, presetKey = 'ironJaw') {
    this.sm = sceneManager;
    this.root = new THREE.Group();
    this.root.position.set(0, 0, 0.34);
    this.sm.scene.add(this.root);

    this.time = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.dodgeDir = 1;
    this.hitSide = 1;
    this.hitFlashTimer = 0;
    this.attackData = null;
    this.windupRatio = 0.42;

    this.outlineMat = new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide });
    this.mats = {
      skin: this.sm.createToonMaterial(0xd99b72),
      shorts: this.sm.createToonMaterial(0xd90429),
      trim: this.sm.createToonMaterial(0xffd166),
      glove: this.sm.createToonMaterial(0x222222),
      cuff: this.sm.createToonMaterial(0xf8f9fa),
      shoe: this.sm.createToonMaterial(0xd90429),
      hair: this.sm.createToonMaterial(0x1b1b1e),
      eyeWhite: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      dark: new THREE.MeshBasicMaterial({ color: 0x111111 }),
      stunStar: new THREE.MeshBasicMaterial({ color: 0xffd166 })
    };

    this.parts = {};
    this.headStyles = {};
    this.hurtMarkers = {};
    this.stunStars = [];

    this.buildBody();
    this.buildStunHalo();
    this.applyPreset(presetKey);
  }

  // Vòng sao/tia sáng xoay quanh đầu khi đối thủ bị choáng (Stun)
  buildStunHalo() {
    this.stunGroup = new THREE.Group();
    this.stunGroup.position.set(0, 0.38, 0.02);
    this.stunGroup.visible = false;
    this.parts.head.add(this.stunGroup);

    const starGeo = new THREE.OctahedronGeometry(0.045, 0);
    const count = 4;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(starGeo, this.mats.stunStar);
      this.stunGroup.add(mesh);
      this.stunStars.push({
        mesh,
        angle: (i / count) * Math.PI * 2,
        radius: 0.24
      });
    }
  }

  updateStunHalo() {
    const active = this.state === 'stun';
    this.stunGroup.visible = active;
    if (!active) return;

    for (let i = 0; i < this.stunStars.length; i++) {
      const s = this.stunStars[i];
      const a = s.angle + this.time * 6.5;
      s.mesh.position.set(
        Math.cos(a) * s.radius,
        Math.sin(this.time * 9 + i) * 0.025,
        Math.sin(a) * s.radius
      );
      s.mesh.rotation.y += 0.14;
    }
  }

  createPart(geometry, material, outlineScale = 1.07) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const outline = new THREE.Mesh(geometry, this.outlineMat);
    outline.scale.setScalar(outlineScale);

    group.add(mesh, outline);
    return group;
  }

  buildBody() {
    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.92, 0);
    this.root.add(pelvis);
    this.parts.pelvis = pelvis;

    const shortsGeo = new THREE.BoxGeometry(0.42, 0.28, 0.28);
    const shorts = this.createPart(shortsGeo, this.mats.shorts, 1.06);
    shorts.position.y = -0.02;
    pelvis.add(shorts);

    const beltGeo = new THREE.BoxGeometry(0.44, 0.08, 0.3);
    const belt = this.createPart(beltGeo, this.mats.trim, 1.05);
    belt.position.y = 0.11;
    pelvis.add(belt);

    const torso = new THREE.Group();
    torso.position.set(0, 0.14, 0);
    pelvis.add(torso);
    this.parts.torso = torso;

    const waistGeo = new THREE.CylinderGeometry(0.21, 0.17, 0.24, 8);
    const waist = this.createPart(waistGeo, this.mats.skin, 1.07);
    waist.position.y = 0.12;
    torso.add(waist);

    const chestGeo = new THREE.CylinderGeometry(0.29, 0.21, 0.34, 8);
    chestGeo.scale(1.12, 1, 0.78);
    const chest = this.createPart(chestGeo, this.mats.skin, 1.07);
    chest.position.y = 0.36;
    torso.add(chest);

    const bodyMarker = new THREE.Object3D();
    bodyMarker.position.set(0, 0.32, 0.1);
    torso.add(bodyMarker);
    this.hurtMarkers.body = bodyMarker;

    const neckGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.12, 8);
    const neck = this.createPart(neckGeo, this.mats.skin, 1.08);
    neck.position.y = 0.56;
    torso.add(neck);

    this.buildHead(torso);
    this.parts.leftArm = this.buildArm(torso, true);
    this.parts.rightArm = this.buildArm(torso, false);
    this.parts.leftLeg = this.buildLeg(pelvis, true);
    this.parts.rightLeg = this.buildLeg(pelvis, false);
  }

  buildHead(torso) {
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.62, 0.02);
    torso.add(headGroup);
    this.parts.head = headGroup;

    const headGeo = new THREE.BoxGeometry(0.27, 0.3, 0.27);
    const headMesh = this.createPart(headGeo, this.mats.skin, 1.07);
    headMesh.position.y = 0.15;
    headGroup.add(headMesh);

    const headMarker = new THREE.Object3D();
    headMarker.position.set(0, 0.15, 0.05);
    headGroup.add(headMarker);
    this.hurtMarkers.head = headMarker;

    const earGeo = new THREE.BoxGeometry(0.05, 0.09, 0.06);
    [-0.15, 0.15].forEach((x) => {
      const ear = this.createPart(earGeo, this.mats.skin, 1.1);
      ear.position.set(x, 0.15, 0);
      headGroup.add(ear);
    });

    const eyeGeo = new THREE.BoxGeometry(0.055, 0.045, 0.02);
    const pupilGeo = new THREE.BoxGeometry(0.024, 0.026, 0.025);
    const browGeo = new THREE.BoxGeometry(0.075, 0.022, 0.025);

    this.parts.brows = [];
    [-0.065, 0.065].forEach((x, idx) => {
      const eye = new THREE.Mesh(eyeGeo, this.mats.eyeWhite);
      eye.position.set(x, 0.175, 0.136);
      const pupil = new THREE.Mesh(pupilGeo, this.mats.dark);
      pupil.position.set(x, 0.173, 0.14);

      const brow = new THREE.Mesh(browGeo, this.mats.hair);
      brow.position.set(x, 0.215, 0.142);
      brow.rotation.z = idx === 0 ? -0.22 : 0.22;
      this.parts.brows.push(brow);

      headGroup.add(eye, pupil, brow);
    });

    const noseGeo = new THREE.BoxGeometry(0.045, 0.055, 0.045);
    const nose = this.createPart(noseGeo, this.mats.skin, 1.1);
    nose.position.set(0, 0.13, 0.145);
    headGroup.add(nose);

    const mouthGeo = new THREE.BoxGeometry(0.09, 0.025, 0.02);
    const mouth = new THREE.Mesh(mouthGeo, this.mats.dark);
    mouth.position.set(0, 0.068, 0.138);
    headGroup.add(mouth);
    this.parts.mouth = mouth;

    const headbandGroup = new THREE.Group();
    const band = this.createPart(new THREE.BoxGeometry(0.29, 0.065, 0.29), this.mats.trim, 1.05);
    band.position.y = 0.245;
    const hairTop = this.createPart(new THREE.BoxGeometry(0.275, 0.07, 0.275), this.mats.hair, 1.06);
    hairTop.position.y = 0.305;
    headbandGroup.add(band, hairTop);
    headGroup.add(headbandGroup);
    this.headStyles.headband = headbandGroup;

    const mohawk = this.createPart(new THREE.BoxGeometry(0.075, 0.13, 0.29), this.mats.hair, 1.07);
    mohawk.position.set(0, 0.33, 0);
    headGroup.add(mohawk);
    this.headStyles.mohawk = mohawk;

    const spikyGroup = new THREE.Group();
    const baseCap = this.createPart(new THREE.BoxGeometry(0.28, 0.08, 0.28), this.mats.hair, 1.06);
    baseCap.position.y = 0.29;
    spikyGroup.add(baseCap);
    for (let i = -1; i <= 1; i++) {
      const spike = this.createPart(new THREE.ConeGeometry(0.055, 0.13, 5), this.mats.hair, 1.08);
      spike.position.set(i * 0.075, 0.36, 0.02);
      spike.rotation.z = -i * 0.25;
      spikyGroup.add(spike);
    }
    headGroup.add(spikyGroup);
    this.headStyles.spiky = spikyGroup;
  }

  buildArm(torso, isLeft) {
    const sign = isLeft ? 1 : -1;

    const shoulder = new THREE.Group();
    shoulder.position.set(sign * 0.34, 0.45, 0);
    torso.add(shoulder);

    const upperGeo = new THREE.CylinderGeometry(0.075, 0.062, 0.3, 8);
    const upper = this.createPart(upperGeo, this.mats.skin, 1.08);
    upper.position.y = -0.15;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.3, 0);
    shoulder.add(elbow);

    const foreGeo = new THREE.CylinderGeometry(0.062, 0.052, 0.28, 8);
    const fore = this.createPart(foreGeo, this.mats.skin, 1.08);
    fore.position.y = -0.14;
    elbow.add(fore);

    const cuffGeo = new THREE.CylinderGeometry(0.064, 0.058, 0.08, 8);
    const cuff = this.createPart(cuffGeo, this.mats.cuff, 1.08);
    cuff.position.y = -0.27;
    elbow.add(cuff);

    const gloveGeo = new THREE.SphereGeometry(0.135, 10, 8);
    gloveGeo.scale(0.95, 1.15, 0.95);
    const glove = this.createPart(gloveGeo, this.mats.glove, 1.07);
    glove.position.y = -0.38;
    elbow.add(glove);

    const thumbGeo = new THREE.SphereGeometry(0.055, 8, 6);
    const thumb = this.createPart(thumbGeo, this.mats.glove, 1.09);
    thumb.position.set(-sign * 0.09, -0.35, 0.05);
    elbow.add(thumb);

    return { sign, shoulder, elbow, glove };
  }

  buildLeg(pelvis, isLeft) {
    const sign = isLeft ? 1 : -1;

    const hip = new THREE.Group();
    hip.position.set(sign * 0.13, -0.05, isLeft ? 0.08 : -0.08);
    pelvis.add(hip);

    const shortLegGeo = new THREE.CylinderGeometry(0.105, 0.11, 0.24, 8);
    const shortLeg = this.createPart(shortLegGeo, this.mats.shorts, 1.07);
    shortLeg.position.y = -0.12;
    hip.add(shortLeg);

    const thighGeo = new THREE.CylinderGeometry(0.082, 0.072, 0.22, 8);
    const thigh = this.createPart(thighGeo, this.mats.skin, 1.08);
    thigh.position.y = -0.31;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const calfGeo = new THREE.CylinderGeometry(0.072, 0.058, 0.34, 8);
    const calf = this.createPart(calfGeo, this.mats.skin, 1.08);
    calf.position.y = -0.17;
    knee.add(calf);

    const bootShaftGeo = new THREE.CylinderGeometry(0.068, 0.065, 0.14, 8);
    const bootShaft = this.createPart(bootShaftGeo, this.mats.shoe, 1.08);
    bootShaft.position.y = -0.34;
    knee.add(bootShaft);

    const footGeo = new THREE.BoxGeometry(0.14, 0.1, 0.24);
    const foot = this.createPart(footGeo, this.mats.shoe, 1.07);
    foot.position.set(0, -0.4, 0.05);
    knee.add(foot);

    return { sign, hip, knee };
  }

  applyPreset(presetKey) {
    const p = OPPONENT_PRESETS[presetKey] || OPPONENT_PRESETS.ironJaw;
    this.presetKey = presetKey;
    this.name = p.name;
    this.windupRatio = p.windupRatio || 0.42;

    this.mats.skin.color.setHex(p.skin);
    this.mats.shorts.color.setHex(p.shorts);
    this.mats.trim.color.setHex(p.trim);
    this.mats.glove.color.setHex(p.glove);
    this.mats.shoe.color.setHex(p.shoe);
    this.mats.hair.color.setHex(p.hair);

    Object.entries(this.headStyles).forEach(([key, obj]) => {
      obj.visible = key === p.headStyle;
    });

    this.root.scale.setScalar(p.scale);
  }

  setIdle() {
    this.state = 'idle';
    this.attackData = null;
  }

  setMoving(active) {
    if (this.state === 'knockdown' || this.state === 'ko') return;
    this.state = active ? 'move' : 'idle';
  }

  setBlock(active, duration = 0.85) {
    if (this.state === 'knockdown' || this.state === 'ko') return;
    if (active) {
      this.state = 'block';
      this.stateTimer = duration;
    } else if (this.state === 'block') {
      this.state = 'idle';
    }
  }

  triggerDodge(dir = 1) {
    if (this.state === 'knockdown' || this.state === 'ko') return;
    this.state = 'dodge';
    this.dodgeDir = dir;
    this.stateTimer = 0.44;
  }

  triggerAttack(type = 'cross', onPeak = null) {
    if (this.state === 'knockdown' || this.state === 'ko' || this.state === 'stun') return false;
    const durations = { jab: 0.54, cross: 0.66, hook: 0.76, uppercut: 0.82 };
    this.state = 'attack';
    this.attackData = {
      type,
      elapsed: 0,
      progress: 0,
      duration: durations[type] || 0.66,
      peakFired: false,
      hasHit: false,
      onPeak
    };
    return true;
  }

  triggerHit(side = 1) {
    if (this.state === 'knockdown' || this.state === 'ko') return;
    this.state = 'hit';
    this.hitSide = side;
    this.stateTimer = 0.26;
    this.hitFlashTimer = 0.12;
    this.attackData = null;
  }

  triggerStun(duration = 2.0) {
    if (this.state === 'knockdown' || this.state === 'ko') return;
    this.state = 'stun';
    this.stateTimer = duration;
    this.hitFlashTimer = 0.15;
    this.attackData = null;
  }

  triggerKnockdown(isFinalKO = false) {
    this.state = isFinalKO ? 'ko' : 'knockdown';
    this.stateTimer = 0;
    this.hitFlashTimer = 0.18;
    this.attackData = null;
  }

  triggerGetUp() {
    if (this.state !== 'knockdown' && this.state !== 'ko') return;
    this.state = 'getUp';
    this.stateTimer = 0.9;
  }

  reset() {
    this.root.position.set(0, 0, 0.34);
    this.root.rotation.set(0, 0, 0);
    this.state = 'idle';
    this.stateTimer = 0;
    this.attackData = null;
    this.hitFlashTimer = 0;
    if (this.stunGroup) this.stunGroup.visible = false;
  }

  getGloveWorldPosition(isLeft) {
    const arm = isLeft ? this.parts.leftArm : this.parts.rightArm;
    const pos = new THREE.Vector3();
    arm.glove.getWorldPosition(pos);
    return pos;
  }

  getActiveAttack() {
    if (this.state !== 'attack' || !this.attackData || this.attackData.hasHit) return null;
    const strikeStart = Math.min(0.62, this.windupRatio + 0.04);
    const strikeEnd = Math.min(0.84, strikeStart + 0.22);
    const p = this.attackData.progress;
    if (p < strikeStart || p > strikeEnd) return null;

    const isLeft = this.attackData.type === 'jab' || this.attackData.type === 'hook';
    return {
      type: this.attackData.type,
      glovePos: this.getGloveWorldPosition(isLeft),
      gloveRadius: 0.18 * this.root.scale.x,
      markHit: () => { this.attackData.hasHit = true; }
    };
  }

  getHurtboxes() {
    const s = this.root.scale.x;
    const head = new THREE.Vector3();
    const body = new THREE.Vector3();
    this.hurtMarkers.head.getWorldPosition(head);
    this.hurtMarkers.body.getWorldPosition(body);
    return {
      head: { center: head, radius: 0.27 * s },
      body: { center: body, radius: 0.35 * s }
    };
  }

  updateHitFlash(dt) {
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      const flash = this.hitFlashTimer > 0 ? 0.6 : 0;
      this.mats.skin.emissive.setHex(0xffffff);
      this.mats.skin.emissiveIntensity = flash;
      this.mats.shorts.emissive.setHex(0xffffff);
      this.mats.shorts.emissiveIntensity = flash * 0.6;
    } else if (this.mats.skin.emissiveIntensity > 0) {
      this.mats.skin.emissiveIntensity = 0;
      this.mats.shorts.emissiveIntensity = 0;
    }
  }

  update(dt) {
    this.time += dt;
    this.updateHitFlash(dt);

    const bob = Math.sin(this.time * 5.2) * 0.03;
    const sway = Math.sin(this.time * 2.6) * 0.04;

    let target = {
      px: sway, py: 0.92 + bob, pz: 0,
      prx: 0, pry: -0.18, prz: 0,
      trx: 0.06, try: 0, trz: 0,
      hrx: -0.05, hry: 0.14, hrz: 0,
      lSrx: -0.58, lSry: -0.25, lSrz: 0.14, lErx: -1.78,
      rSrx: -0.52, rSry: 0.28, rSrz: -0.14, rErx: -1.85,
      lHrx: -0.16, lKrx: 0.3,
      rHrx: -0.14, rKrx: 0.28,
      mouthScaleY: 1
    };

    if (this.state === 'move') {
      const step = Math.sin(this.time * 10);
      target.py = 0.92 + Math.abs(step) * 0.05;
      target.lHrx = -0.24 + step * 0.24;
      target.rHrx = -0.24 - step * 0.24;
      target.lKrx = 0.36 + Math.max(0, -step) * 0.25;
      target.rKrx = 0.36 + Math.max(0, step) * 0.25;
    } else if (this.state === 'block') {
      this.stateTimer -= dt;
      target.py = 0.87;
      target.trx = 0.18;
      target.lSrx = -1.05; target.lSry = -0.45; target.lErx = -2.05;
      target.rSrx = -1.05; target.rSry = 0.45; target.rErx = -2.05;
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'dodge') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer / 0.44);
      const curve = Math.sin(p * Math.PI);
      target.px = this.dodgeDir * 0.38 * curve;
      target.py = 0.92 - 0.12 * curve;
      target.trz = -this.dodgeDir * 0.32 * curve;
      target.prz = -this.dodgeDir * 0.1 * curve;
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'hit') {
      this.stateTimer -= dt;
      target.pz = -0.12;
      target.trx = -0.22;
      target.hrx = -0.42;
      target.hry = this.hitSide * 0.45;
      target.lSrx = -0.2; target.lSrz = 0.55; target.lErx = -1.2;
      target.rSrx = -0.2; target.rSrz = -0.55; target.rErx = -1.2;
      target.mouthScaleY = 2.4;
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'stun') {
      this.stateTimer -= dt;
      const wobble = Math.sin(this.time * 9.5);
      target.px = wobble * 0.14;
      target.trz = wobble * 0.2;
      target.hrz = -wobble * 0.28;
      target.hrx = 0.18;
      target.lSrx = -0.25; target.lErx = -0.9;
      target.rSrx = -0.25; target.rErx = -0.9;
      target.mouthScaleY = 2.0;
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'knockdown' || this.state === 'ko') {
      target.py = 0.22;
      target.pz = -0.45;
      target.prx = -1.48;
      target.pry = 0;
      target.hrx = 0.2;
      target.lSrx = -0.2; target.lSrz = 0.85; target.lErx = -0.35;
      target.rSrx = -0.2; target.rSrz = -0.85; target.rErx = -0.35;
      target.lHrx = 0.15; target.lKrx = 0.25;
      target.rHrx = 0.15; target.rKrx = 0.25;
      target.mouthScaleY = 2.2;
    } else if (this.state === 'getUp') {
      this.stateTimer -= dt;
      const p = 1 - Math.max(0, this.stateTimer / 0.9);
      target.py = THREE.MathUtils.lerp(0.28, 0.92, p);
      target.prx = THREE.MathUtils.lerp(-1.2, 0, p);
      target.trx = THREE.MathUtils.lerp(0.45, 0.06, p);
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'attack' && this.attackData) {
      this.applyAttackPose(dt, target);
    }

    const speed = this.state === 'attack' || this.state === 'hit' ? 20 : 12;
    const k = Math.min(1, dt * speed);
    const { pelvis, torso, head, leftArm, rightArm, leftLeg, rightLeg, mouth } = this.parts;

    pelvis.position.x = THREE.MathUtils.lerp(pelvis.position.x, target.px, k);
    pelvis.position.y = THREE.MathUtils.lerp(pelvis.position.y, target.py, k);
    pelvis.position.z = THREE.MathUtils.lerp(pelvis.position.z, target.pz, k);
    pelvis.rotation.x = THREE.MathUtils.lerp(pelvis.rotation.x, target.prx, k);
    pelvis.rotation.y = THREE.MathUtils.lerp(pelvis.rotation.y, target.pry, k);
    pelvis.rotation.z = THREE.MathUtils.lerp(pelvis.rotation.z, target.prz, k);

    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, target.trx, k);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, target.try, k);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, target.trz, k);

    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, target.hrx, k);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, target.hry, k);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, target.hrz, k);

    leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, target.lSrx, k);
    leftArm.shoulder.rotation.y = THREE.MathUtils.lerp(leftArm.shoulder.rotation.y, target.lSry, k);
    leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, target.lSrz, k);
    leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, target.lErx, k);

    rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, target.rSrx, k);
    rightArm.shoulder.rotation.y = THREE.MathUtils.lerp(rightArm.shoulder.rotation.y, target.rSry, k);
    rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, target.rSrz, k);
    rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, target.rErx, k);

    leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, target.lHrx, k);
    leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, target.lKrx, k);
    rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, target.rHrx, k);
    rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, target.rKrx, k);

    mouth.scale.y = THREE.MathUtils.lerp(mouth.scale.y, target.mouthScaleY, k);
    this.updateStunHalo();
  }

  applyAttackPose(dt, target) {
    const a = this.attackData;
    a.elapsed += dt;
    const p = Math.min(1, a.elapsed / a.duration);
    a.progress = p;

    const windupEnd = this.windupRatio;
    const strikeEnd = Math.min(0.84, windupEnd + 0.24);
    const isWindup = p < windupEnd;
    const isStrike = p >= windupEnd && p < strikeEnd;

    if (isStrike && !a.peakFired && p >= windupEnd + 0.08) {
      a.peakFired = true;
      const isLeft = a.type === 'jab' || a.type === 'hook';
      a.onPeak?.(a.type, this.getGloveWorldPosition(isLeft));
    }

    if (a.type === 'jab') {
      if (isWindup) {
        target.try = 0.22;
        target.lSrx = -0.15; target.lErx = -2.0;
      } else if (isStrike) {
        target.pz = 0.26; target.try = -0.35;
        target.lSrx = -1.55; target.lSry = -0.1; target.lErx = -0.12;
      }
    } else if (a.type === 'cross') {
      if (isWindup) {
        target.try = -0.42;
        target.rSrx = 0.15; target.rErx = -1.95;
      } else if (isStrike) {
        target.pz = 0.3; target.try = 0.52;
        target.rSrx = -1.58; target.rSry = 0.16; target.rErx = -0.08;
      }
    } else if (a.type === 'hook') {
      if (isWindup) {
        target.try = 0.48;
        target.lSrx = -0.8; target.lSry = 0.65; target.lSrz = 1.05; target.lErx = -1.25;
      } else if (isStrike) {
        target.pz = 0.26; target.try = -0.65;
        target.lSrx = -1.35; target.lSry = -0.85; target.lSrz = 0.45; target.lErx = -1.25;
      }
    } else if (a.type === 'uppercut') {
      if (isWindup) {
        target.py = 0.78; target.try = -0.3; target.trx = 0.2;
        target.rSrx = 0.35; target.rErx = -1.15;
      } else if (isStrike) {
        target.py = 0.98; target.pz = 0.26; target.try = 0.38; target.trx = -0.1;
        target.rSrx = -1.9; target.rSry = 0.25; target.rErx = -1.2;
      }
    }

    if (p >= 1) {
      this.state = 'idle';
      this.attackData = null;
    }
  }
}
`,

  'src/AudioManager.js': `export class AudioManager {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.sfxEnabled = true;
    this.bgmEnabled = true;

    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  createNoiseBuffer() {
    const length = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = enabled;
    if (!enabled) this.stopBGM();
  }

  playPunchHit(heavy = false, crit = false) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = crit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 150 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + (heavy ? 0.16 : 0.1));

    gain.gain.setValueAtTime(crit ? 0.42 : heavy ? 0.34 : 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.18 : 0.12));

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(crit ? 1400 : 850, now);
      filter.Q.setValueAtTime(1.2, now);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(crit ? 0.35 : 0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.1);
    }
  }

  playBlock() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playWhoosh() {
    if (!this.sfxEnabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.09);
    filter.Q.setValueAtTime(2.0, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.12);
  }

  playFootstep() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.045);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playBell(strikes = 1, pitchScale = 1) {
    if (!this.sfxEnabled || !this.ctx) return;
    const harmonics = [780, 1210, 1890, 2620];

    for (let s = 0; s < strikes; s++) {
      const start = this.ctx.currentTime + s * 0.24;
      harmonics.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * pitchScale, start);

        const vol = 0.18 / (idx + 1);
        gain.gain.setValueAtTime(vol, start);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 1.2);
      });
    }
  }

  // Tiếng trọng tài đếm nhịp khi Knockdown
  playRefereeCount() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  // Tiếng thở dốc khi thể lực xuống thấp
  playPanting() {
    if (!this.sfxEnabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + 0.14);
    filter.Q.setValueAtTime(1.6, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.23);
  }

  // Tiếng chuông báo còn 10 giây cuối hiệp
  playTenSecondTick() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1560, now);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playCrowdCheer(duration = 1.1) {
    if (!this.sfxEnabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.Q.setValueAtTime(0.75, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  startBGM() {
    if (!this.bgmEnabled || !this.ctx || this.bgmTimer) return;

    const bassPattern = [110, 0, 110, 130.8, 146.8, 0, 130.8, 98];
    const leadPattern = [440, 0, 523.25, 0, 587.33, 523.25, 440, 392];

    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.bgmStep % 8;
      this.bgmStep++;

      const bassFreq = bassPattern[step];
      if (bassFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(bassFreq, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      }

      const leadFreq = leadPattern[step];
      if (leadFreq > 0 && this.bgmStep > 8) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(leadFreq, now);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      }

      if (step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(125, now);
        kick.frequency.exponentialRampToValueAtTime(38, now + 0.08);
        kGain.gain.setValueAtTime(0.08, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        kick.connect(kGain);
        kGain.connect(this.ctx.destination);
        kick.start(now);
        kick.stop(now + 0.1);
      }
    }, 227);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
`,

  'src/MobileControls.js': `export class MobileControls {
  constructor(handlers) {
    this.handlers = handlers || {};
    this.container = document.getElementById('mobile-controls');
    this.mode = 'auto'; // 'auto' | 'show' | 'hide'
    this.fightActive = false;

    this.activePointers = new Map();
    this.blockPointers = new Set();

    this.bindButtons();
  }

  isTouchDevice() {
    return (
      'ontouchstart' in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }

  setMode(mode) {
    this.mode = mode;
    this.refreshVisibility();
  }

  // Đổi bố cục nút: 'default' (cụm 2 góc dưới) hoặc 'wide' (đẩy ra 2 mép trái/phải)
  setLayoutPosition(pos) {
    if (!this.container) return;
    this.container.classList.toggle('wide-layout', pos === 'wide');
  }

  setOpacity(opacityValue) {
    if (!this.container) return;
    this.container.style.setProperty('--touch-opacity', String(opacityValue));
  }

  setFightActive(active) {
    this.fightActive = active;
    if (!active) {
      this.releaseAll();
    }
    this.refreshVisibility();
  }

  refreshVisibility() {
    if (!this.container) return;
    let visible = false;
    if (this.fightActive) {
      if (this.mode === 'show') visible = true;
      else if (this.mode === 'auto') visible = this.isTouchDevice() || window.innerWidth <= 1024;
    }
    this.container.classList.toggle('hidden', !visible);
  }

  triggerHaptic(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  bindButtons() {
    if (!this.container) return;

    this.container.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    this.container.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

    const buttons = this.container.querySelectorAll('button[data-action]');
    buttons.forEach((btn) => {
      const action = btn.dataset.action;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!this.fightActive) return;

        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        btn.classList.add('pressed');
        this.activePointers.set(e.pointerId, { btn, action });
        this.triggerHaptic(14);

        if (action === 'block') {
          this.blockPointers.add(e.pointerId);
          this.handlers.onBlock?.(true);
        } else if (action === 'dodgeLeft') {
          this.handlers.onDodge?.(-1);
        } else if (action === 'dodgeRight') {
          this.handlers.onDodge?.(1);
        } else {
          this.handlers.onPunch?.(action);
        }
      });

      const releasePointer = (e) => {
        const entry = this.activePointers.get(e.pointerId);
        if (!entry) return;
        entry.btn.classList.remove('pressed');
        this.activePointers.delete(e.pointerId);

        if (entry.action === 'block') {
          this.blockPointers.delete(e.pointerId);
          if (this.blockPointers.size === 0) {
            this.handlers.onBlock?.(false);
          }
        }
      };

      btn.addEventListener('pointerup', releasePointer);
      btn.addEventListener('pointercancel', releasePointer);
      btn.addEventListener('lostpointercapture', releasePointer);
    });
  }

  releaseAll() {
    this.activePointers.forEach((entry) => {
      entry.btn.classList.remove('pressed');
    });
    this.activePointers.clear();
    if (this.blockPointers.size > 0) {
      this.blockPointers.clear();
      this.handlers.onBlock?.(false);
    }
  }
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
    this.stateVignette = document.getElementById('state-vignette');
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
      setTouch: document.getElementById('set-touch'),
      setTouchPos: document.getElementById('set-touch-pos'),
      setTouchOpacity: document.getElementById('set-touch-opacity')
    };

    this.flashTimeout = null;
    this.vignetteTimeout = null;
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
    if (this.els.setTouchPos) {
      this.els.setTouchPos.addEventListener('change', (e) => {
        this.cb.onChangeTouchPos?.(e.target.value);
      });
    }
    if (this.els.setTouchOpacity) {
      this.els.setTouchOpacity.addEventListener('change', (e) => {
        this.cb.onChangeTouchOpacity?.(Number.parseFloat(e.target.value));
      });
    }
  }

  configureSelectMode(mode) {
    const isLadder = mode === 'ladder';
    if (this.els.selectHeading) {
      this.els.selectHeading.textContent = isLadder ? 'ARCADE LADDER (6 TRẬN)' : 'CHỌN TRẬN ĐẤU';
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
    if (name !== null) {
      this.setStateVignette(null, 0);
    }
  }

  // Viền trạng thái màn hình: 'low-hp' (duy trì khi máu thấp) | 'stun' | 'counter' (chớp ngắn)
  setStateVignette(mode, durationMs = 420) {
    if (!this.stateVignette) return;
    clearTimeout(this.vignetteTimeout);
    this.stateVignette.className = mode || '';

    if (mode && durationMs > 0) {
      this.vignetteTimeout = setTimeout(() => {
        if (this.stateVignette && this.stateVignette.className === mode) {
          this.stateVignette.className = '';
        }
      }, durationMs);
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

    // Viền cảnh báo khi máu người chơi xuống thấp (<= 30%)
    if (this.stateVignette && data.playerHp > 0 && pHpPct <= 30) {
      if (this.stateVignette.className === '') {
        this.stateVignette.className = 'low-hp';
      }
    } else if (this.stateVignette && this.stateVignette.className === 'low-hp') {
      this.stateVignette.className = '';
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

const LADDER_LINEUP = ['ironJaw', 'flashKid', 'iceCold', 'goldenKing', 'viperFang', 'titanRex'];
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
    this.mode = 'free';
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

    this.hitstopTimer = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.footstepTimer = 0;
    this.pantTimer = 0;
    this.refCountTimer = 0;
    this.lastTenSecMark = 99;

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
      onChangeTouchMode: (m) => this.mobileControls.setMode(m),
      onChangeTouchPos: (pos) => this.mobileControls.setLayoutPosition(pos),
      onChangeTouchOpacity: (op) => this.mobileControls.setOpacity(op)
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

  triggerHitstop(duration = 0.045) {
    if (duration > this.hitstopTimer) {
      this.hitstopTimer = duration;
    }
  }

  triggerSlowMo(duration = 1.2, scale = 0.28) {
    this.slowMoTimer = duration;
    this.timeScale = scale;
  }

  openMenu() {
    this.state = 'menu';
    this.hitstopTimer = 0;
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
    this.lastTenSecMark = 99;
    this.refCountTimer = 0;
  }

  startNewMatch() {
    this.audio.unlock();
    this.ladderIndex = 0;
    this.maxCombo = 0;
    this.koEndTimer = 0;
    this.hitstopTimer = 0;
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
    this.hitstopTimer = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;

    const nextOpp = LADDER_LINEUP[this.ladderIndex];
    this.resetSingleFightState(nextOpp);
    this.boxingCtrl.score = savedScore;
    this.beginRound(1);
  }

  beginRound(roundNum) {
    this.round = roundNum;
    this.roundTimeLeft = this.roundDuration;
    this.roundIntroTimer = 1.35;
    this.lastTenSecMark = 99;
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
    this.hitstopTimer = 0;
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

    if (ev.hitstop && ev.hitstop > 0) {
      this.triggerHitstop(ev.hitstop);
    }

    if (ev.type === 'playerHit') {
      this.audio.playPunchHit(false, false);
    } else if (ev.type === 'critHit') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(0.9);
    } else if (ev.type === 'counterHit') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.0);
      this.hud.setStateVignette('counter', 380);
    } else if (ev.type === 'oppStun') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.2);
      this.hud.setStateVignette('stun', 900);
    } else if (ev.type === 'oppBlock' || ev.type === 'playerBlock') {
      this.audio.playBlock();
    } else if (ev.type === 'playerDamaged') {
      this.audio.playPunchHit(true, false);
    } else if (ev.type === 'oppKnockdown') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.4);
      this.arena.triggerRopeShake(0.04, 0.45);
      this.refCountTimer = 0.75;
    } else if (ev.type === 'oppKO' || ev.type === 'playerKO') {
      this.audio.playPunchHit(true, true);
      this.audio.playBell(3);
      this.audio.playCrowdCheer(1.8);
      this.arena.triggerRopeShake(0.085, 0.9);
      this.triggerSlowMo(1.25, 0.26);
      this.koEndTimer = 1.65;
    }

    let cls = '';
    if (ev.type === 'critHit' || ev.type === 'counterHit' || ev.type === 'oppStun' || ev.type === 'aiCounter') {
      cls = 'crit';
    } else if (ev.type === 'oppBlock' || ev.type === 'playerBlock') {
      cls = 'block';
    } else if (ev.type === 'perfectDodge' || ev.type === 'oppDodge' || ev.type === 'aiGetUp' || ev.type === 'aiLowHp') {
      cls = 'dodge';
    } else if (ev.type === 'oppKO' || ev.type === 'oppKnockdown' || ev.type === 'playerKO') {
      cls = 'ko';
    }

    if (ev.label) this.hud.spawnFloatingText(ev.label, cls);

    if (ev.type === 'playerDamaged' || ev.type === 'playerKO') {
      this.hud.flashScreen('rgba(230, 57, 70, 0.45)');
    } else if (ev.type === 'perfectDodge') {
      this.hud.flashScreen('rgba(6, 214, 160, 0.24)');
    } else if (ev.type === 'counterHit' || ev.type === 'oppKO') {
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

    // Trọng tài đếm số khi đối thủ nằm sàn Knockdown
    if (this.opponent.state === 'knockdown') {
      this.refCountTimer -= realDt;
      if (this.refCountTimer <= 0) {
        this.refCountTimer = 0.75;
        this.audio.playRefereeCount();
      }
    }

    // Tiếng thở dốc khi thể lực xuống thấp (< 28%)
    if (!this.boxingCtrl.isKnockedOut && this.boxingCtrl.stamina / this.boxingCtrl.maxStamina < 0.28) {
      this.pantTimer -= realDt;
      if (this.pantTimer <= 0) {
        this.pantTimer = 0.65;
        this.audio.playPanting();
      }
    } else {
      this.pantTimer = 0;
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

      // Chuông báo còn 10 giây cuối mỗi hiệp
      const ceilSec = Math.ceil(this.roundTimeLeft);
      if (ceilSec <= 10 && ceilSec >= 1 && ceilSec < this.lastTenSecMark) {
        this.lastTenSecMark = ceilSec;
        this.audio.playTenSecondTick();
      }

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

        if (this.hitstopTimer > 0) {
          this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
          this.cameraCtrl.update(realDt);
          this.combatSystem.updateVfx(realDt);
          if (this.state === 'fight') {
            this.updateFight(realDt);
            this.syncHud();
          }
        } else {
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

console.log('\nHoàn tất cập nhật Đồ họa, VFX & Âm thanh tại:', ROOT);