export const Easing = {
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
};

export function lerpPose(a, b, t) {
  const result = {};
  for (const key in a) {
    result[key] = a[key] + (b[key] - a[key]) * t;
  }
  return result;
}

export class AnimationController {
  constructor() {
    this.activeTrack = { left: null, right: null };
  }

  play(side, config) {
    this.activeTrack[side] = {
      ...config,
      elapsed: 0,
      progress: 0,
      peakFired: false,
      hasHit: false
    };
  }

  isBusy(side) {
    return this.activeTrack[side] !== null;
  }

  getTrack(side) {
    return this.activeTrack[side];
  }

  isStrikeWindow(side) {
    const t = this.activeTrack[side];
    return Boolean(t && !t.hasHit && t.progress >= 0.28 && t.progress <= 0.56);
  }

  markHit(side) {
    if (this.activeTrack[side]) {
      this.activeTrack[side].hasHit = true;
    }
  }

  clearAll() {
    this.activeTrack.left = null;
    this.activeTrack.right = null;
  }

  updateSide(side, dt, guardPose) {
    const track = this.activeTrack[side];
    if (!track) return null;

    track.elapsed += dt;
    const p = Math.min(1, track.elapsed / track.duration);
    track.progress = p;

    let pose;
    if (p < 0.22) {
      const t = Easing.inOutCubic(p / 0.22);
      pose = lerpPose(guardPose, track.windup, t);
    } else if (p < 0.48) {
      const t = Easing.outCubic((p - 0.22) / 0.26);
      pose = lerpPose(track.windup, track.strike, t);
      if (!track.peakFired && p >= 0.4) {
        track.peakFired = true;
        track.onPeak?.();
      }
    } else {
      const t = Easing.inOutCubic((p - 0.48) / 0.52);
      pose = lerpPose(track.strike, guardPose, t);
    }

    if (p >= 1) {
      this.activeTrack[side] = null;
    }
    return pose;
  }
}
