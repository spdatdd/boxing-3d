import * as THREE from 'three';

export class CameraController {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 100);
    this.camera.rotation.order = 'YXZ';
    this.baseY = 1.65;
    this.baseZ = 1.45;
    this.camera.position.set(0, this.baseY, this.baseZ);

    this.dodgeDir = 0;
    this.dodgeTimer = 0;
    this.dodgeDuration = 0.36;

    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;

    this.targetYaw = 0;
    this.isKnockedOut = false;
    this.koProgress = 0;

    this.resize(window.innerWidth, window.innerHeight);
  }

  resize(width, height) {
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? Math.min(82, 60 / Math.pow(aspect, 0.42)) : 60;
    this.camera.updateProjectionMatrix();
  }

  setLookTarget(targetX, targetZ) {
    if (this.isKnockedOut) return;
    const dx = targetX;
    const dz = this.baseZ - targetZ;
    if (dz <= 0.1) return;
    const yaw = -Math.atan2(dx, dz);
    this.targetYaw = THREE.MathUtils.clamp(yaw, -0.55, 0.55);
  }

  triggerDodge(dir) {
    if (this.isKnockedOut) return;
    this.dodgeDir = dir;
    this.dodgeTimer = this.dodgeDuration;
  }

  triggerShake(intensity = 0.04, duration = 0.14) {
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
    this.shakeTime = duration;
  }

  triggerKnockout() {
    this.isKnockedOut = true;
    this.koProgress = 0;
    this.triggerShake(0.08, 0.25);
  }

  reset() {
    this.isKnockedOut = false;
    this.koProgress = 0;
    this.dodgeDir = 0;
    this.dodgeTimer = 0;
    this.targetYaw = 0;
    this.camera.position.set(0, this.baseY, this.baseZ);
    this.camera.rotation.set(0, 0, 0);
  }

  update(dt) {
    let targetX = 0;
    let targetY = this.baseY;
    let targetRotZ = 0;
    let targetRotX = 0;

    if (this.isKnockedOut) {
      this.koProgress = Math.min(1, this.koProgress + dt * 1.15);
      const t = 1 - Math.pow(1 - this.koProgress, 3);
      targetY = THREE.MathUtils.lerp(this.baseY, 0.45, t);
      targetRotZ = THREE.MathUtils.lerp(0, 0.62, t);
      targetRotX = Math.sin(this.koProgress * Math.PI * 1.5) * 0.22;
    } else if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      const p = 1 - this.dodgeTimer / this.dodgeDuration;
      const curve = Math.sin(p * Math.PI);
      targetX = this.dodgeDir * 0.42 * curve;
      targetY = this.baseY - 0.1 * curve;
      targetRotZ = -this.dodgeDir * 0.16 * curve;
    }

    const smooth = Math.min(1, dt * 16);
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetX, smooth);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetY, smooth);
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, this.baseZ, smooth);
    this.camera.rotation.y = THREE.MathUtils.lerp(this.camera.rotation.y, this.targetYaw, Math.min(1, dt * 8));
    this.camera.rotation.z = THREE.MathUtils.lerp(this.camera.rotation.z, targetRotZ, smooth);
    this.camera.rotation.x = THREE.MathUtils.lerp(this.camera.rotation.x, targetRotX, smooth);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime / this.shakeDuration;
      const power = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * 2 * power;
      this.camera.position.y += (Math.random() - 0.5) * 2 * power;
    }
  }
}
