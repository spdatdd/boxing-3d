export class MobileControls {
  constructor(handlers) {
    this.handlers = handlers || {};
    this.container = document.getElementById('mobile-controls');
    this.mode = 'auto'; // 'auto' | 'show' | 'hide'
    this.fightActive = false;

    this.activePointers = new Map();
    this.blockPointers = new Set();

    this.bindButtons();
  }

  isTouchDevice() {
    return (
      'ontouchstart' in window ||
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }

  setMode(mode) {
    this.mode = mode;
    this.refreshVisibility();
  }

  // Đổi bố cục nút: 'default' (cụm 2 góc dưới) hoặc 'wide' (đẩy ra 2 mép trái/phải)
  setLayoutPosition(pos) {
    if (!this.container) return;
    this.container.classList.toggle('wide-layout', pos === 'wide');
  }

  setOpacity(opacityValue) {
    if (!this.container) return;
    this.container.style.setProperty('--touch-opacity', String(opacityValue));
  }

  setFightActive(active) {
    this.fightActive = active;
    if (!active) {
      this.releaseAll();
    }
    this.refreshVisibility();
  }

  refreshVisibility() {
    if (!this.container) return;
    let visible = false;
    if (this.fightActive) {
      if (this.mode === 'show') visible = true;
      else if (this.mode === 'auto') visible = this.isTouchDevice() || window.innerWidth <= 1024;
    }
    this.container.classList.toggle('hidden', !visible);
  }

  triggerHaptic(ms) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  bindButtons() {
    if (!this.container) return;

    this.container.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    this.container.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

    const buttons = this.container.querySelectorAll('button[data-action]');
    buttons.forEach((btn) => {
      const action = btn.dataset.action;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!this.fightActive) return;

        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        btn.classList.add('pressed');
        this.activePointers.set(e.pointerId, { btn, action });
        this.triggerHaptic(14);

        if (action === 'block') {
          this.blockPointers.add(e.pointerId);
          this.handlers.onBlock?.(true);
        } else if (action === 'dodgeLeft') {
          this.handlers.onDodge?.(-1);
        } else if (action === 'dodgeRight') {
          this.handlers.onDodge?.(1);
        } else {
          this.handlers.onPunch?.(action);
        }
      });

      const releasePointer = (e) => {
        const entry = this.activePointers.get(e.pointerId);
        if (!entry) return;
        entry.btn.classList.remove('pressed');
        this.activePointers.delete(e.pointerId);

        if (entry.action === 'block') {
          this.blockPointers.delete(e.pointerId);
          if (this.blockPointers.size === 0) {
            this.handlers.onBlock?.(false);
          }
        }
      };

      btn.addEventListener('pointerup', releasePointer);
      btn.addEventListener('pointercancel', releasePointer);
      btn.addEventListener('lostpointercapture', releasePointer);
    });
  }

  releaseAll() {
    this.activePointers.forEach((entry) => {
      entry.btn.classList.remove('pressed');
    });
    this.activePointers.clear();
    if (this.blockPointers.size > 0) {
      this.blockPointers.clear();
      this.handlers.onBlock?.(false);
    }
  }
}
