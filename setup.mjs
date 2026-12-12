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
- [x] Giai đoạn 3: Opponent.js (Võ sĩ 3D Cel-Shaded, 4 ngoại hình, animation chiến đấu & hurtbox)
- [x] Giai đoạn 4: BoxingController.js + CombatSystem.js (Hit detection 3D thật, Health/Stamina, Combo, Crit, Guard Break, Hit Sparks)
- [x] Giai đoạn 5: OpponentAI.js (11 trạng thái AI, di chuyển võ đài, combo, phòng thủ/né, phản công, Knockdown/Get Up/KO)
- [x] Giai đoạn 6: HUD.js (7 màn hình Menu + đồng hồ/hiệp/điểm/combo) + MobileControls.js (đa chạm tối ưu mobile)
- [x] Giai đoạn 7: AudioManager.js (Web Audio arcade) + Slow-Motion K.O. + Cài đặt SFX/BGM
`,

  'index.html': `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Arcade Boxing 3D</title>
  <link rel="stylesheet" href="./style.css?v=7" />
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
        <div class="score-line">ĐIỂM: <span id="hud-score">0</span></div>
      </div>

      <div class="hud-center">
        <div class="round-pill" id="hud-round">HIỆP 1/3</div>
        <div class="timer-box" id="hud-timer">01:30</div>
        <button id="btn-pause" class="icon-btn" aria-label="Tạm dừng">❚❚</button>
      </div>

      <div class="fighter-hud right">
        <div class="bar-label">
          <span id="o-hp-val">120</span>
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
      <div class="menu-actions">
        <button id="btn-menu-play" class="arcade-btn primary">VÀO ĐẤU</button>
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
      <h2 class="panel-title">CHỌN TRẬN ĐẤU</h2>

      <div class="select-section">
        <div class="section-label">MÀU GĂNG CỦA BẠN</div>
        <div id="glove-picker" class="choice-row">
          <button class="swatch-btn active" data-glove="red"><span class="dot red"></span>ĐỎ</button>
          <button class="swatch-btn" data-glove="blue"><span class="dot blue"></span>XANH</button>
          <button class="swatch-btn" data-glove="black"><span class="dot black"></span>ĐEN</button>
          <button class="swatch-btn" data-glove="yellow"><span class="dot yellow"></span>VÀNG</button>
        </div>
      </div>

      <div class="select-section">
        <div class="section-label">ĐỐI THỦ AI</div>
        <div id="opponent-picker" class="opp-grid">
          <button class="opp-card active" data-opp="ironJaw">
            <strong>IRON JAW</strong>
            <small>Cân bằng • Thủ chắc</small>
          </button>
          <button class="opp-card" data-opp="flashKid">
            <strong>FLASH KID</strong>
            <small>Tốc độ cao • Né nhanh</small>
          </button>
          <button class="opp-card" data-opp="iceCold">
            <strong>ICE COLD</strong>
            <small>Phản công gắt</small>
          </button>
          <button class="opp-card" data-opp="goldenKing">
            <strong>GOLDEN KING</strong>
            <small>Boss • Combo nặng</small>
          </button>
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
      <div class="result-stats">
        <div><span>ĐIỂM SỐ</span><strong id="res-score">0</strong></div>
        <div><span>COMBO MAX</span><strong id="res-combo">x0</strong></div>
        <div><span>HIỆP KẾT THÚC</span><strong id="res-round">1</strong></div>
      </div>
      <div class="menu-actions">
        <button id="btn-result-rematch" class="arcade-btn primary">ĐẤU LẠI</button>
        <button id="btn-result-select" class="arcade-btn warn">ĐỔI ĐỐI THỦ</button>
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
  <script type="module" src="./src/main.js?v=7"></script>
