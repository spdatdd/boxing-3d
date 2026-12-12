import * as THREE from 'three';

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
