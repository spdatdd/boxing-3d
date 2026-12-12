import * as THREE from 'three';

export class SceneManager {
  constructor(canvas) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1428);
    this.scene.fog = new THREE.Fog(0x0f1428, 16, 36);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Texture 3 dải màu tạo Cel-Shading rõ nét
    this.toonGradient = this.createToonGradient();
    this.setupLights();
    this.setQuality('medium');
  }

  createToonGradient() {
    const data = new Uint8Array([
      85, 85, 85, 255,
      175, 175, 175, 255,
      255, 255, 255, 255
    ]);
    const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  setupLights() {
    const ambient = new THREE.AmbientLight(0xdbe8ff, 0.85);
    this.scene.add(ambient);

    this.keyLight = new THREE.DirectionalLight(0xfff5e0, 1.55);
    this.keyLight.position.set(3.5, 9, 4.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 22;
    const d = 5.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0x5ec8ff, 0.7);
    rimLight.position.set(-5, 5, -6);
    this.scene.add(rimLight);
  }

  // Điều chỉnh chất lượng đồ họa theo cấu hình máy
  setQuality(level) {
    const dpr = window.devicePixelRatio || 1;
    if (level === 'low') {
      this.renderer.setPixelRatio(Math.min(dpr, 1));
    } else if (level === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
    }
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  setShadowsEnabled(enabled) {
    this.renderer.shadowMap.enabled = enabled;
    if (this.keyLight) {
      this.keyLight.castShadow = enabled;
    }
    this.scene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        obj.material.needsUpdate = true;
      }
    });
  }

  createToonMaterial(hexColor) {
    return new THREE.MeshToonMaterial({
      color: hexColor,
      gradientMap: this.toonGradient
    });
  }

  createOutlinedMesh(geometry, hexColor, outlineScale = 1.07) {
    const group = new THREE.Group();
    const mainMesh = new THREE.Mesh(geometry, this.createToonMaterial(hexColor));
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;

    const outlineMat = new THREE.MeshBasicMaterial({
      color: 0x111111,
      side: THREE.BackSide
    });
    const outlineMesh = new THREE.Mesh(geometry, outlineMat);
    outlineMesh.scale.setScalar(outlineScale);

    group.add(mainMesh, outlineMesh);
    group.userData.mainMesh = mainMesh;
    return group;
  }

  resize(width, height) {
    this.renderer.setSize(width, height);
  }

  render(camera) {
    this.renderer.render(this.scene, camera);
  }
}
