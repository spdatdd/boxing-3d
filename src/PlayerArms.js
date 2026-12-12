import * as THREE from 'three';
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
