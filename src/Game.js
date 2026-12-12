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

    // Trạng thái vòng đời trận đấu: menu | select | fight | paused | result | settings
    this.state = 'menu';
    this.settingsReturnState = 'menu';
    this.selectedGlove = 'red';
    this.selectedOpponent = 'ironJaw';

    // Thông số hiệp đấu
    this.maxRounds = 3;
    this.roundDuration = 90;
    this.round = 1;
    this.roundTimeLeft = this.roundDuration;
    this.roundIntroTimer = 0;
    this.koEndTimer = 0;
    this.maxCombo = 0;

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
  }

  // --- Quản lý chuyển màn hình ---

  openMenu() {
    this.state = 'menu';
    this.resetFightEntities();
    this.opponentAI.setEnabled(false);
    this.mobileControls.setFightActive(false);
    this.hud.showScreen('menu');
  }

  openSelect() {
    this.state = 'select';
    this.resetFightEntities();
    this.opponentAI.setEnabled(false);
    this.mobileControls.setFightActive(false);
    this.hud.showScreen('select');
  }

  openSettings(fromState) {
    this.settingsReturnState = fromState || 'menu';
    this.state = 'settings';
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
      this.boxingCtrl.setBlock(false);
      this.mobileControls.setFightActive(false);
      this.hud.showScreen('pause');
    } else if (this.state === 'paused') {
      this.state = 'fight';
      this.hud.showScreen(null);
      this.mobileControls.setFightActive(true);
    }
  }

  resetFightEntities() {
    this.playerArms.setGloveColor(this.selectedGlove);
    this.opponent.applyPreset(this.selectedOpponent);
    this.boxingCtrl.reset();
    this.opponent.reset();
    this.combatSystem.reset();
    this.opponentAI.reset();
  }

  startNewMatch() {
    this.round = 1;
    this.maxCombo = 0;
    this.koEndTimer = 0;
    this.resetFightEntities();
    this.beginRound(1);
  }

  beginRound(roundNum) {
    this.round = roundNum;
    this.roundTimeLeft = this.roundDuration;
    this.roundIntroTimer = 1.35;
    this.state = 'fight';

    // Giữa các hiệp hồi một phần thể lực và đặt lại vị trí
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
    this.syncHud();
  }

  finishMatch(isVictory, reasonTitle) {
    this.state = 'result';
    this.opponentAI.setEnabled(false);
    this.mobileControls.setFightActive(false);
    this.hud.showResult(isVictory, reasonTitle, {
      score: this.boxingCtrl.score,
      maxCombo: this.maxCombo,
      round: this.round
    });
  }

  // --- Điều khiển hành động người chơi ---

  canPlayerAct() {
    return this.state === 'fight' && this.roundIntroTimer <= 0 && !this.combatSystem.matchEnded;
  }

  performPlayerPunch(type) {
    if (!this.canPlayerAct()) return;
    const launched = this.boxingCtrl.tryPunch(type);
    if (launched) {
      this.opponentAI.onPlayerAttack(type);
    }
  }

  setPlayerBlock(active) {
    if (this.state !== 'fight' && active) return;
    this.boxingCtrl.setBlock(active);
  }

  performPlayerDodge(dir) {
    if (!this.canPlayerAct()) return;
    this.boxingCtrl.tryDodge(dir);
  }

  bindGlobalEvents() {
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

    let cls = '';
    if (ev.type === 'critHit' || ev.type === 'oppStun' || ev.type === 'aiCounter') cls = 'crit';
    else if (ev.type === 'oppBlock' || ev.type === 'playerBlock') cls = 'block';
    else if (ev.type === 'perfectDodge' || ev.type === 'oppDodge' || ev.type === 'aiGetUp') cls = 'dodge';
    else if (ev.type === 'oppKO' || ev.type === 'oppKnockdown' || ev.type === 'playerKO') cls = 'ko';

    if (ev.label) this.hud.spawnFloatingText(ev.label, cls);

    if (ev.type === 'playerDamaged' || ev.type === 'playerKO') {
      this.hud.flashScreen('rgba(230, 57, 70, 0.42)');
    } else if (ev.type === 'perfectDodge') {
      this.hud.flashScreen('rgba(6, 214, 160, 0.24)');
    }

    if (ev.type === 'oppKO' || ev.type === 'playerKO') {
      this.koEndTimer = 1.45;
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

  updateFight(dt) {
    // Giai đoạn đếm mở đầu hiệp đấu
    if (this.roundIntroTimer > 0) {
      this.roundIntroTimer = Math.max(0, this.roundIntroTimer - dt);
      if (this.roundIntroTimer <= 0) {
        this.opponentAI.setEnabled(true);
      }
    }

    // Chờ animation K.O. diễn xong rồi mở bảng Kết quả
    if (this.combatSystem.matchEnded) {
      this.koEndTimer -= dt;
      if (this.koEndTimer <= 0) {
        const playerWon = this.combatSystem.winner === 'player';
        this.finishMatch(playerWon, playerWon ? 'K.O. ĐỐI THỦ!' : 'BẠN BỊ K.O.!');
      }
      return;
    }

    // Đếm ngược đồng hồ hiệp đấu
    if (this.roundIntroTimer <= 0) {
      this.roundTimeLeft -= dt;
      if (this.roundTimeLeft <= 0) {
        if (this.round < this.maxRounds) {
          this.beginRound(this.round + 1);
          return;
        }
        // Hết hiệp cuối: tính điểm theo % máu còn lại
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
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.state !== 'paused') {
        this.arena.update(dt);

        if (this.state === 'fight') {
          this.boxingCtrl.update(dt);
          this.opponentAI.update(dt);
          this.opponent.update(dt);
          this.cameraCtrl.setLookTarget(this.opponent.root.position.x, this.opponent.root.position.z);
          this.cameraCtrl.update(dt);
          this.playerArms.update(dt);
          this.combatSystem.update(dt);
          this.updateFight(dt);
          this.syncHud();
        } else {
          // Màn hình Menu/Select vẫn giữ võ đài và nhân vật sống động phía sau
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
