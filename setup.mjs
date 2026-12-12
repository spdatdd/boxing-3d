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
- [x] Tinh chỉnh hậu MVP: Vệt đấm (Punch Trail), rung dây võ đài khi Knockdown/K.O. và cân bằng 4 đối thủ AI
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

    // Lưu danh sách dây đài để tạo hiệu ứng rung khi Knockdown / K.O.
    this.ropes = [];
    this.ropeShakeTimer = 0;
    this.ropeShakeDuration = 0.75;
    this.ropeShakeIntensity = 0;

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
        this.ropes.push({ mesh: rope, baseY: y, phase: idx * 0.9 + zPos });
      });

      [-cornerOffset, cornerOffset].forEach((xPos) => {
        const g = ropeGeo.clone();
        g.rotateX(Math.PI / 2);
        const rope = this.sm.createOutlinedMesh(g, color, 1.15);
        rope.position.set(xPos, y, 0);
        this.root.add(rope);
        this.ropes.push({ mesh: rope, baseY: y, phase: idx * 0.9 + xPos + 1.5 });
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

  triggerRopeShake(intensity = 0.07, duration = 0.75) {
    this.ropeShakeIntensity = Math.max(this.ropeShakeIntensity, intensity);
    this.ropeShakeDuration = duration;
    this.ropeShakeTimer = duration;
  }

  updateRopes(dt) {
    if (this.ropeShakeTimer <= 0) return;
    this.ropeShakeTimer = Math.max(0, this.ropeShakeTimer - dt);
    const decay = this.ropeShakeTimer / Math.max(0.001, this.ropeShakeDuration);

    for (let i = 0; i < this.ropes.length; i++) {
      const r = this.ropes[i];
      if (this.ropeShakeTimer <= 0) {
        r.mesh.position.y = r.baseY;
      } else {
        const wave = Math.sin(this.time * 42 + r.phase);
        r.mesh.position.y = r.baseY + wave * this.ropeShakeIntensity * decay;
      }
    }

    if (this.ropeShakeTimer <= 0) {
      this.ropeShakeIntensity = 0;
    }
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
    this.updateRopes(dt);
    this.updateAudienceMatrices();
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
    this.currentGloveHex = GLOVE_COLORS.red;

    this.arms = {
      left: this.buildArm(-1, GLOVE_COLORS.red),
      right: this.buildArm(1, GLOVE_COLORS.red)
    };

    this.poses = this.createPosePresets();
    this.currentPose = {
      left: { ...this.poses.left.idle },
      right: { ...this.poses.right.idle }
    };

    // Pool hiệu ứng vệt đấm (Punch Trail) nhẹ cho mobile
    this.trailPool = [];
    this.trailSpawnTimer = 0;
    this.initTrailPool();
  }

  initTrailPool() {
    const geo = new THREE.SphereGeometry(0.11, 8, 6);
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: this.currentGloveHex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.sceneManager.scene.add(mesh);
      this.trailPool.push({ mesh, life: 0, maxLife: 0.14 });
    }
  }

  spawnTrailGhost(worldPos, isHeavy) {
    const slot = this.trailPool.find((t) => t.life <= 0);
    if (!slot) return;
    slot.life = isHeavy ? 0.16 : 0.12;
    slot.maxLife = slot.life;
    slot.mesh.position.copy(worldPos);
    slot.mesh.scale.setScalar(isHeavy ? 1.15 : 0.92);
    slot.mesh.material.color.setHex(isHeavy ? 0xffd166 : this.currentGloveHex);
    slot.mesh.material.opacity = isHeavy ? 0.55 : 0.42;
    slot.mesh.visible = true;
  }

  updateTrails(dt) {
    this.trailSpawnTimer -= dt;
    if (this.trailSpawnTimer <= 0) {
      let spawned = false;
      for (const side of ['left', 'right']) {
        const track = this.anim.getTrack(side);
        if (track && track.progress >= 0.22 && track.progress <= 0.54) {
          const isHeavy = track.type === 'hook' || track.type === 'uppercut';
          this.spawnTrailGhost(this.getGloveWorldPosition(side), isHeavy);
          spawned = true;
        }
      }
      if (spawned) this.trailSpawnTimer = 0.022;
    }

    for (let i = 0; i < this.trailPool.length; i++) {
      const t = this.trailPool[i];
      if (t.life <= 0) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.mesh.visible = false;
        continue;
      }
      const ratio = t.life / t.maxLife;
      t.mesh.scale.setScalar(0.35 + ratio * 0.75);
      t.mesh.material.opacity = ratio * 0.48;
    }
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
    this.currentGloveHex = hex;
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
    this.trailPool.forEach((t) => {
      t.life = 0;
      t.mesh.visible = false;
    });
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

    this.updateTrails(dt);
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

// Cân bằng rõ vai trò 4 đối thủ AI (máu, tốc độ, tỷ lệ đỡ/né và nhịp hồi phục)
export const AI_PROFILES = {
  ironJaw: {
    maxHealth: 115,
    moveSpeed: 1.45,
    blockChance: 0.36,
    dodgeChance: 0.12,
    counterChance: 0.36,
    recoveryTime: 1.05,
    combos: [['jab', 'cross'], ['cross', 'uppercut'], ['jab', 'hook']]
  },
  flashKid: {
    maxHealth: 105,
    moveSpeed: 2.35,
    blockChance: 0.15,
    dodgeChance: 0.38,
    counterChance: 0.48,
    recoveryTime: 0.72,
    combos: [['jab', 'jab', 'cross'], ['jab', 'hook'], ['hook', 'cross']]
  },
  iceCold: {
    maxHealth: 125,
    moveSpeed: 1.82,
    blockChance: 0.34,
    dodgeChance: 0.26,
    counterChance: 0.65,
    recoveryTime: 0.85,
    combos: [['jab', 'cross', 'hook'], ['cross', 'hook'], ['jab', 'uppercut']]
  },
  goldenKing: {
    maxHealth: 145,
    moveSpeed: 2.05,
    blockChance: 0.32,
    dodgeChance: 0.25,
    counterChance: 0.58,
    recoveryTime: 0.68,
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
    const dodgeBonus = punchType === 'uppercut' || punchType === 'hook' ? 0.08 : 0;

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
        if (this.boxingCtrl.comboCount >= 3 && Math.random() < 0.6) {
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
    const profile = this.opponentAI.getProfile();
    this.combatSystem.oppMaxHealth = profile.maxHealth;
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
    this.combatSystem.oppMaxHealth = this.opponentAI.getProfile().maxHealth;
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

console.log('\nHoàn tất cập nhật VFX (Punch Trail + Rope Shake) & cân bằng AI tại:', ROOT);