</body>
</html>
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

  // Mở khóa AudioContext sau thao tác chạm/phím đầu tiên của người dùng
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

  // 1. Tiếng đấm trúng (nhẹ / nặng / crit)
  playPunchHit(heavy = false, crit = false) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Lực trầm (sub thump)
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

    // Tiếng đập găng (noise burst)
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

  // 2. Tiếng đỡ đòn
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

  // 3. Tiếng vung tay / né đòn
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

  // 4. Tiếng bước chân trên thảm võ đài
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

  // 5. Tiếng chuông bắt đầu / kết thúc hiệp / K.O.
  playBell(strikes = 1) {
    if (!this.sfxEnabled || !this.ctx) return;
    const harmonics = [780, 1210, 1890, 2620];

    for (let s = 0; s < strikes; s++) {
      const start = this.ctx.currentTime + s * 0.24;
      harmonics.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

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

  // 6. Tiếng khán giả cổ vũ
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

  // 7. Nhạc nền arcade boxing tổng hợp (132 BPM, nhẹ CPU)
  startBGM() {
    if (!this.bgmEnabled || !this.ctx || this.bgmTimer) return;

    const bassPattern = [110, 0, 110, 130.8, 146.8, 0, 130.8, 98];
    const leadPattern = [440, 0, 523.25, 0, 587.33, 523.25, 440, 392];

    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.bgmStep % 8;
      this.bgmStep++;

      // Bass synth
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

      // Lead arcade nhẹ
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

      // Trống kick ở nhịp chẵn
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
      resBadge: document.getElementById('result-badge'),
      resTitle: document.getElementById('result-title'),
      resScore: document.getElementById('res-score'),
      resCombo: document.getElementById('res-combo'),
      resRound: document.getElementById('res-round'),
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
    this.bindClick('btn-menu-play', () => this.cb.onOpenSelect?.());
    this.bindClick('btn-menu-settings', () => this.cb.onOpenSettings?.('menu'));

    this.bindClick('btn-select-back', () => this.cb.onOpenMenu?.());
    this.bindClick('btn-select-fight', () => this.cb.onStartFight?.());

    this.bindClick('btn-pause', () => this.cb.onTogglePause?.());
    this.bindClick('btn-pause-resume', () => this.cb.onTogglePause?.());
    this.bindClick('btn-pause-restart', () => this.cb.onRestartFight?.());
    this.bindClick('btn-pause-settings', () => this.cb.onOpenSettings?.('pause'));
    this.bindClick('btn-pause-menu', () => this.cb.onOpenMenu?.());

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
    if (this.els.resRound) this.els.resRound.textContent = String(stats.round || 1);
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
    this.selectedGlove = 'red';
    this.selectedOpponent = 'ironJaw';

    this.maxRounds = 3;
    this.roundDuration = 90;
    this.round = 1;
    this.roundTimeLeft = this.roundDuration;
    this.roundIntroTimer = 0;
    this.koEndTimer = 0;
    this.maxCombo = 0;

    // Hiệu ứng Slow-Motion khi K.O. & bộ đếm bước chân
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.footstepTimer = 0;

    this.hud = new HUD({
      onOpenMenu: () => this.openMenu(),
      onOpenSelect: () => this.openSelect(),
      onStartFight: () => this.startNewMatch(),
      onRestartFight: () => this.startNewMatch(),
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

    this.lastTime = 0;
    this.bindGlobalEvents();
    this.openMenu();
  }

  setGlove(colorKey) {
    this.selectedGlove = colorKey;
    this.playerArms.setGloveColor(colorKey);
  }

  setOpponent(presetKey) {
    this.selectedOpponent = presetKey;
    this.opponent.applyPreset(presetKey);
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
    this.resetFightEntities();
    this.opponentAI.setEnabled(false);
    this.mobileControls.setFightActive(false);
    this.hud.showScreen('menu');
  }

  openSelect() {
    this.state = 'select';
    this.audio.stopBGM();
    this.resetFightEntities();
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

  resetFightEntities() {
    this.playerArms.setGloveColor(this.selectedGlove);
    this.opponent.applyPreset(this.selectedOpponent);
    this.boxingCtrl.reset();
    this.opponent.reset();
    this.combatSystem.reset();
    this.opponentAI.reset();
  }

  startNewMatch() {
    this.audio.unlock();
    this.round = 1;
    this.maxCombo = 0;
    this.koEndTimer = 0;
    this.timeScale = 1;
    this.slowMoTimer = 0;
    this.resetFightEntities();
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
    this.hud.showRoundBanner('HIỆP ' + roundNum, 'FIGHT!', 1350);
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
    if (isVictory) this.audio.playCrowdCheer(1.6);
    this.hud.showResult(isVictory, reasonTitle, {
      score: this.boxingCtrl.score,
      maxCombo: this.maxCombo,
      round: this.round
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

    // Kích hoạt âm thanh & hiệu ứng theo sự kiện chiến đấu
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
    } else if (ev.type === 'oppKO' || ev.type === 'playerKO') {
      this.audio.playPunchHit(true, true);
      this.audio.playBell(3);
      this.audio.playCrowdCheer(1.8);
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
      combo: this.boxingCtrl.comboCount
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

    // Tiếng bước chân nhịp nhàng khi đối thủ di chuyển quanh võ đài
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

console.log('\nHoàn tất Giai đoạn 7 (AudioManager + Slow-Motion K.O.) tại:', ROOT);