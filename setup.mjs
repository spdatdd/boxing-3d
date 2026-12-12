import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.basename(process.cwd()) === 'boxing-3d'
  ? process.cwd()
  : path.resolve(process.cwd(), 'boxing-3d');

const files = {
  'note.md': `# First-Person Arcade Boxing 3D
- Stack: HTML5, CSS3, JS ES Modules, Three.js (Toon + Outline)
- [x] Giai đoạn 1: Camera FPS + PlayerArms + AnimationController (Jab, Cross, Hook, Uppercut, Block, Dodge, Hit, KO)
- [x] Giai đoạn 2: Arena.js (Võ đài 3D + dây đài + đèn sân khấu + khán giả InstancedMesh)
- [x] Giai đoạn 3: Opponent.js (Võ sĩ 3D Cel-Shaded, 4 ngoại hình, animation chiến đấu & hurtbox)
- [x] Giai đoạn 4: BoxingController.js + CombatSystem.js (Hit detection 3D thật, Health/Stamina, Combo, Crit, Guard Break, Hit Sparks)
- [x] Giai đoạn 5: OpponentAI.js (11 trạng thái AI, di chuyển võ đài, combo, phòng thủ/né, phản công, Knockdown/Get Up/KO)
- [ ] Giai đoạn 6: HUD.js + MobileControls.js
- [ ] Giai đoạn 7: AudioManager.js + VFX + Tối ưu Mobile
`,

  'index.html': `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Arcade Boxing 3D - Giai đoạn 5 (Full)</title>
  <link rel="stylesheet" href="./style.css?v=5" />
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

  <!-- Hiển thị lỗi runtime/WebGL trực tiếp thay vì màn hình đen -->
  <div id="error-overlay" class="hidden"></div>

  <div id="screen-flash"></div>
  <div id="floating-layer"></div>

  <div id="combat-bars">
    <div class="fighter-hud">
      <div class="bar-label"><span>BẠN</span><span id="p-hp-val">100</span></div>
      <div class="bar-track"><div id="p-hp-fill" class="bar-fill hp-player"></div></div>
      <div class="bar-track thin"><div id="p-st-fill" class="bar-fill st-player"></div></div>
    </div>

    <div id="combo-badge" class="hidden">
      <span id="combo-count">0</span>
      <small>COMBO</small>
    </div>

    <div class="fighter-hud right">
      <div class="bar-label"><span id="o-hp-val">120</span><span id="o-name">IRON JAW</span></div>
      <div class="bar-track"><div id="o-hp-fill" class="bar-fill hp-opp"></div></div>
      <div class="bar-track thin"><div id="o-stun-fill" class="bar-fill stun-opp"></div></div>
    </div>
  </div>

  <div id="debug-bar">
    <span id="ai-state-pill">AI: IDLE</span>
    <button id="btn-toggle-ai">AI: BẬT</button>
    <button data-opp-preset="ironJaw">Iron Jaw</button>
    <button data-opp-preset="flashKid">Flash Kid</button>
    <button data-opp-preset="iceCold">Ice Cold</button>
    <button data-opp-preset="goldenKing">Golden King</button>
    <button data-color="red">Đỏ</button>
    <button data-color="blue">Xanh</button>
    <button data-color="black">Đen</button>
    <button data-color="yellow">Vàng</button>
    <button data-action="reset">Đấu Lại (R)</button>
  </div>

  <div id="touch-test-ui">
    <div class="pad left-pad">
      <button data-action="dodgeLeft">◄ NÉ</button>
      <button data-action="block">ĐỠ</button>
      <button data-action="dodgeRight">NÉ ►</button>
    </div>
    <div class="pad right-pad">
      <button data-action="jab">JAB</button>
      <button data-action="cross">CROSS</button>
      <button data-action="hook">HOOK</button>
      <button data-action="uppercut">UPPER</button>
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
  <script type="module" src="./src/main.js?v=5"></script>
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
  font-family: system-ui, sans-serif;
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
  background: rgba(180, 20, 35, 0.95);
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
  z-index: 5;
  transition: opacity 0.16s ease-out;
}

#floating-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 12;
}

.float-text {
  position: absolute;
  left: 50%;
  top: 42%;
  transform: translate(-50%, -50%);
  font-weight: 900;
  font-size: 28px;
  color: #ffd166;
  text-shadow: 3px 3px 0 #111, -2px -2px 0 #111;
  animation: popUp 0.72s cubic-bezier(0.2, 0.85, 0.3, 1) forwards;
  white-space: nowrap;
}

.float-text.crit { color: #ff4d6d; font-size: 36px; }
.float-text.block { color: #8ecae6; font-size: 22px; }
.float-text.dodge { color: #06d6a0; font-size: 30px; }
.float-text.ko { color: #ffbe0b; font-size: 50px; }

@keyframes popUp {
  0% { opacity: 0; transform: translate(-50%, -30%) scale(0.6); }
  20% { opacity: 1; transform: translate(-50%, -60%) scale(1.15); }
  100% { opacity: 0; transform: translate(-50%, -145%) scale(0.95); }
}

#combat-bars {
  position: fixed;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  width: min(96vw, 760px);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  z-index: 10;
  pointer-events: none;
}

.fighter-hud {
  flex: 1;
  max-width: 300px;
}

.bar-label {
  display: flex;
  justify-content: space-between;
  color: #fff;
  font-weight: 900;
  font-size: 13px;
  text-shadow: 2px 2px 0 #111;
  margin-bottom: 3px;
}

.bar-track {
  height: 18px;
  background: #1a1f36;
  border: 3px solid #111;
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 4px;
}

.bar-track.thin { height: 10px; }

.bar-fill {
  height: 100%;
  width: 100%;
  transition: width 0.1s linear;
}

.hp-player { background: linear-gradient(90deg, #06d6a0, #4cc9f0); }
.st-player { background: linear-gradient(90deg, #ffb703, #ffd166); }
.hp-opp { background: linear-gradient(90deg, #ef233c, #ff6b6b); margin-left: auto; }
.stun-opp { background: linear-gradient(90deg, #9b5de5, #f15bb5); width: 0%; margin-left: auto; }

#combo-badge {
  min-width: 78px;
  padding: 6px 10px;
  background: #ffbe0b;
  border: 3px solid #111;
  border-radius: 10px;
  text-align: center;
  color: #111;
  font-weight: 900;
  line-height: 1;
  box-shadow: 3px 3px 0 #111;
}

#combo-count {
  display: block;
  font-size: 26px;
}

#combo-badge small {
  font-size: 10px;
  letter-spacing: 1px;
}

#debug-bar {
  position: fixed;
  top: 66px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  z-index: 10;
  width: min(96vw, 760px);
}

#ai-state-pill {
  padding: 5px 10px;
  border: 2px solid #111;
  border-radius: 6px;
  background: #1d3557;
  color: #ffd166;
  font-weight: 900;
  font-size: 11px;
  letter-spacing: 0.4px;
}

#debug-bar button {
  padding: 5px 8px;
  border: 2px solid #111;
  border-radius: 6px;
  background: rgba(245, 245, 245, 0.92);
  font-weight: 800;
  font-size: 11px;
  cursor: pointer;
}

#debug-bar button:active {
  background: #ffd166;
}

#touch-test-ui {
  position: fixed;
  inset: 0;
  pointer-events: none;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 14px;
  z-index: 10;
}

.pad {
  pointer-events: auto;
  display: grid;
  gap: 8px;
}

.left-pad { grid-template-columns: repeat(3, 62px); }
.right-pad { grid-template-columns: repeat(2, 74px); }

.pad button {
  height: 54px;
  border: 3px solid #111;
  border-radius: 12px;
  background: rgba(255, 209, 102, 0.88);
  color: #111;
  font-weight: 900;
  font-size: 13px;
  touch-action: none;
}

.pad button:active {
  transform: scale(0.92);
  background: #ff595e;
  color: #fff;
}
`,

  'src/main.js': `import { Game } from './Game.js';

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
`,

  'src/SceneManager.js': `import * as THREE from 'three';

export class SceneManager {
  constructor(canvas) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1428);
    this.scene.fog = new THREE.Fog(0x0f1428, 16, 36);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Texture 3 dải màu tạo Cel-Shading rõ nét
    this.toonGradient = this.createToonGradient();
    this.setupLights();
  }

  createToonGradient() {
    const data = new Uint8Array([
      85, 85, 85, 255,
      175, 175, 175, 255,
      255, 255, 255, 255
    ]);
    const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  setupLights() {
    const ambient = new THREE.AmbientLight(0xdbe8ff, 0.85);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff5e0, 1.55);
    keyLight.position.set(3.5, 9, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 5.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5ec8ff, 0.7);
    rimLight.position.set(-5, 5, -6);
    this.scene.add(rimLight);
  }

  createToonMaterial(hexColor) {
    return new THREE.MeshToonMaterial({
      color: hexColor,
      gradientMap: this.toonGradient
    });
  }

  createOutlinedMesh(geometry, hexColor, outlineScale = 1.07) {
    const group = new THREE.Group();
    const mainMesh = new THREE.Mesh(geometry, this.createToonMaterial(hexColor));
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;

    const outlineMat = new THREE.MeshBasicMaterial({
      color: 0x111111,
      side: THREE.BackSide
    });
    const outlineMesh = new THREE.Mesh(geometry, outlineMat);
    outlineMesh.scale.setScalar(outlineScale);

    group.add(mainMesh, outlineMesh);
    group.userData.mainMesh = mainMesh;
    return group;
  }

  resize(width, height) {
    this.renderer.setSize(width, height);
  }

  render(camera) {
    this.renderer.render(this.scene, camera);
  }
}
`,

  'src/CameraController.js': `import * as THREE from 'three';

export class CameraController {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 100);
    this.camera.rotation.order = 'YXZ';
    this.baseY = 1.65;
    this.baseZ = 1.45;
    this.camera.position.set(0, this.baseY, this.baseZ);

    this.dodgeDir = 0;
    this.dodgeTimer = 0;
    this.dodgeDuration = 0.36;

    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;

    this.targetYaw = 0;
    this.isKnockedOut = false;
    this.koProgress = 0;

    this.resize(window.innerWidth, window.innerHeight);
  }

  resize(width, height) {
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? Math.min(82, 60 / Math.pow(aspect, 0.42)) : 60;
    this.camera.updateProjectionMatrix();
  }

  setLookTarget(targetX, targetZ) {
    if (this.isKnockedOut) return;
    const dx = targetX;
    const dz = this.baseZ - targetZ;
    if (dz <= 0.1) return;
    const yaw = -Math.atan2(dx, dz);
    this.targetYaw = THREE.MathUtils.clamp(yaw, -0.55, 0.55);
  }

  triggerDodge(dir) {
    if (this.isKnockedOut) return;
    this.dodgeDir = dir;
    this.dodgeTimer = this.dodgeDuration;
  }

  triggerShake(intensity = 0.04, duration = 0.14) {
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
    this.shakeTime = duration;
  }

  triggerKnockout() {
    this.isKnockedOut = true;
    this.koProgress = 0;
    this.triggerShake(0.08, 0.25);
  }

  reset() {
    this.isKnockedOut = false;
    this.koProgress = 0;
    this.dodgeDir = 0;
    this.dodgeTimer = 0;
    this.targetYaw = 0;
    this.camera.position.set(0, this.baseY, this.baseZ);
    this.camera.rotation.set(0, 0, 0);
  }

  update(dt) {
    let targetX = 0;
    let targetY = this.baseY;
    let targetRotZ = 0;
    let targetRotX = 0;

    if (this.isKnockedOut) {
      this.koProgress = Math.min(1, this.koProgress + dt * 1.15);
      const t = 1 - Math.pow(1 - this.koProgress, 3);
      targetY = THREE.MathUtils.lerp(this.baseY, 0.45, t);
      targetRotZ = THREE.MathUtils.lerp(0, 0.62, t);
      targetRotX = Math.sin(this.koProgress * Math.PI * 1.5) * 0.22;
    } else if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      const p = 1 - this.dodgeTimer / this.dodgeDuration;
      const curve = Math.sin(p * Math.PI);
      targetX = this.dodgeDir * 0.42 * curve;
      targetY = this.baseY - 0.1 * curve;
      targetRotZ = -this.dodgeDir * 0.16 * curve;
    }

    const smooth = Math.min(1, dt * 16);
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetX, smooth);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetY, smooth);
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, this.baseZ, smooth);
    this.camera.rotation.y = THREE.MathUtils.lerp(this.camera.rotation.y, this.targetYaw, Math.min(1, dt * 8));
    this.camera.rotation.z = THREE.MathUtils.lerp(this.camera.rotation.z, targetRotZ, smooth);
    this.camera.rotation.x = THREE.MathUtils.lerp(this.camera.rotation.x, targetRotX, smooth);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime / this.shakeDuration;
      const power = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * 2 * power;
      this.camera.position.y += (Math.random() - 0.5) * 2 * power;
    }
  }
}
`,

  'src/AnimationController.js': `export const Easing = {
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
};

export function lerpPose(a, b, t) {
  const result = {};
  for (const key in a) {
    result[key] = a[key] + (b[key] - a[key]) * t;
  }
  return result;
}

export class AnimationController {
  constructor() {
    this.activeTrack = { left: null, right: null };
  }

  play(side, config) {
    this.activeTrack[side] = {
      ...config,
      elapsed: 0,
      progress: 0,
      peakFired: false,
      hasHit: false
    };
  }

  isBusy(side) {
    return this.activeTrack[side] !== null;
  }

  getTrack(side) {
    return this.activeTrack[side];
  }

  isStrikeWindow(side) {
    const t = this.activeTrack[side];
    return Boolean(t && !t.hasHit && t.progress >= 0.28 && t.progress <= 0.56);
  }

  markHit(side) {
    if (this.activeTrack[side]) {
      this.activeTrack[side].hasHit = true;
    }
  }

  clearAll() {
    this.activeTrack.left = null;
    this.activeTrack.right = null;
  }

  updateSide(side, dt, guardPose) {
    const track = this.activeTrack[side];
    if (!track) return null;

    track.elapsed += dt;
    const p = Math.min(1, track.elapsed / track.duration);
    track.progress = p;

    let pose;
    if (p < 0.22) {
      const t = Easing.inOutCubic(p / 0.22);
      pose = lerpPose(guardPose, track.windup, t);
    } else if (p < 0.48) {
      const t = Easing.outCubic((p - 0.22) / 0.26);
      pose = lerpPose(track.windup, track.strike, t);
      if (!track.peakFired && p >= 0.4) {
        track.peakFired = true;
        track.onPeak?.();
      }
    } else {
      const t = Easing.inOutCubic((p - 0.48) / 0.52);
      pose = lerpPose(track.strike, guardPose, t);
    }

    if (p >= 1) {
      this.activeTrack[side] = null;
    }
    return pose;
  }
}
`,

  'src/PlayerArms.js': `import * as THREE from 'three';
import { AnimationController, lerpPose } from './AnimationController.js';

export const GLOVE_COLORS = {
  red: 0xe63946,
  blue: 0x1d70ff,
  black: 0x262930,
  yellow: 0xffc300
};

export class PlayerArms {
  constructor(sceneManager, camera) {
    this.sceneManager = sceneManager;
    this.root = new THREE.Group();
    camera.add(this.root);

    this.anim = new AnimationController();
    this.time = 0;
    this.isBlocking = false;
    this.isKnockedOut = false;
    this.dodgeTilt = 0;
    this.hitTimer = 0;

    this.arms = {
      left: this.buildArm(-1, GLOVE_COLORS.red),
      right: this.buildArm(1, GLOVE_COLORS.red)
    };

    this.poses = this.createPosePresets();
    this.currentPose = {
      left: { ...this.poses.left.idle },
      right: { ...this.poses.right.idle }
    };
  }

  buildArm(side, gloveColor) {
    const skinColor = 0xf1b892;
    const cuffColor = 0xf8f9fa;

    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.44, -0.58, -0.06);
    this.root.add(shoulder);

    const upperGeo = new THREE.CylinderGeometry(0.068, 0.058, 0.36, 8);
    upperGeo.rotateX(Math.PI / 2);
    const upperArm = this.sceneManager.createOutlinedMesh(upperGeo, skinColor, 1.08);
    upperArm.position.z = -0.18;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, 0, -0.36);
    shoulder.add(elbow);

    const foreGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.34, 8);
    foreGeo.rotateX(Math.PI / 2);
    const forearm = this.sceneManager.createOutlinedMesh(foreGeo, skinColor, 1.08);
    forearm.position.z = -0.17;
    elbow.add(forearm);

    const wrist = new THREE.Group();
    wrist.position.set(0, 0, -0.34);
    elbow.add(wrist);

    const cuffGeo = new THREE.CylinderGeometry(0.066, 0.06, 0.1, 8);
    cuffGeo.rotateX(Math.PI / 2);
    const cuff = this.sceneManager.createOutlinedMesh(cuffGeo, cuffColor, 1.07);
    cuff.position.z = -0.04;
    wrist.add(cuff);

    const gloveGeo = new THREE.SphereGeometry(0.145, 10, 8);
    gloveGeo.scale(0.95, 0.92, 1.16);
    const glove = this.sceneManager.createOutlinedMesh(gloveGeo, gloveColor, 1.07);
    glove.position.z = -0.17;
    wrist.add(glove);

    const thumbGeo = new THREE.SphereGeometry(0.065, 8, 6);
    thumbGeo.scale(0.85, 0.9, 1.25);
    const thumb = this.sceneManager.createOutlinedMesh(thumbGeo, gloveColor, 1.09);
    thumb.position.set(-side * 0.1, 0.02, -0.14);
    wrist.add(thumb);

    return {
      side,
      shoulder,
      elbow,
      wrist,
      gloveMeshes: [glove.userData.mainMesh, thumb.userData.mainMesh],
      basePos: shoulder.position.clone()
    };
  }

  createPosePresets() {
    const makeSide = (s) => ({
      idle: {
        spx: 0, spy: 0, spz: s === -1 ? -0.06 : 0.02,
        srx: -0.14, sry: s * 0.25, srz: 0,
        erx: 1.02, ery: s * 0.34, wrz: 0
      },
      block: {
        spx: -s * 0.11, spy: 0.15, spz: -0.06,
        srx: 0.08, sry: s * 0.38, srz: 0,
        erx: 1.32, ery: s * 0.48, wrz: s * 0.25
      },
      hit: {
        spx: s * 0.08, spy: -0.06, spz: 0.12,
        srx: -0.35, sry: s * 0.05, srz: s * 0.2,
        erx: 0.78, ery: s * 0.1, wrz: 0
      },
      ko: {
        spx: s * 0.12, spy: -0.36, spz: 0.1,
        srx: -0.75, sry: 0, srz: s * 0.25,
        erx: 0.2, ery: 0, wrz: 0
      },
      jabWindup: {
        spx: 0, spy: -0.02, spz: 0.08,
        srx: -0.18, sry: s * 0.24, srz: 0,
        erx: 1.15, ery: s * 0.36, wrz: 0
      },
      jabStrike: {
        spx: -s * 0.06, spy: 0.12, spz: -0.44,
        srx: 0.26, sry: s * 0.36, srz: 0,
        erx: 0.12, ery: 0, wrz: -s * 0.9
      },
      crossWindup: {
        spx: s * 0.08, spy: -0.03, spz: 0.14,
        srx: -0.22, sry: s * 0.12, srz: 0,
        erx: 1.18, ery: s * 0.3, wrz: 0
      },
      crossStrike: {
        spx: -s * 0.1, spy: 0.13, spz: -0.54,
        srx: 0.28, sry: s * 0.46, srz: 0,
        erx: 0.08, ery: 0, wrz: -s * 1.15
      },
      hookWindup: {
        spx: s * 0.16, spy: 0.06, spz: 0.06,
        srx: 0.08, sry: -s * 0.42, srz: s * 0.3,
        erx: 0.45, ery: s * 1.05, wrz: -s * 0.6
      },
      hookStrike: {
        spx: -s * 0.04, spy: 0.16, spz: -0.44,
        srx: 0.22, sry: s * 0.85, srz: -s * 0.15,
        erx: 0.18, ery: s * 0.96, wrz: -s * 1.2
      },
      upperWindup: {
        spx: s * 0.04, spy: -0.26, spz: 0.06,
        srx: -0.68, sry: s * 0.16, srz: 0,
        erx: 1.12, ery: s * 0.22, wrz: s * 0.4
      },
      upperStrike: {
        spx: -s * 0.08, spy: 0.2, spz: -0.46,
        srx: 0.52, sry: s * 0.44, srz: 0,
        erx: 0.72, ery: s * 0.12, wrz: s * 0.75
      }
    });

    return { left: makeSide(-1), right: makeSide(1) };
  }

  setGloveColor(colorKey) {
    const hex = GLOVE_COLORS[colorKey];
    if (!hex) return;
    for (const side of ['left', 'right']) {
      this.arms[side].gloveMeshes.forEach((m) => m.material.color.setHex(hex));
    }
  }

  punch(type, onPeak) {
    if (this.isKnockedOut) return false;
    this.isBlocking = false;

    const map = {
      jab: { side: 'left', dur: 0.25, w: 'jabWindup', s: 'jabStrike' },
      cross: { side: 'right', dur: 0.33, w: 'crossWindup', s: 'crossStrike' },
      hook: { side: 'left', dur: 0.39, w: 'hookWindup', s: 'hookStrike' },
      uppercut: { side: 'right', dur: 0.45, w: 'upperWindup', s: 'upperStrike' }
    };

    const cfg = map[type];
    if (!cfg || this.anim.isBusy(cfg.side)) return false;

    this.anim.play(cfg.side, {
      type,
      duration: cfg.dur,
      windup: this.poses[cfg.side][cfg.w],
      strike: this.poses[cfg.side][cfg.s],
      onPeak: () => onPeak?.(type, this.getGloveWorldPosition(cfg.side))
    });
    return true;
  }

  getActiveStrikes() {
    const strikes = [];
    for (const side of ['left', 'right']) {
      if (this.anim.isStrikeWindow(side)) {
        const track = this.anim.getTrack(side);
        strikes.push({
          side,
          type: track.type,
          glovePos: this.getGloveWorldPosition(side),
          gloveRadius: 0.19,
          markHit: () => this.anim.markHit(side)
        });
      }
    }
    return strikes;
  }

  setBlock(active) {
    if (this.isKnockedOut) return;
    this.isBlocking = active;
  }

  triggerDodge(dir) {
    if (this.isKnockedOut) return;
    this.dodgeTilt = dir;
  }

  triggerHit() {
    if (this.isKnockedOut) return;
    this.hitTimer = 0.22;
  }

  triggerKnockout() {
    this.isKnockedOut = true;
    this.isBlocking = false;
    this.anim.clearAll();
  }

  reset() {
    this.isKnockedOut = false;
    this.isBlocking = false;
    this.hitTimer = 0;
    this.anim.clearAll();
  }

  getGloveWorldPosition(side) {
    const pos = new THREE.Vector3();
    this.arms[side].gloveMeshes[0].getWorldPosition(pos);
    return pos;
  }

  applyPose(side, p, bobY, dodgeOffset) {
    const arm = this.arms[side];
    arm.shoulder.position.set(
      arm.basePos.x + p.spx + dodgeOffset,
      arm.basePos.y + p.spy + bobY,
      arm.basePos.z + p.spz
    );
    arm.shoulder.rotation.set(p.srx, p.sry, p.srz);
    arm.elbow.rotation.set(p.erx, p.ery, 0);
    arm.wrist.rotation.set(0, 0, p.wrz);
  }

  update(dt) {
    this.time += dt;
    this.dodgeTilt = THREE.MathUtils.lerp(this.dodgeTilt, 0, Math.min(1, dt * 8));
    if (this.hitTimer > 0) this.hitTimer = Math.max(0, this.hitTimer - dt);

    for (const side of ['left', 'right']) {
      const preset = this.poses[side];
      const baseTarget = this.isKnockedOut
        ? preset.ko
        : this.hitTimer > 0
          ? preset.hit
          : this.isBlocking
            ? preset.block
            : preset.idle;

      const punchPose = this.anim.updateSide(side, dt, preset.idle);
      const target = punchPose || baseTarget;

      const blend = punchPose ? 1 : Math.min(1, dt * 14);
      this.currentPose[side] = lerpPose(this.currentPose[side], target, blend);

      const phase = side === 'left' ? 0 : Math.PI * 0.65;
      const idleBob = (!punchPose && !this.isKnockedOut) ? Math.sin(this.time * 4.2 + phase) * 0.015 : 0;
      const dodgeOffset = -this.dodgeTilt * 0.07;

      this.applyPose(side, this.currentPose[side], idleBob, dodgeOffset);
    }
  }
}
`,

  'src/Arena.js': `import * as THREE from 'three';

export class Arena {
  constructor(sceneManager) {
    this.sm = sceneManager;
    this.scene = sceneManager.scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.ringSize = 6.4;
    this.halfRing = this.ringSize / 2;
    this.time = 0;

    this.crowdData = [];
    this.dummy = new THREE.Object3D();

    this.buildPlatformAndMat();
    this.buildCornersAndRopes();
    this.buildStadiumAndStands();
    this.buildOverheadLights();
    this.buildAudience();
  }

  createRingMatTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1f5fa8';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 28;
    ctx.strokeRect(22, 22, 468, 468);

    ctx.strokeStyle = '#f8f9fa';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 428, 428);

    ctx.beginPath();
    ctx.arc(256, 256, 108, 0, Math.PI * 2);
    ctx.fillStyle = '#174882';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffd166';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 256, 86, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#ffd166';
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARCADE', 256, 240);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText('BOXING', 256, 274);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('★ KNOCKOUT CLUB ★', 256, 92);
    ctx.fillText('★ KNOCKOUT CLUB ★', 256, 420);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  buildPlatformAndMat() {
    const baseHeight = 0.85;
    const baseGeo = new THREE.BoxGeometry(this.ringSize + 0.3, baseHeight, this.ringSize + 0.3);
    const baseMesh = this.sm.createOutlinedMesh(baseGeo, 0x16213e, 1.015);
    baseMesh.position.y = -baseHeight / 2;
    this.root.add(baseMesh);

    const trimGeo = new THREE.BoxGeometry(this.ringSize + 0.34, 0.14, this.ringSize + 0.34);
    const trimMesh = new THREE.Mesh(trimGeo, this.sm.createToonMaterial(0xe63946));
    trimMesh.position.y = -0.12;
    this.root.add(trimMesh);

    const matGeo = new THREE.PlaneGeometry(this.ringSize, this.ringSize);
    matGeo.rotateX(-Math.PI / 2);
    const matMaterial = new THREE.MeshToonMaterial({
      map: this.createRingMatTexture(),
      gradientMap: this.sm.toonGradient
    });
    const matMesh = new THREE.Mesh(matGeo, matMaterial);
    matMesh.position.y = 0.003;
    matMesh.receiveShadow = true;
    this.root.add(matMesh);
  }

  buildCornersAndRopes() {
    const cornerOffset = this.halfRing - 0.08;
    const corners = [
      { x: -cornerOffset, z: -cornerOffset, color: 0xe63946 },
      { x: cornerOffset, z: cornerOffset, color: 0x1d70ff },
      { x: cornerOffset, z: -cornerOffset, color: 0xf8f9fa },
      { x: -cornerOffset, z: cornerOffset, color: 0xf8f9fa }
    ];

    const postGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.62, 8);
    const padGeo = new THREE.BoxGeometry(0.24, 1.24, 0.24);

    corners.forEach((c) => {
      const post = this.sm.createOutlinedMesh(postGeo, 0xadb5bd, 1.08);
      post.position.set(c.x, 0.81, c.z);
      this.root.add(post);

      const pad = this.sm.createOutlinedMesh(padGeo, c.color, 1.07);
      pad.position.set(c.x * 0.96, 0.78, c.z * 0.96);
      pad.lookAt(0, 0.78, 0);
      this.root.add(pad);
    });

    const ropeHeights = [0.38, 0.72, 1.06, 1.4];
    const ropeColors = [0xe63946, 0xf8f9fa, 0x1d70ff, 0xf8f9fa];
    const ropeSpan = cornerOffset * 2;
    const ropeGeo = new THREE.CylinderGeometry(0.024, 0.024, ropeSpan, 6);

    ropeHeights.forEach((y, idx) => {
      const color = ropeColors[idx];

      [-cornerOffset, cornerOffset].forEach((zPos) => {
        const g = ropeGeo.clone();
        g.rotateZ(Math.PI / 2);
        const rope = this.sm.createOutlinedMesh(g, color, 1.15);
        rope.position.set(0, y, zPos);
        this.root.add(rope);
      });

      [-cornerOffset, cornerOffset].forEach((xPos) => {
        const g = ropeGeo.clone();
        g.rotateX(Math.PI / 2);
        const rope = this.sm.createOutlinedMesh(g, color, 1.15);
        rope.position.set(xPos, y, 0);
        this.root.add(rope);
      });
    });

    const strapGeo = new THREE.BoxGeometry(0.05, 1.1, 0.05);
    [
      [0, 0.88, -cornerOffset],
      [0, 0.88, cornerOffset],
      [-cornerOffset, 0.88, 0],
      [cornerOffset, 0.88, 0]
    ].forEach(([x, y, z]) => {
      const strap = new THREE.Mesh(strapGeo, this.sm.createToonMaterial(0x111111));
      strap.position.set(x, y, z);
      this.root.add(strap);
    });
  }

  buildStadiumAndStands() {
    const arenaFloorGeo = new THREE.PlaneGeometry(42, 42);
    arenaFloorGeo.rotateX(-Math.PI / 2);
    const arenaFloor = new THREE.Mesh(arenaFloorGeo, this.sm.createToonMaterial(0x12172b));
    arenaFloor.position.y = -0.85;
    this.root.add(arenaFloor);

    const tierCount = 4;
    for (let t = 0; t < tierCount; t++) {
      const dist = 5.6 + t * 1.45;
      const height = 0.7 + t * 0.65;
      const length = (dist + 1.2) * 2;
      const stepColor = t % 2 === 0 ? 0x222c4c : 0x1b233d;

      const longBox = new THREE.BoxGeometry(length, height, 1.4);
      const sideBox = new THREE.BoxGeometry(1.4, height, length - 2.8);

      [-dist, dist].forEach((z) => {
        const m = new THREE.Mesh(longBox, this.sm.createToonMaterial(stepColor));
        m.position.set(0, -0.85 + height / 2, z);
        this.root.add(m);
      });

      [-dist, dist].forEach((x) => {
        const m = new THREE.Mesh(sideBox, this.sm.createToonMaterial(stepColor));
        m.position.set(x, -0.85 + height / 2, 0);
        this.root.add(m);
      });
    }

    const bannerMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c });
    const bannerGeo = new THREE.BoxGeometry(18, 0.55, 0.2);
    [
      [0, 3.2, -11.2, 0],
      [0, 3.2, 11.2, 0],
      [-11.2, 3.2, 0, Math.PI / 2],
      [11.2, 3.2, 0, Math.PI / 2]
    ].forEach(([x, y, z, ry]) => {
      const banner = new THREE.Mesh(bannerGeo, bannerMat);
      banner.position.set(x, y, z);
      banner.rotation.y = ry;
      this.root.add(banner);
    });
  }

  buildOverheadLights() {
    const rigY = 4.6;
    const rigSize = 6.2;

    const barGeoX = new THREE.BoxGeometry(rigSize, 0.16, 0.16);
    const barGeoZ = new THREE.BoxGeometry(0.16, 0.16, rigSize);
    const trussMat = this.sm.createToonMaterial(0x343a40);

    [-rigSize / 2, rigSize / 2].forEach((offset) => {
      const bx = new THREE.Mesh(barGeoX, trussMat);
      bx.position.set(0, rigY, offset);
      const bz = new THREE.Mesh(barGeoZ, trussMat);
      bz.position.set(offset, rigY, 0);
      this.root.add(bx, bz);
    });

    const lampGeo = new THREE.CylinderGeometry(0.22, 0.32, 0.34, 8);
    const beamGeo = new THREE.ConeGeometry(2.3, 4.4, 12, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    [
      [-2.4, -2.4],
      [2.4, -2.4],
      [-2.4, 2.4],
      [2.4, 2.4]
    ].forEach(([x, z]) => {
      const lamp = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0xfff8d6 }));
      lamp.position.set(x, rigY - 0.18, z);
      lamp.lookAt(0, 0, 0);
      lamp.rotateX(Math.PI / 2);
      this.root.add(lamp);

      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(x * 0.55, rigY - 2.25, z * 0.55);
      beam.lookAt(0, 0, 0);
      beam.rotateX(-Math.PI / 2);
      this.root.add(beam);
    });
  }

  buildAudience() {
    const palette = [0xe63946, 0xffd166, 0x06d6a0, 0x118ab2, 0xf77f00, 0x9b5de5, 0xf8f9fa];

    for (let t = 0; t < 4; t++) {
      const dist = 5.6 + t * 1.45;
      const baseY = -0.85 + (0.7 + t * 0.65);
      const span = dist - 0.8;

      for (let pos = -span; pos <= span; pos += 0.78) {
        const seats = [
          { x: pos, z: -dist, ry: 0 },
          { x: pos, z: dist, ry: Math.PI },
          { x: -dist, z: pos, ry: Math.PI / 2 },
          { x: dist, z: pos, ry: -Math.PI / 2 }
        ];

        seats.forEach((s) => {
          if (Math.random() < 0.12) return;
          this.crowdData.push({
            x: s.x + (Math.random() - 0.5) * 0.15,
            y: baseY,
            z: s.z + (Math.random() - 0.5) * 0.15,
            ry: s.ry + (Math.random() - 0.5) * 0.3,
            phase: Math.random() * Math.PI * 2,
            speed: 3.5 + Math.random() * 2.5,
            shirtColor: palette[Math.floor(Math.random() * palette.length)]
          });
        });
      }
    }

    const count = this.crowdData.length;
    const bodyGeo = new THREE.BoxGeometry(0.42, 0.52, 0.28);
    const headGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);

    const bodyMat = new THREE.MeshToonMaterial({ gradientMap: this.sm.toonGradient });
    const headMat = new THREE.MeshToonMaterial({ color: 0xf1b892, gradientMap: this.sm.toonGradient });

    this.bodyInstanced = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
    this.headInstanced = new THREE.InstancedMesh(headGeo, headMat, count);

    const color = new THREE.Color();
    this.crowdData.forEach((c, i) => {
      color.setHex(c.shirtColor);
      this.bodyInstanced.setColorAt(i, color);
    });
    if (this.bodyInstanced.instanceColor) {
      this.bodyInstanced.instanceColor.needsUpdate = true;
    }

    this.root.add(this.bodyInstanced, this.headInstanced);
    this.updateAudienceMatrices();
  }

  updateAudienceMatrices() {
    for (let i = 0; i < this.crowdData.length; i++) {
      const c = this.crowdData[i];
      const bounce = Math.max(0, Math.sin(this.time * c.speed + c.phase)) * 0.09;

      this.dummy.position.set(c.x, c.y + 0.26 + bounce, c.z);
      this.dummy.rotation.set(0, c.ry, 0);
      this.dummy.updateMatrix();
      this.bodyInstanced.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(c.x, c.y + 0.68 + bounce * 1.15, c.z);
      this.dummy.updateMatrix();
      this.headInstanced.setMatrixAt(i, this.dummy.matrix);
    }

    this.bodyInstanced.instanceMatrix.needsUpdate = true;
    this.headInstanced.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    this.time += dt;
    this.updateAudienceMatrices();
  }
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
    scale: 1.04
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
    scale: 0.96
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
    scale: 1.0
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
    scale: 1.08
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
    const p = this.attackData.progress;
    if (p < 0.46 || p > 0.68) return null;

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

    const isWindup = p < 0.42;
    const isStrike = p >= 0.42 && p < 0.68;

    if (isStrike && !a.peakFired && p >= 0.52) {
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

  'src/BoxingController.js': `export const PUNCH_CONFIG = {
  jab: {
    damage: 8,
    staminaCost: 8,
    cooldown: 0.18,
    critChance: 0.1,
    stunPower: 10,
    guardPenetration: 0.2,
    shake: 0.022
  },
  cross: {
    damage: 14,
    staminaCost: 14,
    cooldown: 0.28,
    critChance: 0.16,
    stunPower: 18,
    guardPenetration: 0.25,
    shake: 0.036
  },
  hook: {
    damage: 16,
    staminaCost: 18,
    cooldown: 0.36,
    critChance: 0.2,
    stunPower: 26,
    guardPenetration: 0.65,
    shake: 0.048
  },
  uppercut: {
    damage: 22,
    staminaCost: 24,
    cooldown: 0.46,
    critChance: 0.28,
    stunPower: 34,
    guardPenetration: 0.45,
    shake: 0.062
  }
};

export class BoxingController {
  constructor(playerArms, cameraCtrl) {
    this.playerArms = playerArms;
    this.cameraCtrl = cameraCtrl;

    this.maxHealth = 100;
    this.maxStamina = 100;
    this.reset();
  }

  reset() {
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.isBlocking = false;
    this.isKnockedOut = false;

    this.attackCooldown = 0;
    this.dodgeCooldown = 0;
    this.dodgeActiveTimer = 0;
    this.staminaRegenDelay = 0;

    this.comboCount = 0;
    this.comboTimer = 0;
    this.counterWindow = 0;
    this.score = 0;

    this.playerArms.reset();
    this.cameraCtrl.reset();
  }

  tryPunch(type) {
    if (this.isKnockedOut) return false;
    const cfg = PUNCH_CONFIG[type];
    if (!cfg) return false;
    if (this.attackCooldown > 0 || this.dodgeActiveTimer > 0.08) return false;
    if (this.stamina < cfg.staminaCost) return false;

    const started = this.playerArms.punch(type);
    if (!started) return false;

    this.isBlocking = false;
    this.stamina = Math.max(0, this.stamina - cfg.staminaCost);
    this.staminaRegenDelay = 0.45;
    this.attackCooldown = cfg.cooldown;
    return true;
  }

  setBlock(active) {
    if (this.isKnockedOut) return;
    if (active && this.stamina < 4) {
      this.isBlocking = false;
      this.playerArms.setBlock(false);
      return;
    }
    this.isBlocking = active;
    this.playerArms.setBlock(active);
  }

  tryDodge(dir) {
    if (this.isKnockedOut) return false;
    if (this.dodgeCooldown > 0 || this.stamina < 12) return false;

    this.isBlocking = false;
    this.playerArms.setBlock(false);
    this.stamina = Math.max(0, this.stamina - 12);
    this.staminaRegenDelay = 0.42;
    this.dodgeCooldown = 0.44;
    this.dodgeActiveTimer = 0.3;

    this.cameraCtrl.triggerDodge(dir);
    this.playerArms.triggerDodge(dir);
    return true;
  }

  isDodging() {
    return this.dodgeActiveTimer > 0;
  }

  grantPerfectDodge() {
    this.counterWindow = 1.0;
    this.stamina = Math.min(this.maxStamina, this.stamina + 18);
    this.score += 150;
  }

  getComboMultiplier() {
    return 1 + Math.min(this.comboCount, 8) * 0.12;
  }

  registerPlayerHit(damage, isCrit) {
    this.comboCount++;
    this.comboTimer = 2.4;
    this.counterWindow = 0;
    this.score += Math.round(damage * 10 * (isCrit ? 1.5 : 1));
  }

  takeDamage(rawDamage, blocked = false) {
    if (this.isKnockedOut) return 0;

    let finalDamage = rawDamage;
    if (blocked) {
      finalDamage = Math.max(2, Math.round(rawDamage * 0.25));
      this.stamina = Math.max(0, this.stamina - 10);
      this.staminaRegenDelay = 0.55;
      if (this.stamina <= 0) this.setBlock(false);
      this.cameraCtrl.triggerShake(0.025, 0.1);
    } else {
      this.comboCount = 0;
      this.comboTimer = 0;
      this.playerArms.triggerHit();
      this.cameraCtrl.triggerShake(0.065, 0.2);
    }

    this.health = Math.max(0, this.health - finalDamage);
    if (this.health <= 0) {
      this.isKnockedOut = true;
      this.isBlocking = false;
      this.playerArms.triggerKnockout();
      this.cameraCtrl.triggerKnockout();
    }
    return finalDamage;
  }

  update(dt) {
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    if (this.dodgeActiveTimer > 0) this.dodgeActiveTimer = Math.max(0, this.dodgeActiveTimer - dt);
    if (this.counterWindow > 0) this.counterWindow = Math.max(0, this.counterWindow - dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    if (this.staminaRegenDelay > 0) {
      this.staminaRegenDelay = Math.max(0, this.staminaRegenDelay - dt);
    } else if (!this.isKnockedOut) {
      const regenRate = this.isBlocking ? 6 : 24;
      this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * dt);
    }
  }
}
`,

  'src/CombatSystem.js': `import * as THREE from 'three';
import { PUNCH_CONFIG } from './BoxingController.js';

const OPPONENT_ATTACK_DAMAGE = {
  jab: 9,
  cross: 14,
  hook: 17,
  uppercut: 22
};

export class CombatSystem {
  constructor(sceneManager, cameraCtrl, playerArms, boxingCtrl, opponent, onCombatEvent) {
    this.sm = sceneManager;
    this.cameraCtrl = cameraCtrl;
    this.playerArms = playerArms;
    this.boxingCtrl = boxingCtrl;
    this.opponent = opponent;
    this.onCombatEvent = onCombatEvent;

    this.oppMaxHealth = 120;
    this.oppMaxStun = 100;
    this.maxOppKnockdowns = 1;
    this.reset();

    this.sparks = [];
    this.flashes = [];
    this.initVfxPools();
  }

  reset() {
    this.oppHealth = this.oppMaxHealth;
    this.oppStun = 0;
    this.oppKnockdowns = 0;
    this.matchEnded = false;
    this.winner = null;
  }

  restoreOpponentAfterGetUp(ratio = 0.35) {
    this.oppHealth = Math.round(this.oppMaxHealth * ratio);
    this.oppStun = 0;
  }

  initVfxPools() {
    const sparkGeo = new THREE.OctahedronGeometry(0.042, 0);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.sm.scene.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.25
      });
    }

    const flashGeo = new THREE.RingGeometry(0.06, 0.16, 12);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      });
      const mesh = new THREE.Mesh(flashGeo, mat);
      mesh.visible = false;
      this.sm.scene.add(mesh);
      this.flashes.push({ mesh, life: 0, maxLife: 0.16 });
    }
  }

  spawnImpactVfx(position, colorHex = 0xffd166, count = 8) {
    const flash = this.flashes.find((f) => f.life <= 0);
    if (flash) {
      flash.life = flash.maxLife;
      flash.mesh.position.copy(position);
      flash.mesh.lookAt(this.cameraCtrl.camera.position);
      flash.mesh.scale.setScalar(0.6);
      flash.mesh.material.color.setHex(colorHex);
      flash.mesh.material.opacity = 0.95;
      flash.mesh.visible = true;
    }

    let spawned = 0;
    for (const s of this.sparks) {
      if (s.life > 0) continue;
      s.life = 0.18 + Math.random() * 0.12;
      s.maxLife = s.life;
      s.mesh.position.copy(position);
      s.mesh.scale.setScalar(0.8 + Math.random() * 0.7);
      s.mesh.material.color.setHex(colorHex);
      s.mesh.visible = true;
      s.vel.set(
        (Math.random() - 0.5) * 4.2,
        (Math.random() - 0.25) * 3.8,
        (Math.random() - 0.5) * 3.2
      );
      spawned++;
      if (spawned >= count) break;
    }
  }

  updateVfx(dt) {
    for (const s of this.sparks) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      s.mesh.position.addScaledVector(s.vel, dt);
      s.vel.y -= 9.5 * dt;
      s.mesh.rotation.x += dt * 14;
      s.mesh.rotation.y += dt * 11;
      s.mesh.scale.setScalar(s.life / s.maxLife);
    }

    for (const f of this.flashes) {
      if (f.life <= 0) continue;
      f.life -= dt;
      if (f.life <= 0) {
        f.mesh.visible = false;
        continue;
      }
      const p = 1 - f.life / f.maxLife;
      f.mesh.scale.setScalar(0.7 + p * 2.2);
      f.mesh.material.opacity = (1 - p) * 0.9;
    }
  }

  checkPlayerHitsOpponent() {
    const st = this.opponent.state;
    if (st === 'knockdown' || st === 'getUp' || st === 'ko') return;

    const strikes = this.playerArms.getActiveStrikes();
    if (strikes.length === 0) return;

    const hurtboxes = this.opponent.getHurtboxes();

    for (const strike of strikes) {
      const distHead = strike.glovePos.distanceTo(hurtboxes.head.center);
      const distBody = strike.glovePos.distanceTo(hurtboxes.body.center);

      const hitHead = distHead <= strike.gloveRadius + hurtboxes.head.radius;
      const hitBody = distBody <= strike.gloveRadius + hurtboxes.body.radius;
      if (!hitHead && !hitBody) continue;

      strike.markHit();
      const contactPos = strike.glovePos.clone();

      if (this.opponent.state === 'dodge') {
        this.onCombatEvent?.({ type: 'oppDodge', label: 'ĐỐI THỦ NÉ!' });
        continue;
      }

      const cfg = PUNCH_CONFIG[strike.type];
      const zoneMult = hitHead ? 1.2 : 1.0;

      if (this.opponent.state === 'block') {
        const breaksGuard =
          (strike.type === 'hook' && (this.boxingCtrl.comboCount >= 1 || Math.random() < 0.55)) ||
          (strike.type === 'uppercut' && Math.random() < 0.45);

        if (breaksGuard) {
          const dmg = Math.round(cfg.damage * cfg.guardPenetration * zoneMult);
          this.applyDamageToOpponent(dmg, strike, contactPos, false, true);
        } else {
          const chip = Math.max(2, Math.round(cfg.damage * 0.22));
          this.oppHealth = Math.max(1, this.oppHealth - chip);
          this.oppStun = Math.min(this.oppMaxStun, this.oppStun + cfg.stunPower * 0.4);
          this.cameraCtrl.triggerShake(cfg.shake * 0.45, 0.08);
          this.spawnImpactVfx(contactPos, 0x8ecae6, 5);
          this.onCombatEvent?.({ type: 'oppBlock', damage: chip, label: 'ĐỠ -' + chip });
        }
        continue;
      }

      const isCounter = this.boxingCtrl.counterWindow > 0;
      const isCrit = isCounter || this.opponent.state === 'stun' || Math.random() < cfg.critChance;
      const comboMult = this.boxingCtrl.getComboMultiplier();
      const critMult = isCrit ? 1.5 : 1.0;
      const finalDamage = Math.round(cfg.damage * zoneMult * comboMult * critMult);

      this.applyDamageToOpponent(finalDamage, strike, contactPos, isCrit, false);
    }
  }

  applyDamageToOpponent(damage, strike, contactPos, isCrit, guardBreak) {
    const cfg = PUNCH_CONFIG[strike.type];
    this.oppHealth = Math.max(0, this.oppHealth - damage);
    this.oppStun = Math.min(this.oppMaxStun, this.oppStun + cfg.stunPower * (isCrit ? 1.35 : 1));
    this.boxingCtrl.registerPlayerHit(damage, isCrit);

    const sparkColor = isCrit ? 0xff4d6d : guardBreak ? 0xff9f1c : 0xffd166;
    this.spawnImpactVfx(contactPos, sparkColor, isCrit ? 14 : 9);
    this.cameraCtrl.triggerShake(cfg.shake * (isCrit ? 1.35 : 1), isCrit ? 0.16 : 0.11);

    const hitSide = strike.side === 'left' ? -1 : 1;

    if (this.oppHealth <= 0) {
      if (this.oppKnockdowns < this.maxOppKnockdowns) {
        this.oppKnockdowns++;
        this.opponent.triggerKnockdown(false);
        this.onCombatEvent?.({ type: 'oppKnockdown', damage, label: 'KNOCKDOWN!' });
      } else {
        this.matchEnded = true;
        this.winner = 'player';
        this.opponent.triggerKnockdown(true);
        this.onCombatEvent?.({ type: 'oppKO', damage, label: 'K.O.!!' });
      }
      return;
    }

    if (this.oppStun >= this.oppMaxStun && this.opponent.state !== 'stun') {
      this.oppStun = 0;
      this.opponent.triggerStun(2.2);
      this.onCombatEvent?.({ type: 'oppStun', damage, label: 'CHOÁNG! -' + damage });
      return;
    }

    this.opponent.triggerHit(hitSide);
    const prefix = guardBreak ? 'XUYÊN THỦ! ' : isCrit ? 'CRIT! ' : '';
    this.onCombatEvent?.({
      type: isCrit ? 'critHit' : 'playerHit',
      damage,
      combo: this.boxingCtrl.comboCount,
      label: prefix + '-' + damage
    });
  }

  checkOpponentHitsPlayer() {
    if (this.boxingCtrl.isKnockedOut) return;

    const attack = this.opponent.getActiveAttack();
    if (!attack) return;

    const playerHead = this.cameraCtrl.camera.position.clone();
    playerHead.y -= 0.08;
    const playerRadius = 0.42;

    const dist = attack.glovePos.distanceTo(playerHead);
    const inRange = dist <= attack.gloveRadius + playerRadius;

    if (this.boxingCtrl.isDodging()) {
      if (dist <= attack.gloveRadius + playerRadius + 0.38) {
        attack.markHit();
        this.boxingCtrl.grantPerfectDodge();
        this.onCombatEvent?.({ type: 'perfectDodge', label: 'NÉ HOÀN HẢO!' });
      }
      return;
    }

    if (!inRange) return;

    attack.markHit();
    const rawDamage = OPPONENT_ATTACK_DAMAGE[attack.type] || 12;
    const blocked = this.boxingCtrl.isBlocking;
    const taken = this.boxingCtrl.takeDamage(rawDamage, blocked);

    if (this.boxingCtrl.isKnockedOut) {
      this.matchEnded = true;
      this.winner = 'opponent';
      this.onCombatEvent?.({ type: 'playerKO', damage: taken, label: 'BẠN ĐÃ GỤC!' });
    } else if (blocked) {
      this.spawnImpactVfx(attack.glovePos, 0x8ecae6, 5);
      this.onCombatEvent?.({ type: 'playerBlock', damage: taken, label: 'ĐỠ ĐƯỢC -' + taken });
    } else {
      this.onCombatEvent?.({ type: 'playerDamaged', damage: taken, label: '-' + taken });
    }
  }

  update(dt) {
    this.updateVfx(dt);
    if (this.matchEnded) return;

    this.cameraCtrl.camera.updateMatrixWorld(true);
    this.opponent.root.updateMatrixWorld(true);

    this.checkPlayerHitsOpponent();
    this.checkOpponentHitsPlayer();

    if (this.oppStun > 0 && this.opponent.state !== 'stun') {
      this.oppStun = Math.max(0, this.oppStun - 6 * dt);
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

const AI_PROFILES = {
  ironJaw: {
    moveSpeed: 1.55,
    blockChance: 0.34,
    dodgeChance: 0.14,
    counterChance: 0.42,
    recoveryTime: 0.95,
    combos: [['jab', 'cross'], ['cross', 'uppercut'], ['jab', 'hook']]
  },
  flashKid: {
    moveSpeed: 2.25,
    blockChance: 0.18,
    dodgeChance: 0.36,
    counterChance: 0.52,
    recoveryTime: 0.68,
    combos: [['jab', 'jab', 'cross'], ['jab', 'hook'], ['hook', 'cross']]
  },
  iceCold: {
    moveSpeed: 1.85,
    blockChance: 0.38,
    dodgeChance: 0.28,
    counterChance: 0.68,
    recoveryTime: 0.82,
    combos: [['jab', 'cross', 'hook'], ['cross', 'hook'], ['jab', 'uppercut']]
  },
  goldenKing: {
    moveSpeed: 2.0,
    blockChance: 0.3,
    dodgeChance: 0.25,
    counterChance: 0.6,
    recoveryTime: 0.72,
    combos: [['jab', 'cross', 'uppercut'], ['hook', 'cross', 'hook'], ['cross', 'uppercut']]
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

    this.reset();
  }

  getProfile() {
    return AI_PROFILES[this.opponent.presetKey] || AI_PROFILES.ironJaw;
  }

  reset() {
    this.state = AI_STATES.IDLE;
    this.stateTimer = 0.7;
    this.recoveryTimer = 0.4;
    this.comboQueue = [];
    this.betweenPunchTimer = 0;
    this.pendingCounter = false;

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

    const p = this.getProfile();
    const roll = Math.random();
    const dodgeBonus = punchType === 'uppercut' || punchType === 'hook' ? 0.1 : 0;

    if (roll < p.dodgeChance + dodgeBonus) {
      this.enterDodge(Math.random() < 0.5 ? -1 : 1);
      this.pendingCounter = Math.random() < p.counterChance;
    } else if (roll < p.dodgeChance + dodgeBonus + p.blockChance) {
      this.enterBlock(0.75 + Math.random() * 0.35);
    }
  }

  onCombatEvent(ev) {
    if (ev.type === 'playerHit' || ev.type === 'critHit') {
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
      if (Math.random() < this.getProfile().counterChance) {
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
        if (this.boxingCtrl.comboCount >= 3 && Math.random() < 0.65) {
          this.enterBlock(0.75);
        } else {
          this.enterIdle(0.3);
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

    if (this.state === AI_STATES.BLOCK || this.state === AI_STATES.DODGE) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && this.opponent.state === 'idle') {
        if (this.pendingCounter && this.isInStrikeRange()) {
          this.enterCounterAttack();
        } else {
          this.enterIdle(0.35);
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
        this.recoveryTimer = this.getProfile().recoveryTime;
        if (Math.random() < 0.42) {
          this.enterApproach(false);
        } else {
          this.enterIdle(0.45);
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
          this.enterIdle(0.45);
        }
      } else {
        toTarget.normalize();
        const step = Math.min(dist, this.getProfile().moveSpeed * dt);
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
      if (roll < 0.56) {
        this.enterAttackCombo();
      } else if (roll < 0.74) {
        this.enterApproach(false);
      } else if (roll < 0.88) {
        this.enterBlock(0.75);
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

    this.ui = {
      pHpFill: document.getElementById('p-hp-fill'),
      pHpVal: document.getElementById('p-hp-val'),
      pStFill: document.getElementById('p-st-fill'),
      oHpFill: document.getElementById('o-hp-fill'),
      oHpVal: document.getElementById('o-hp-val'),
      oName: document.getElementById('o-name'),
      oStunFill: document.getElementById('o-stun-fill'),
      comboBadge: document.getElementById('combo-badge'),
      comboCount: document.getElementById('combo-count'),
      aiStatePill: document.getElementById('ai-state-pill'),
      btnToggleAI: document.getElementById('btn-toggle-ai'),
      floatingLayer: document.getElementById('floating-layer'),
      screenFlash: document.getElementById('screen-flash')
    };

    this.lastTime = 0;
    this.bindEvents();
    this.syncHud();
  }

  performPlayerPunch(type) {
    const launched = this.boxingCtrl.tryPunch(type);
    if (launched) {
      this.opponentAI.onPlayerAttack(type);
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.cameraCtrl.resize(w, h);
      this.sceneManager.resize(w, h);
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'j') this.performPlayerPunch('jab');
      else if (k === 'k') this.performPlayerPunch('cross');
      else if (k === 'u') this.performPlayerPunch('hook');
      else if (k === 'i') this.performPlayerPunch('uppercut');
      else if (e.code === 'Space') { e.preventDefault(); this.boxingCtrl.setBlock(true); }
      else if (k === 'a') this.boxingCtrl.tryDodge(-1);
      else if (k === 'd') this.boxingCtrl.tryDodge(1);
      else if (k === 'r') this.resetMatch();
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.boxingCtrl.setBlock(false);
    });

    // Kiểm tra null an toàn cho nút bật/tắt AI
    if (this.ui.btnToggleAI) {
      this.ui.btnToggleAI.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.opponentAI.setEnabled(!this.opponentAI.enabled);
        this.ui.btnToggleAI.textContent = this.opponentAI.enabled ? 'AI: BẬT' : 'AI: TẮT';
      });
    }

    document.querySelectorAll('#debug-bar button').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (btn.dataset.action === 'reset') this.resetMatch();
        if (btn.dataset.color) this.playerArms.setGloveColor(btn.dataset.color);
        if (btn.dataset.oppPreset) {
          this.opponent.applyPreset(btn.dataset.oppPreset);
          if (this.ui.oName) this.ui.oName.textContent = this.opponent.name;
          this.resetMatch();
        }
      });
    });

    document.querySelectorAll('#touch-test-ui button').forEach((btn) => {
      const act = btn.dataset.action;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (act === 'block') this.boxingCtrl.setBlock(true);
        else if (act === 'dodgeLeft') this.boxingCtrl.tryDodge(-1);
        else if (act === 'dodgeRight') this.boxingCtrl.tryDodge(1);
        else this.performPlayerPunch(act);
      });
      if (act === 'block') {
        btn.addEventListener('pointerup', () => this.boxingCtrl.setBlock(false));
        btn.addEventListener('pointercancel', () => this.boxingCtrl.setBlock(false));
      }
    });
  }

  handleCombatEvent(ev) {
    this.opponentAI.onCombatEvent(ev);

    let cls = '';
    if (ev.type === 'critHit' || ev.type === 'oppStun' || ev.type === 'aiCounter') cls = 'crit';
    else if (ev.type === 'oppBlock' || ev.type === 'playerBlock') cls = 'block';
    else if (ev.type === 'perfectDodge' || ev.type === 'oppDodge' || ev.type === 'aiGetUp') cls = 'dodge';
    else if (ev.type === 'oppKO' || ev.type === 'oppKnockdown' || ev.type === 'playerKO') cls = 'ko';

    if (ev.label) this.spawnFloatingText(ev.label, cls);

    if (ev.type === 'playerDamaged' || ev.type === 'playerKO') {
      this.flashScreen('rgba(230, 57, 70, 0.42)');
    } else if (ev.type === 'perfectDodge') {
      this.flashScreen('rgba(6, 214, 160, 0.22)');
    }
  }

  spawnFloatingText(text, extraClass = '') {
    if (!this.ui.floatingLayer) return;
    const el = document.createElement('div');
    el.className = 'float-text ' + extraClass;
    el.textContent = text;
    el.style.left = (44 + Math.random() * 12) + '%';
    el.style.top = (36 + Math.random() * 10) + '%';
    this.ui.floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), 750);
  }

  flashScreen(rgbaColor) {
    if (!this.ui.screenFlash) return;
    this.ui.screenFlash.style.background = rgbaColor;
    this.ui.screenFlash.style.opacity = '1';
    clearTimeout(this.flashTimeout);
    this.flashTimeout = setTimeout(() => {
      if (this.ui.screenFlash) this.ui.screenFlash.style.opacity = '0';
    }, 110);
  }

  syncHud() {
    const pHpPct = (this.boxingCtrl.health / this.boxingCtrl.maxHealth) * 100;
    const pStPct = (this.boxingCtrl.stamina / this.boxingCtrl.maxStamina) * 100;
    const oHpPct = (this.combatSystem.oppHealth / this.combatSystem.oppMaxHealth) * 100;
    const oStunPct = (this.combatSystem.oppStun / this.combatSystem.oppMaxStun) * 100;

    if (this.ui.pHpFill) this.ui.pHpFill.style.width = pHpPct + '%';
    if (this.ui.pHpVal) this.ui.pHpVal.textContent = Math.ceil(this.boxingCtrl.health);
    if (this.ui.pStFill) this.ui.pStFill.style.width = pStPct + '%';

    if (this.ui.oHpFill) this.ui.oHpFill.style.width = oHpPct + '%';
    if (this.ui.oHpVal) this.ui.oHpVal.textContent = Math.ceil(this.combatSystem.oppHealth);
    if (this.ui.oStunFill) this.ui.oStunFill.style.width = oStunPct + '%';
    if (this.ui.aiStatePill) {
      this.ui.aiStatePill.textContent = 'AI: ' + this.opponentAI.state.toUpperCase();
    }

    if (this.ui.comboBadge && this.ui.comboCount) {
      if (this.boxingCtrl.comboCount >= 2) {
        this.ui.comboBadge.classList.remove('hidden');
        this.ui.comboCount.textContent = 'x' + this.boxingCtrl.comboCount;
      } else {
        this.ui.comboBadge.classList.add('hidden');
      }
    }
  }

  resetMatch() {
    this.boxingCtrl.reset();
    this.opponent.reset();
    this.combatSystem.reset();
    this.opponentAI.reset();
    this.syncHud();
  }

  start() {
    this.lastTime = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.arena.update(dt);
      this.boxingCtrl.update(dt);
      this.opponentAI.update(dt);
      this.opponent.update(dt);

      this.cameraCtrl.setLookTarget(this.opponent.root.position.x, this.opponent.root.position.z);
      this.cameraCtrl.update(dt);
      this.playerArms.update(dt);
      this.combatSystem.update(dt);

      this.syncHud();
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
  console.log('Written:', relPath);
}

console.log('\nHoàn tất cài đặt đủ 11 module đến Giai đoạn 5 tại:', ROOT);