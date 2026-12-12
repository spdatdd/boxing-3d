export class HUD {
  constructor(callbacks) {
    this.cb = callbacks || {};

    this.screens = {
      menu: document.getElementById('screen-menu'),
      select: document.getElementById('screen-select'),
      pause: document.getElementById('screen-pause'),
      result: document.getElementById('screen-result'),
      settings: document.getElementById('screen-settings')
    };

    this.fightHud = document.getElementById('fight-hud');
    this.floatingLayer = document.getElementById('floating-layer');
    this.screenFlash = document.getElementById('screen-flash');
    this.stateVignette = document.getElementById('state-vignette');
    this.roundBanner = document.getElementById('round-banner');
    this.roundBannerTitle = document.getElementById('round-banner-title');
    this.roundBannerSub = document.getElementById('round-banner-sub');

    this.els = {
      menuBest: document.getElementById('menu-best-score'),
      hudBest: document.getElementById('hud-best'),
      hudLadder: document.getElementById('hud-ladder'),
      selectHeading: document.getElementById('select-heading'),
      freeOppSection: document.getElementById('free-opp-section'),
      ladderPreviewSection: document.getElementById('ladder-preview-section'),
      pHpFill: document.getElementById('p-hp-fill'),
      pHpVal: document.getElementById('p-hp-val'),
      pStFill: document.getElementById('p-st-fill'),
      oHpFill: document.getElementById('o-hp-fill'),
      oHpVal: document.getElementById('o-hp-val'),
      oName: document.getElementById('o-name'),
      oStunFill: document.getElementById('o-stun-fill'),
      round: document.getElementById('hud-round'),
      timer: document.getElementById('hud-timer'),
      score: document.getElementById('hud-score'),
      comboBadge: document.getElementById('combo-badge'),
      comboCount: document.getElementById('combo-count'),
      newRecordPill: document.getElementById('new-record-pill'),
      btnResultNext: document.getElementById('btn-result-next'),
      resBadge: document.getElementById('result-badge'),
      resTitle: document.getElementById('result-title'),
      resScore: document.getElementById('res-score'),
      resCombo: document.getElementById('res-combo'),
      resBest: document.getElementById('res-best'),
      setSfx: document.getElementById('set-sfx'),
      setBgm: document.getElementById('set-bgm'),
      setQuality: document.getElementById('set-quality'),
      setShadows: document.getElementById('set-shadows'),
      setTouch: document.getElementById('set-touch'),
      setTouchPos: document.getElementById('set-touch-pos'),
      setTouchOpacity: document.getElementById('set-touch-opacity')
    };

    this.flashTimeout = null;
    this.vignetteTimeout = null;
    this.bannerTimeout = null;
    this.bindMenuEvents();
  }

  bindClick(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }

  bindMenuEvents() {
    this.bindClick('btn-menu-ladder', () => this.cb.onOpenSelect?.('ladder'));
    this.bindClick('btn-menu-play', () => this.cb.onOpenSelect?.('free'));
    this.bindClick('btn-menu-settings', () => this.cb.onOpenSettings?.('menu'));

    this.bindClick('btn-select-back', () => this.cb.onOpenMenu?.());
    this.bindClick('btn-select-fight', () => this.cb.onStartFight?.());

    this.bindClick('btn-pause', () => this.cb.onTogglePause?.());
    this.bindClick('btn-pause-resume', () => this.cb.onTogglePause?.());
    this.bindClick('btn-pause-restart', () => this.cb.onRestartFight?.());
    this.bindClick('btn-pause-settings', () => this.cb.onOpenSettings?.('pause'));
    this.bindClick('btn-pause-menu', () => this.cb.onOpenMenu?.());

    this.bindClick('btn-result-next', () => this.cb.onNextLadderOpponent?.());
    this.bindClick('btn-result-rematch', () => this.cb.onRestartFight?.());
    this.bindClick('btn-result-select', () => this.cb.onOpenSelect?.());
    this.bindClick('btn-result-menu', () => this.cb.onOpenMenu?.());

    this.bindClick('btn-settings-close', () => this.cb.onCloseSettings?.());

    const gloveBtns = document.querySelectorAll('#glove-picker .swatch-btn');
    gloveBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        gloveBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onSelectGlove?.(btn.dataset.glove);
      });
    });

    const oppBtns = document.querySelectorAll('#opponent-picker .opp-card');
    oppBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        oppBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onSelectOpponent?.(btn.dataset.opp);
      });
    });

    if (this.els.setSfx) {
      this.els.setSfx.addEventListener('change', (e) => {
        this.cb.onChangeSfx?.(e.target.checked);
      });
    }
    if (this.els.setBgm) {
      this.els.setBgm.addEventListener('change', (e) => {
        this.cb.onChangeBgm?.(e.target.checked);
      });
    }
    if (this.els.setQuality) {
      this.els.setQuality.addEventListener('change', (e) => {
        this.cb.onChangeQuality?.(e.target.value);
      });
    }
    if (this.els.setShadows) {
      this.els.setShadows.addEventListener('change', (e) => {
        this.cb.onChangeShadows?.(e.target.checked);
      });
    }
    if (this.els.setTouch) {
      this.els.setTouch.addEventListener('change', (e) => {
        this.cb.onChangeTouchMode?.(e.target.value);
      });
    }
    if (this.els.setTouchPos) {
      this.els.setTouchPos.addEventListener('change', (e) => {
        this.cb.onChangeTouchPos?.(e.target.value);
      });
    }
    if (this.els.setTouchOpacity) {
      this.els.setTouchOpacity.addEventListener('change', (e) => {
        this.cb.onChangeTouchOpacity?.(Number.parseFloat(e.target.value));
      });
    }
  }

  configureSelectMode(mode) {
    const isLadder = mode === 'ladder';
    if (this.els.selectHeading) {
      this.els.selectHeading.textContent = isLadder ? 'ARCADE LADDER (6 TRẬN)' : 'CHỌN TRẬN ĐẤU';
    }
    if (this.els.freeOppSection) {
      this.els.freeOppSection.classList.toggle('hidden', isLadder);
    }
    if (this.els.ladderPreviewSection) {
      this.els.ladderPreviewSection.classList.toggle('hidden', !isLadder);
    }
  }

  setBestScore(best) {
    const text = String(best || 0);
    if (this.els.menuBest) this.els.menuBest.textContent = text;
    if (this.els.hudBest) this.els.hudBest.textContent = text;
    if (this.els.resBest) this.els.resBest.textContent = text;
  }

  hideAllScreens() {
    Object.values(this.screens).forEach((s) => {
      if (s) s.classList.add('hidden');
    });
  }

  showScreen(name) {
    this.hideAllScreens();
    if (name && this.screens[name]) {
      this.screens[name].classList.remove('hidden');
    }
    if (this.fightHud) {
      const showHud = name === null || name === 'pause';
      this.fightHud.classList.toggle('hidden', !showHud);
    }
    if (name !== null) {
      this.setStateVignette(null, 0);
    }
  }

  // Viền trạng thái màn hình: 'low-hp' (duy trì khi máu thấp) | 'stun' | 'counter' (chớp ngắn)
  setStateVignette(mode, durationMs = 420) {
    if (!this.stateVignette) return;
    clearTimeout(this.vignetteTimeout);
    this.stateVignette.className = mode || '';

    if (mode && durationMs > 0) {
      this.vignetteTimeout = setTimeout(() => {
        if (this.stateVignette && this.stateVignette.className === mode) {
          this.stateVignette.className = '';
        }
      }, durationMs);
    }
  }

  showResult(isVictory, reasonTitle, stats) {
    this.showScreen('result');
    if (this.els.resBadge) {
      this.els.resBadge.textContent = isVictory ? 'CHIẾN THẮNG!' : 'THẤT BẠI!';
      this.els.resBadge.className = 'result-badge ' + (isVictory ? 'victory' : 'defeat');
    }
    if (this.els.resTitle) this.els.resTitle.textContent = reasonTitle;
    if (this.els.resScore) this.els.resScore.textContent = String(stats.score || 0);
    if (this.els.resCombo) this.els.resCombo.textContent = 'x' + String(stats.maxCombo || 0);
    if (this.els.resBest) this.els.resBest.textContent = String(stats.bestScore || 0);
    if (this.els.newRecordPill) {
      this.els.newRecordPill.classList.toggle('hidden', !stats.isNewRecord);
    }
    if (this.els.btnResultNext) {
      this.els.btnResultNext.classList.toggle('hidden', !stats.canAdvanceLadder);
    }
  }

  showRoundBanner(title, subtitle, durationMs = 1350) {
    if (!this.roundBanner) return;
    if (this.roundBannerTitle) this.roundBannerTitle.textContent = title;
    if (this.roundBannerSub) this.roundBannerSub.textContent = subtitle;
    this.roundBanner.classList.remove('hidden');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => {
      if (this.roundBanner) this.roundBanner.classList.add('hidden');
    }, durationMs);
  }

  formatTime(sec) {
    const clamped = Math.max(0, Math.ceil(sec));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  updateFightHud(data) {
    const pHpPct = (data.playerHp / data.playerMaxHp) * 100;
    const pStPct = (data.playerStamina / data.playerMaxStamina) * 100;
    const oHpPct = (data.oppHp / data.oppMaxHp) * 100;
    const oStunPct = (data.oppStun / data.oppMaxStun) * 100;

    if (this.els.pHpFill) this.els.pHpFill.style.width = pHpPct + '%';
    if (this.els.pHpVal) this.els.pHpVal.textContent = String(Math.ceil(data.playerHp));
    if (this.els.pStFill) this.els.pStFill.style.width = pStPct + '%';

    if (this.els.oHpFill) this.els.oHpFill.style.width = oHpPct + '%';
    if (this.els.oHpVal) this.els.oHpVal.textContent = String(Math.ceil(data.oppHp));
    if (this.els.oName) this.els.oName.textContent = data.oppName;
    if (this.els.oStunFill) this.els.oStunFill.style.width = oStunPct + '%';

    if (this.els.round) this.els.round.textContent = 'HIỆP ' + data.round + '/' + data.maxRounds;
    if (this.els.timer) this.els.timer.textContent = this.formatTime(data.timeLeft);
    if (this.els.score) this.els.score.textContent = String(data.score);
    if (this.els.hudBest) this.els.hudBest.textContent = String(data.bestScore || 0);

    if (this.els.hudLadder) {
      this.els.hudLadder.classList.toggle('hidden', !data.isLadder);
      if (data.isLadder) {
        this.els.hudLadder.textContent = 'LADDER ' + data.ladderIndex + '/' + data.ladderTotal;
      }
    }

    if (this.els.comboBadge && this.els.comboCount) {
      if (data.combo >= 2) {
        this.els.comboBadge.classList.remove('hidden');
        this.els.comboCount.textContent = 'x' + data.combo;
      } else {
        this.els.comboBadge.classList.add('hidden');
      }
    }

    // Viền cảnh báo khi máu người chơi xuống thấp (<= 30%)
    if (this.stateVignette && data.playerHp > 0 && pHpPct <= 30) {
      if (this.stateVignette.className === '') {
        this.stateVignette.className = 'low-hp';
      }
    } else if (this.stateVignette && this.stateVignette.className === 'low-hp') {
      this.stateVignette.className = '';
    }
  }

  spawnFloatingText(text, extraClass = '') {
    if (!this.floatingLayer || !text) return;
    const el = document.createElement('div');
    el.className = 'float-text ' + extraClass;
    el.textContent = text;
    el.style.left = (43 + Math.random() * 14) + '%';
    el.style.top = (34 + Math.random() * 12) + '%';
    this.floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), 750);
  }

  flashScreen(rgbaColor) {
    if (!this.screenFlash) return;
    this.screenFlash.style.background = rgbaColor;
    this.screenFlash.style.opacity = '1';
    clearTimeout(this.flashTimeout);
    this.flashTimeout = setTimeout(() => {
      if (this.screenFlash) this.screenFlash.style.opacity = '0';
    }, 115);
  }
}
