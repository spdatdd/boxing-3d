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
- [x] Arcade Ladder (4 trận liên tiếp) & lưu điểm cao localStorage
- [x] Hitstop (dừng nhịp ngắn khi đánh mạnh/crit) & cơ chế Counter Hit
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

const LADDER_LINEUP = ['ironJaw', 'flashKid', 'iceCold', 'goldenKing'];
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

    // Hitstop (dừng nhịp ngắn) & Slow-Motion khi K.O.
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
    } else if (ev.type === 'perfectDodge' || ev.type === 'oppDodge' || ev.type === 'aiGetUp') {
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

        // Hitstop giữ nguyên diễn hoạt trong vài chục ms nhưng vẫn rung camera & cập nhật đồng hồ hiệp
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

console.log('\nHoàn tất cập nhật Hitstop & Counter Hit tại:', ROOT);