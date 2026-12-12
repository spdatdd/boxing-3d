import { SceneManager } from './SceneManager.js';
import { CameraController } from './CameraController.js';
import { PlayerArms } from './PlayerArms.js';
import { Arena } from './Arena.js';
import { Opponent } from './Opponent.js';

export class Game {
  constructor(canvas) {
    this.sceneManager = new SceneManager(canvas);
    this.cameraCtrl = new CameraController();
    this.sceneManager.scene.add(this.cameraCtrl.camera);

    this.arena = new Arena(this.sceneManager);
    this.opponent = new Opponent(this.sceneManager, 'ironJaw');
    this.playerArms = new PlayerArms(this.sceneManager, this.cameraCtrl.camera);

    this.testAttackTypes = ['jab', 'cross', 'hook', 'uppercut'];
    this.testAttackIdx = 0;
    this.lastTime = 0;

    this.bindEvents();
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
      if (k === 'j') this.triggerPunch('jab');
      else if (k === 'k') this.triggerPunch('cross');
      else if (k === 'u') this.triggerPunch('hook');
      else if (k === 'i') this.triggerPunch('uppercut');
      else if (e.code === 'Space') { e.preventDefault(); this.playerArms.setBlock(true); }
      else if (k === 'a') this.triggerDodge(-1);
      else if (k === 'd') this.triggerDodge(1);
      else if (k === 'r') this.resetDemo();
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.playerArms.setBlock(false);
    });

    document.querySelectorAll('#debug-bar button').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();

        // Nút test người chơi
        if (btn.dataset.color) this.playerArms.setGloveColor(btn.dataset.color);
        if (btn.dataset.action === 'hit') {
          this.playerArms.triggerHit();
          this.cameraCtrl.triggerShake(0.05, 0.16);
        }
        if (btn.dataset.action === 'ko') {
          if (this.cameraCtrl.isKnockedOut) this.resetDemo();
          else {
            this.playerArms.triggerKnockout();
            this.cameraCtrl.triggerKnockout();
          }
        }

        // Nút test ngoại hình và animation đối thủ (GĐ3)
        if (btn.dataset.oppPreset) {
          this.opponent.applyPreset(btn.dataset.oppPreset);
        }
        if (btn.dataset.oppAct) {
          this.handleOpponentTest(btn.dataset.oppAct);
        }
      });
    });

    document.querySelectorAll('#touch-test-ui button').forEach((btn) => {
      const act = btn.dataset.action;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (act === 'block') this.playerArms.setBlock(true);
        else if (act === 'dodgeLeft') this.triggerDodge(-1);
        else if (act === 'dodgeRight') this.triggerDodge(1);
        else this.triggerPunch(act);
      });
      if (act === 'block') {
        btn.addEventListener('pointerup', () => this.playerArms.setBlock(false));
        btn.addEventListener('pointercancel', () => this.playerArms.setBlock(false));
      }
    });
  }

  handleOpponentTest(act) {
    if (act === 'attack') {
      const type = this.testAttackTypes[this.testAttackIdx % this.testAttackTypes.length];
      this.testAttackIdx++;
      this.opponent.triggerAttack(type, () => {
        this.cameraCtrl.triggerShake(0.03, 0.12);
      });
    } else if (act === 'block') {
      this.opponent.setBlock(true, 0.9);
    } else if (act === 'dodge') {
      this.opponent.triggerDodge(Math.random() < 0.5 ? -1 : 1);
    } else if (act === 'hit') {
      this.opponent.triggerHit(Math.random() < 0.5 ? -1 : 1);
    } else if (act === 'stun') {
      this.opponent.triggerStun(1.8);
    } else if (act === 'ko') {
      if (this.opponent.state === 'knockdown' || this.opponent.state === 'ko') {
        this.opponent.triggerGetUp();
      } else {
        this.opponent.triggerKnockdown(false);
      }
    }
  }

  triggerPunch(type) {
    const shakePower = { jab: 0.015, cross: 0.024, hook: 0.028, uppercut: 0.032 };
    this.playerArms.punch(type, () => {
      this.cameraCtrl.triggerShake(shakePower[type], 0.1);
    });
  }

  triggerDodge(dir) {
    this.cameraCtrl.triggerDodge(dir);
    this.playerArms.triggerDodge(dir);
  }

  resetDemo() {
    this.cameraCtrl.reset();
    this.playerArms.reset();
    this.opponent.setIdle();
  }

  start() {
    this.lastTime = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.arena.update(dt);
      this.opponent.update(dt);
      this.cameraCtrl.update(dt);
      this.playerArms.update(dt);
      this.sceneManager.render(this.cameraCtrl.camera);
    };
    requestAnimationFrame(loop);
  }
}
