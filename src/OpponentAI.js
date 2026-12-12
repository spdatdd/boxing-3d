import * as THREE from 'three';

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
