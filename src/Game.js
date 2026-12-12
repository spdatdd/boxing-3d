import { SceneManager } from './SceneManager.js';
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
    this.pantTimer = 0;
    this.refCountTimer = 0;
    this.lastTenSecMark = 99;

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
      onChangeTouchMode: (m) => this.mobileControls.setMode(m),
      onChangeTouchPos: (pos) => this.mobileControls.setLayoutPosition(pos),
      onChangeTouchOpacity: (op) => this.mobileControls.setOpacity(op)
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
    this.lastTenSecMark = 99;
    this.refCountTimer = 0;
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
    this.lastTenSecMark = 99;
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
    } else if (ev.type === 'critHit') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(0.9);
    } else if (ev.type === 'counterHit') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.0);
      this.hud.setStateVignette('counter', 380);
    } else if (ev.type === 'oppStun') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.2);
      this.hud.setStateVignette('stun', 900);
    } else if (ev.type === 'oppBlock' || ev.type === 'playerBlock') {
      this.audio.playBlock();
    } else if (ev.type === 'playerDamaged') {
      this.audio.playPunchHit(true, false);
    } else if (ev.type === 'oppKnockdown') {
      this.audio.playPunchHit(true, true);
      this.audio.playCrowdCheer(1.4);
      this.arena.triggerRopeShake(0.04, 0.45);
      this.refCountTimer = 0.75;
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

    // Trọng tài đếm số khi đối thủ nằm sàn Knockdown
    if (this.opponent.state === 'knockdown') {
      this.refCountTimer -= realDt;
      if (this.refCountTimer <= 0) {
        this.refCountTimer = 0.75;
        this.audio.playRefereeCount();
      }
    }

    // Tiếng thở dốc khi thể lực xuống thấp (< 28%)
    if (!this.boxingCtrl.isKnockedOut && this.boxingCtrl.stamina / this.boxingCtrl.maxStamina < 0.28) {
      this.pantTimer -= realDt;
      if (this.pantTimer <= 0) {
        this.pantTimer = 0.65;
        this.audio.playPanting();
      }
    } else {
      this.pantTimer = 0;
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

      // Chuông báo còn 10 giây cuối mỗi hiệp
      const ceilSec = Math.ceil(this.roundTimeLeft);
      if (ceilSec <= 10 && ceilSec >= 1 && ceilSec < this.lastTenSecMark) {
        this.lastTenSecMark = ceilSec;
        this.audio.playTenSecondTick();
      }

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
