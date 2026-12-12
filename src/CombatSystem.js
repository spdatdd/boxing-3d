import * as THREE from 'three';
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

  // Kiểm tra đối thủ đang sơ hở để đánh Counter Hit (sau Perfect Dodge hoặc cuối pha ra đòn)
  isOpponentVulnerableToCounter() {
    if (this.boxingCtrl.counterWindow > 0) return true;
    if (this.opponent.state === 'attack' && this.opponent.attackData) {
      return this.opponent.attackData.progress >= 0.58;
    }
    return false;
  }

  // Tính thời lượng Hitstop (giây) cho đòn đánh
  computeHitstopDuration(strikeType, isCrit, isCounter, isKO) {
    if (isKO) return 0.085;
    const isHeavy = strikeType === 'hook' || strikeType === 'uppercut';
    if (isCounter) return 0.065;
    if (isCrit) return 0.055;
    if (isHeavy) return 0.04;
    return 0;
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
          this.applyDamageToOpponent(dmg, strike, contactPos, {
            isCrit: false,
            isCounter: false,
            guardBreak: true
          });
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

      const isCounter = this.isOpponentVulnerableToCounter();
      const isCrit = isCounter || this.opponent.state === 'stun' || Math.random() < cfg.critChance;
      const comboMult = this.boxingCtrl.getComboMultiplier();
      const counterMult = isCounter ? 1.35 : 1.0;
      const critMult = isCrit ? 1.45 : 1.0;
      const finalDamage = Math.round(cfg.damage * zoneMult * comboMult * counterMult * critMult);

      this.applyDamageToOpponent(finalDamage, strike, contactPos, {
        isCrit,
        isCounter,
        guardBreak: false
      });
    }
  }

  applyDamageToOpponent(damage, strike, contactPos, flags) {
    const { isCrit, isCounter, guardBreak } = flags;
    const cfg = PUNCH_CONFIG[strike.type];

    this.oppHealth = Math.max(0, this.oppHealth - damage);
    const stunGain = cfg.stunPower * (isCounter ? 1.5 : isCrit ? 1.3 : 1);
    this.oppStun = Math.min(this.oppMaxStun, this.oppStun + stunGain);
    this.boxingCtrl.registerPlayerHit(damage, isCrit || isCounter);

    const sparkColor = isCounter ? 0x00f5d4 : isCrit ? 0xff4d6d : guardBreak ? 0xff9f1c : 0xffd166;
    this.spawnImpactVfx(contactPos, sparkColor, isCounter || isCrit ? 15 : 9);
    this.cameraCtrl.triggerShake(
      cfg.shake * (isCounter || isCrit ? 1.4 : 1),
      isCounter || isCrit ? 0.16 : 0.11
    );

    const hitSide = strike.side === 'left' ? -1 : 1;

    if (this.oppHealth <= 0) {
      const hitstop = this.computeHitstopDuration(strike.type, isCrit, isCounter, true);
      if (this.oppKnockdowns < this.maxOppKnockdowns) {
        this.oppKnockdowns++;
        this.opponent.triggerKnockdown(false);
        this.onCombatEvent?.({
          type: 'oppKnockdown',
          damage,
          hitstop,
          label: 'KNOCKDOWN!'
        });
      } else {
        this.matchEnded = true;
        this.winner = 'player';
        this.opponent.triggerKnockdown(true);
        this.onCombatEvent?.({
          type: 'oppKO',
          damage,
          hitstop,
          label: 'K.O.!!'
        });
      }
      return;
    }

    if (this.oppStun >= this.oppMaxStun && this.opponent.state !== 'stun') {
      this.oppStun = 0;
      this.opponent.triggerStun(2.2);
      const hitstop = this.computeHitstopDuration(strike.type, true, isCounter, false);
      this.onCombatEvent?.({
        type: 'oppStun',
        damage,
        hitstop,
        label: 'CHOÁNG! -' + damage
      });
      return;
    }

    this.opponent.triggerHit(hitSide);
    const hitstop = this.computeHitstopDuration(strike.type, isCrit, isCounter, false);
    const prefix = isCounter
      ? 'COUNTER! '
      : guardBreak
        ? 'XUYÊN THỦ! '
        : isCrit
          ? 'CRIT! '
          : '';

    this.onCombatEvent?.({
      type: isCounter ? 'counterHit' : isCrit ? 'critHit' : 'playerHit',
      damage,
      combo: this.boxingCtrl.comboCount,
      hitstop,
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
      this.onCombatEvent?.({
        type: 'playerKO',
        damage: taken,
        hitstop: 0.075,
        label: 'BẠN ĐÃ GỤC!'
      });
    } else if (blocked) {
      this.spawnImpactVfx(attack.glovePos, 0x8ecae6, 5);
      this.onCombatEvent?.({
        type: 'playerBlock',
        damage: taken,
        hitstop: 0.025,
        label: 'ĐỠ ĐƯỢC -' + taken
      });
    } else {
      this.onCombatEvent?.({
        type: 'playerDamaged',
        damage: taken,
        hitstop: 0.045,
        label: '-' + taken
      });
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
