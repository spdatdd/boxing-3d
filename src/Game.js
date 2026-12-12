import { SceneManager } from './SceneManager.js';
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
