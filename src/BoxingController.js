export const PUNCH_CONFIG = {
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
