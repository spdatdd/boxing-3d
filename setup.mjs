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
`,

  'index.html': `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Arcade Boxing 3D</title>
  <link rel="stylesheet" href="./style.css?v=11" />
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
  <script type="module" src="./src/main.js?v=11"></script>
</body>
</html>
`,

  'src/Opponent.js': `import * as THREE from 'three';

// 6 đấu sĩ với ngoại hình, tỷ lệ và nhịp telegraph riêng biệt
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
      dark: new THREE.MeshBasicMaterial({ color: 0x111111 })
    };

    this.parts = {};
    this.headStyles = {};
    this.hurtMarkers = {};

    this.buildBody();
    this.applyPreset(presetKey);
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

  'src/OpponentAI.js': `import * as THREE from 'three';

export const AI_STATES = {
  IDLE: 'idle',
  APPROACH: 'approach',
  ATTACK: 'attack',
  BLOCK: 'block',
  DODGE: 'dodge',
  COUNTER_ATTACK: 'counterAttack',
  TAKE_DAMAGE: 'takeDamage',
  STUN: 'stun',
  KNOCKDOWN: 'knockdown',
  GET_UP: 'getUp',
  KNOCKOUT: 'knockout'
};

// lowHpMode: 'rush' (đánh liều, hồi phục nhanh) hoặc 'turtle' (thủ chặt, chờ phản công)
export const AI_PROFILES = {
  ironJaw: {
    maxHealth: 115,
    moveSpeed: 1.45,
    blockChance: 0.36,
    dodgeChance: 0.12,
    counterChance: 0.38,
    recoveryTime: 1.05,
    lowHpMode: 'rush',
    combos: [['jab', 'cross'], ['cross', 'uppercut'], ['jab', 'hook']]
  },
  flashKid: {
    maxHealth: 105,
    moveSpeed: 2.35,
    blockChance: 0.15,
    dodgeChance: 0.38,
    counterChance: 0.48,
    recoveryTime: 0.72,
    lowHpMode: 'rush',
    combos: [['jab', 'jab', 'cross'], ['jab', 'hook'], ['hook', 'cross']]
  },
  iceCold: {
    maxHealth: 125,
    moveSpeed: 1.82,
    blockChance: 0.36,
    dodgeChance: 0.26,
    counterChance: 0.68,
    recoveryTime: 0.85,
    lowHpMode: 'turtle',
    combos: [['jab', 'cross', 'hook'], ['cross', 'hook'], ['jab', 'uppercut']]
  },
  goldenKing: {
    maxHealth: 145,
    moveSpeed: 2.05,
    blockChance: 0.32,
    dodgeChance: 0.25,
    counterChance: 0.58,
    recoveryTime: 0.68,
    lowHpMode: 'rush',
    combos: [['jab', 'cross', 'uppercut'], ['hook', 'cross', 'hook'], ['cross', 'uppercut']]
  },
  viperFang: {
    maxHealth: 110,
    moveSpeed: 2.15,
    blockChance: 0.2,
    dodgeChance: 0.34,
    counterChance: 0.56,
    recoveryTime: 0.76,
    lowHpMode: 'rush',
    combos: [['hook', 'jab', 'cross'], ['jab', 'uppercut'], ['hook', 'uppercut']]
  },
  titanRex: {
    maxHealth: 160,
    moveSpeed: 1.25,
    blockChance: 0.44,
    dodgeChance: 0.08,
    counterChance: 0.62,
    recoveryTime: 1.15,
    lowHpMode: 'turtle',
    combos: [['cross', 'uppercut'], ['hook', 'uppercut'], ['jab', 'cross', 'uppercut']]
  }
};

export class OpponentAI {
  constructor(opponent, boxingCtrl, combatSystem, onEvent) {
    this.opponent = opponent;
    this.boxingCtrl = boxingCtrl;
    this.combatSystem = combatSystem;
    this.onEvent = onEvent;

    this.enabled = true;
    this.playerAnchor = new THREE.Vector3(0, 0, 1.45);
    this.strikeZ = 0.34;
    this.lowHpAlerted = false;

    this.reset();
  }

  getProfile() {
    return AI_PROFILES[this.opponent.presetKey] || AI_PROFILES.ironJaw;
  }

  isLowHealth() {
    const maxHp = Math.max(1, this.combatSystem.oppMaxHealth);
    return this.combatSystem.oppHealth / maxHp <= 0.35;
  }

  // Trả về thông số hiệu dụng theo mức máu hiện tại
  getEffectiveStats() {
    const base = this.getProfile();
    if (!this.isLowHealth()) {
      return {
        moveSpeed: base.moveSpeed,
        blockChance: base.blockChance,
        dodgeChance: base.dodgeChance,
        counterChance: base.counterChance,
        recoveryTime: base.recoveryTime,
        attackChance: 0.56
      };
    }

    if (base.lowHpMode === 'turtle') {
      return {
        moveSpeed: base.moveSpeed * 0.85,
        blockChance: Math.min(0.75, base.blockChance + 0.28),
        dodgeChance: Math.min(0.5, base.dodgeChance + 0.1),
        counterChance: Math.min(0.88, base.counterChance + 0.22),
        recoveryTime: base.recoveryTime * 0.9,
        attackChance: 0.34
      };
    }

    // Chế độ 'rush': đánh liều hơn, nhịp hồi phục nhanh hơn
    return {
      moveSpeed: base.moveSpeed * 1.18,
      blockChance: Math.max(0.08, base.blockChance - 0.1),
      dodgeChance: Math.min(0.5, base.dodgeChance + 0.06),
      counterChance: Math.min(0.82, base.counterChance + 0.14),
      recoveryTime: base.recoveryTime * 0.68,
      attackChance: 0.78
    };
  }

  reset() {
    this.state = AI_STATES.IDLE;
    this.stateTimer = 0.7;
    this.recoveryTimer = 0.4;
    this.comboQueue = [];
    this.betweenPunchTimer = 0;
    this.pendingCounter = false;
    this.lowHpAlerted = false;

    this.moveTarget = new THREE.Vector3(0, 0, this.strikeZ);
    this.strafeDir = 1;
  }

  setEnabled(flag) {
    this.enabled = flag;
    if (!flag && this.isControllable()) {
      this.state = AI_STATES.IDLE;
      this.comboQueue = [];
      this.opponent.setIdle();
    }
  }

  isControllable() {
    return (
      this.state !== AI_STATES.TAKE_DAMAGE &&
      this.state !== AI_STATES.STUN &&
      this.state !== AI_STATES.KNOCKDOWN &&
      this.state !== AI_STATES.GET_UP &&
      this.state !== AI_STATES.KNOCKOUT
    );
  }

  isInStrikeRange() {
    const pos = this.opponent.root.position;
    return pos.z >= this.strikeZ - 0.16 && Math.abs(pos.x) <= 0.34;
  }

  onPlayerAttack(punchType) {
    if (!this.enabled || this.combatSystem.matchEnded) return;
    if (this.state !== AI_STATES.IDLE && this.state !== AI_STATES.APPROACH) return;
    if (!this.isInStrikeRange()) return;

    const eff = this.getEffectiveStats();
    const roll = Math.random();
    const dodgeBonus = punchType === 'uppercut' || punchType === 'hook' ? 0.08 : 0;

    if (roll < eff.dodgeChance + dodgeBonus) {
      this.enterDodge(Math.random() < 0.5 ? -1 : 1);
      this.pendingCounter = Math.random() < eff.counterChance;
    } else if (roll < eff.dodgeChance + dodgeBonus + eff.blockChance) {
      this.enterBlock(0.8 + Math.random() * 0.35);
    }
  }

  onCombatEvent(ev) {
    if (ev.type === 'playerHit' || ev.type === 'critHit' || ev.type === 'counterHit') {
      this.comboQueue = [];
      this.pendingCounter = false;
      this.state = AI_STATES.TAKE_DAMAGE;
      this.stateTimer = 0.28;
    } else if (ev.type === 'oppStun') {
      this.comboQueue = [];
      this.pendingCounter = false;
      this.state = AI_STATES.STUN;
      this.stateTimer = 2.2;
    } else if (ev.type === 'oppKnockdown') {
      this.comboQueue = [];
      this.pendingCounter = false;
      this.state = AI_STATES.KNOCKDOWN;
      this.stateTimer = 2.2;
    } else if (ev.type === 'oppKO') {
      this.comboQueue = [];
      this.pendingCounter = false;
      this.state = AI_STATES.KNOCKOUT;
    } else if (ev.type === 'oppBlock' && this.enabled) {
      if (Math.random() < this.getEffectiveStats().counterChance) {
        this.pendingCounter = true;
      }
    }
  }

  enterIdle(duration = 0.65) {
    this.state = AI_STATES.IDLE;
    this.stateTimer = duration;
    this.opponent.setIdle();
  }

  enterApproach(toStrikePocket = true) {
    this.state = AI_STATES.APPROACH;
    if (toStrikePocket) {
      this.moveTarget.set((Math.random() - 0.5) * 0.24, 0, this.strikeZ);
    } else {
      this.strafeDir *= Math.random() < 0.7 ? -1 : 1;
      const tx = THREE.MathUtils.clamp(this.strafeDir * (0.45 + Math.random() * 0.55), -1.05, 1.05);
      const tz = -0.35 - Math.random() * 0.4;
      this.moveTarget.set(tx, 0, tz);
    }
    this.stateTimer = 1.6;
    this.opponent.setMoving(true);
  }

  enterBlock(duration = 0.85) {
    this.state = AI_STATES.BLOCK;
    this.stateTimer = duration;
    this.opponent.setBlock(true, duration);
  }

  enterDodge(dir) {
    this.state = AI_STATES.DODGE;
    this.stateTimer = 0.45;
    this.opponent.triggerDodge(dir);
  }

  enterAttackCombo() {
    const combos = this.getProfile().combos;
    const picked = combos[Math.floor(Math.random() * combos.length)];
    this.comboQueue = [...picked];
    this.state = AI_STATES.ATTACK;
    this.betweenPunchTimer = 0;
    this.launchNextComboPunch();
  }

  enterCounterAttack() {
    this.pendingCounter = false;
    const pool = ['cross', 'hook', 'uppercut'];
    const move = pool[Math.floor(Math.random() * pool.length)];
    this.comboQueue = [move];
    this.state = AI_STATES.COUNTER_ATTACK;
    this.betweenPunchTimer = 0;
    this.onEvent?.({ type: 'aiCounter', label: 'PHẢN CÔNG!' });
    this.launchNextComboPunch();
  }

  launchNextComboPunch() {
    if (this.comboQueue.length === 0) return false;
    const nextMove = this.comboQueue.shift();
    return this.opponent.triggerAttack(nextMove);
  }

  updateFacingAndBounds(dt) {
    const pos = this.opponent.root.position;
    pos.x = THREE.MathUtils.clamp(pos.x, -1.6, 1.6);
    pos.z = THREE.MathUtils.clamp(pos.z, -1.4, this.strikeZ + 0.04);

    const dx = this.playerAnchor.x - pos.x;
    const dz = this.playerAnchor.z - pos.z;
    const desiredRotY = Math.atan2(dx, dz);
    this.opponent.root.rotation.y = THREE.MathUtils.lerp(
      this.opponent.root.rotation.y,
      desiredRotY,
      Math.min(1, dt * 10)
    );
  }

  update(dt) {
    this.updateFacingAndBounds(dt);

    if (this.state === AI_STATES.KNOCKOUT || this.combatSystem.matchEnded) {
      return;
    }

    // Thông báo một lần khi máu xuống thấp (<= 35%)
    if (!this.lowHpAlerted && this.isLowHealth()) {
      this.lowHpAlerted = true;
      const mode = this.getProfile().lowHpMode;
      this.onEvent?.({
        type: 'aiLowHp',
        label: mode === 'turtle' ? 'THỦ CHẶT CHỜ Đòn!' : 'ĐÁNH LIỀU!'
      });
    }

    if (this.state === AI_STATES.KNOCKDOWN) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = AI_STATES.GET_UP;
        this.stateTimer = 0.95;
        this.opponent.triggerGetUp();
        this.combatSystem.restoreOpponentAfterGetUp(0.35);
        this.onEvent?.({ type: 'aiGetUp', label: 'ĐỐI THỦ ĐỨNG DẬY!' });
      }
      return;
    }

    if (this.state === AI_STATES.GET_UP) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && this.opponent.state === 'idle') {
        this.recoveryTimer = 0.6;
        this.enterIdle(0.5);
      }
      return;
    }

    if (this.state === AI_STATES.TAKE_DAMAGE) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && this.opponent.state === 'idle') {
        const eff = this.getEffectiveStats();
        if (this.boxingCtrl.comboCount >= 3 && Math.random() < eff.blockChance + 0.25) {
          this.enterBlock(0.8);
        } else {
          this.enterIdle(0.28);
        }
      }
      return;
    }

    if (this.state === AI_STATES.STUN) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && this.opponent.state === 'idle') {
        this.recoveryTimer = 0.5;
        this.enterIdle(0.4);
      }
      return;
    }

    if (!this.enabled) return;

    if (this.recoveryTimer > 0) {
      this.recoveryTimer = Math.max(0, this.recoveryTimer - dt);
    }

    const eff = this.getEffectiveStats();

    if (this.state === AI_STATES.BLOCK || this.state === AI_STATES.DODGE) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && this.opponent.state === 'idle') {
        if (this.pendingCounter && this.isInStrikeRange()) {
          this.enterCounterAttack();
        } else {
          this.enterIdle(0.32);
        }
      }
      return;
    }

    if (this.state === AI_STATES.ATTACK || this.state === AI_STATES.COUNTER_ATTACK) {
      if (this.opponent.state === 'attack') return;

      if (this.comboQueue.length > 0 && this.isInStrikeRange()) {
        this.betweenPunchTimer += dt;
        if (this.betweenPunchTimer >= 0.1) {
          this.betweenPunchTimer = 0;
          this.launchNextComboPunch();
        }
      } else {
        this.recoveryTimer = eff.recoveryTime;
        if (Math.random() < 0.42) {
          this.enterApproach(false);
        } else {
          this.enterIdle(0.42);
        }
      }
      return;
    }

    if (this.state === AI_STATES.APPROACH) {
      this.stateTimer -= dt;
      const pos = this.opponent.root.position;
      const toTarget = this.moveTarget.clone().sub(pos);
      toTarget.y = 0;
      const dist = toTarget.length();

      if (dist <= 0.08 || this.stateTimer <= 0) {
        if (this.isInStrikeRange() && this.recoveryTimer <= 0) {
          this.enterAttackCombo();
        } else {
          this.enterIdle(0.42);
        }
      } else {
        toTarget.normalize();
        const step = Math.min(dist, eff.moveSpeed * dt);
        pos.addScaledVector(toTarget, step);
        this.opponent.setMoving(true);
      }
      return;
    }

    if (this.state === AI_STATES.IDLE) {
      this.stateTimer -= dt;

      if (this.recoveryTimer <= 0 && this.isInStrikeRange() && this.boxingCtrl.stamina < 22) {
        this.enterCounterAttack();
        return;
      }

      if (this.stateTimer > 0) return;

      if (!this.isInStrikeRange()) {
        this.enterApproach(true);
        return;
      }

      if (this.recoveryTimer > 0) {
        this.stateTimer = 0.2;
        return;
      }

      const roll = Math.random();
      if (roll < eff.attackChance) {
        this.enterAttackCombo();
      } else if (roll < eff.attackChance + 0.12) {
        this.enterApproach(false);
      } else if (roll < eff.attackChance + 0.12 + eff.blockChance * 0.55) {
        this.enterBlock(0.85);
      } else {
        this.enterDodge(Math.random() < 0.5 ? -1 : 1);
      }
    }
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
    } else if (ev.type === 'critHit' || ev.type === 'counterHit') {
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

console.log('\nHoàn tất cập nhật Telegraph, hành vi theo mức máu & 6 võ sĩ tại:', ROOT);