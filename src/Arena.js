import * as THREE from 'three';

export class Arena {
  constructor(sceneManager) {
    this.sm = sceneManager;
    this.scene = sceneManager.scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.ringSize = 6.4;
    this.halfRing = this.ringSize / 2;
    this.time = 0;

    // Dữ liệu animation khán giả InstancedMesh
    this.crowdData = [];
    this.dummy = new THREE.Object3D();

    this.buildPlatformAndMat();
    this.buildCornersAndRopes();
    this.buildStadiumAndStands();
    this.buildOverheadLights();
    this.buildAudience();
  }

  createRingMatTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Nền thảm xanh dương bão hòa phong cách arcade
    ctx.fillStyle = '#1f5fa8';
    ctx.fillRect(0, 0, 512, 512);

    // Viền ngoài đỏ + trắng tương phản cao
    ctx.strokeStyle = '#e63946';
    ctx.lineWidth = 28;
    ctx.strokeRect(22, 22, 468, 468);

    ctx.strokeStyle = '#f8f9fa';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 428, 428);

    // Vòng tròn trung tâm
    ctx.beginPath();
    ctx.arc(256, 256, 108, 0, Math.PI * 2);
    ctx.fillStyle = '#174882';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffd166';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 256, 86, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Họa tiết chữ & ngôi sao arcade giữa sàn
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARCADE', 256, 240);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText('BOXING', 256, 274);

    // Logo quảng cáo giả lập 2 bên thảm
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('★ KNOCKOUT CLUB ★', 256, 92);
    ctx.fillText('★ KNOCKOUT CLUB ★', 256, 420);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  buildPlatformAndMat() {
    // Bục võ đài nâng cao 0.85m, mặt trên tại y = 0
    const baseHeight = 0.85;
    const baseGeo = new THREE.BoxGeometry(this.ringSize + 0.3, baseHeight, this.ringSize + 0.3);
    const baseMesh = this.sm.createOutlinedMesh(baseGeo, 0x16213e, 1.015);
    baseMesh.position.y = -baseHeight / 2;
    this.root.add(baseMesh);

    // Dải băng đỏ trang trí quanh thành bục
    const trimGeo = new THREE.BoxGeometry(this.ringSize + 0.34, 0.14, this.ringSize + 0.34);
    const trimMesh = new THREE.Mesh(trimGeo, this.sm.createToonMaterial(0xe63946));
    trimMesh.position.y = -0.12;
    this.root.add(trimMesh);

    // Mặt thảm boxing có họa tiết & logo
    const matGeo = new THREE.PlaneGeometry(this.ringSize, this.ringSize);
    matGeo.rotateX(-Math.PI / 2);
    const matMaterial = new THREE.MeshToonMaterial({
      map: this.createRingMatTexture(),
      gradientMap: this.sm.toonGradient
    });
    const matMesh = new THREE.Mesh(matGeo, matMaterial);
    matMesh.position.y = 0.003;
    matMesh.receiveShadow = true;
    this.root.add(matMesh);
  }

  buildCornersAndRopes() {
    const cornerOffset = this.halfRing - 0.08;
    const corners = [
      { x: -cornerOffset, z: -cornerOffset, color: 0xe63946 }, // Góc đỏ đối diện trái
      { x: cornerOffset, z: cornerOffset, color: 0x1d70ff },   // Góc xanh người chơi
      { x: cornerOffset, z: -cornerOffset, color: 0xf8f9fa },  // Góc trắng
      { x: -cornerOffset, z: cornerOffset, color: 0xf8f9fa }   // Góc trắng
    ];

    const postGeo = new THREE.CylinderGeometry(0.065, 0.065, 1.62, 8);
    const padGeo = new THREE.BoxGeometry(0.24, 1.24, 0.24);

    corners.forEach((c) => {
      // Cột góc kim loại
      const post = this.sm.createOutlinedMesh(postGeo, 0xadb5bd, 1.08);
      post.position.set(c.x, 0.81, c.z);
      this.root.add(post);

      // Đệm bảo vệ góc võ đài
      const pad = this.sm.createOutlinedMesh(padGeo, c.color, 1.07);
      pad.position.set(c.x * 0.96, 0.78, c.z * 0.96);
      pad.lookAt(0, 0.78, 0);
      this.root.add(pad);
    });

    // 4 tầng dây đài bao quanh 4 cạnh
    const ropeHeights = [0.38, 0.72, 1.06, 1.4];
    const ropeColors = [0xe63946, 0xf8f9fa, 0x1d70ff, 0xf8f9fa];
    const ropeSpan = cornerOffset * 2;
    const ropeGeo = new THREE.CylinderGeometry(0.024, 0.024, ropeSpan, 6);

    ropeHeights.forEach((y, idx) => {
      const color = ropeColors[idx];

      // 2 dây chạy theo trục X (trước & sau)
      [-cornerOffset, cornerOffset].forEach((zPos) => {
        const g = ropeGeo.clone();
        g.rotateZ(Math.PI / 2);
        const rope = this.sm.createOutlinedMesh(g, color, 1.15);
        rope.position.set(0, y, zPos);
        this.root.add(rope);
      });

      // 2 dây chạy theo trục Z (trái & phải)
      [-cornerOffset, cornerOffset].forEach((xPos) => {
        const g = ropeGeo.clone();
        g.rotateX(Math.PI / 2);
        const rope = this.sm.createOutlinedMesh(g, color, 1.15);
        rope.position.set(xPos, y, 0);
        this.root.add(rope);
      });
    });

    // Dây đai giữ khoảng cách ở chính giữa 4 cạnh
    const strapGeo = new THREE.BoxGeometry(0.05, 1.1, 0.05);
    [
      [0, 0.88, -cornerOffset],
      [0, 0.88, cornerOffset],
      [-cornerOffset, 0.88, 0],
      [cornerOffset, 0.88, 0]
    ].forEach(([x, y, z]) => {
      const strap = new THREE.Mesh(strapGeo, this.sm.createToonMaterial(0x111111));
      strap.position.set(x, y, z);
      this.root.add(strap);
    });
  }

  buildStadiumAndStands() {
    // Sàn nhà thi đấu rộng
    const arenaFloorGeo = new THREE.PlaneGeometry(42, 42);
    arenaFloorGeo.rotateX(-Math.PI / 2);
    const arenaFloor = new THREE.Mesh(arenaFloorGeo, this.sm.createToonMaterial(0x12172b));
    arenaFloor.position.y = -0.85;
    this.root.add(arenaFloor);

    // Khán đài bậc thang 4 cấp bao quanh 4 phía
    const tierCount = 4;
    for (let t = 0; t < tierCount; t++) {
      const dist = 5.6 + t * 1.45;
      const height = 0.7 + t * 0.65;
      const length = (dist + 1.2) * 2;
      const stepColor = t % 2 === 0 ? 0x222c4c : 0x1b233d;

      const longBox = new THREE.BoxGeometry(length, height, 1.4);
      const sideBox = new THREE.BoxGeometry(1.4, height, length - 2.8);

      // Phía trước (-Z) và sau (+Z)
      [-dist, dist].forEach((z) => {
        const m = new THREE.Mesh(longBox, this.sm.createToonMaterial(stepColor));
        m.position.set(0, -0.85 + height / 2, z);
        this.root.add(m);
      });

      // Phía trái (-X) và phải (+X)
      [-dist, dist].forEach((x) => {
        const m = new THREE.Mesh(sideBox, this.sm.createToonMaterial(stepColor));
        m.position.set(x, -0.85 + height / 2, 0);
        this.root.add(m);
      });
    }

    // Bảng LED quảng cáo arcade chạy quanh tường khán đài
    const bannerMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c });
    const bannerGeo = new THREE.BoxGeometry(18, 0.55, 0.2);
    [
      [0, 3.2, -11.2, 0],
      [0, 3.2, 11.2, 0],
      [-11.2, 3.2, 0, Math.PI / 2],
      [11.2, 3.2, 0, Math.PI / 2]
    ].forEach(([x, y, z, ry]) => {
      const banner = new THREE.Mesh(bannerGeo, bannerMat);
      banner.position.set(x, y, z);
      banner.rotation.y = ry;
      this.root.add(banner);
    });
  }

  buildOverheadLights() {
    const rigY = 4.6;
    const rigSize = 6.2;

    // Khung giàn đèn treo phía trên võ đài
    const barGeoX = new THREE.BoxGeometry(rigSize, 0.16, 0.16);
    const barGeoZ = new THREE.BoxGeometry(0.16, 0.16, rigSize);
    const trussMat = this.sm.createToonMaterial(0x343a40);

    [-rigSize / 2, rigSize / 2].forEach((offset) => {
      const bx = new THREE.Mesh(barGeoX, trussMat);
      bx.position.set(0, rigY, offset);
      const bz = new THREE.Mesh(barGeoZ, trussMat);
      bz.position.set(offset, rigY, 0);
      this.root.add(bx, bz);
    });

    // 4 cụm đèn sân khấu + chùm sáng giả lập nhẹ cho mobile
    const lampGeo = new THREE.CylinderGeometry(0.22, 0.32, 0.34, 8);
    const beamGeo = new THREE.ConeGeometry(2.3, 4.4, 12, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const positions = [
      [-2.4, -2.4],
      [2.4, -2.4],
      [-2.4, 2.4],
      [2.4, 2.4]
    ];

    positions.forEach(([x, z]) => {
      const lamp = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0xfff8d6 }));
      lamp.position.set(x, rigY - 0.18, z);
      lamp.lookAt(0, 0, 0);
      lamp.rotateX(Math.PI / 2);
      this.root.add(lamp);

      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(x * 0.55, rigY - 2.25, z * 0.55);
      beam.lookAt(0, 0, 0);
      beam.rotateX(-Math.PI / 2);
      this.root.add(beam);
    });
  }

  buildAudience() {
    // Tạo danh sách ghế ngồi trên 4 tầng khán đài
    const palette = [0xe63946, 0xffd166, 0x06d6a0, 0x118ab2, 0xf77f00, 0x9b5de5, 0xf8f9fa];

    for (let t = 0; t < 4; t++) {
      const dist = 5.6 + t * 1.45;
      const baseY = -0.85 + (0.7 + t * 0.65);
      const span = dist - 0.8;

      for (let pos = -span; pos <= span; pos += 0.78) {
        const seats = [
          { x: pos, z: -dist, ry: 0 },
          { x: pos, z: dist, ry: Math.PI },
          { x: -dist, z: pos, ry: Math.PI / 2 },
          { x: dist, z: pos, ry: -Math.PI / 2 }
        ];

        seats.forEach((s) => {
          // Bỏ qua ngẫu nhiên 12% ghế để tạo tự nhiên
          if (Math.random() < 0.12) return;
          this.crowdData.push({
            x: s.x + (Math.random() - 0.5) * 0.15,
            y: baseY,
            z: s.z + (Math.random() - 0.5) * 0.15,
            ry: s.ry + (Math.random() - 0.5) * 0.3,
            phase: Math.random() * Math.PI * 2,
            speed: 3.5 + Math.random() * 2.5,
            shirtColor: palette[Math.floor(Math.random() * palette.length)]
          });
        });
      }
    }

    const count = this.crowdData.length;
    const bodyGeo = new THREE.BoxGeometry(0.42, 0.52, 0.28);
    const headGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);

    const bodyMat = new THREE.MeshToonMaterial({ gradientMap: this.sm.toonGradient });
    const headMat = new THREE.MeshToonMaterial({ color: 0xf1b892, gradientMap: this.sm.toonGradient });

    this.bodyInstanced = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
    this.headInstanced = new THREE.InstancedMesh(headGeo, headMat, count);

    const color = new THREE.Color();
    this.crowdData.forEach((c, i) => {
      color.setHex(c.shirtColor);
      this.bodyInstanced.setColorAt(i, color);
    });
    if (this.bodyInstanced.instanceColor) {
      this.bodyInstanced.instanceColor.needsUpdate = true;
    }

    this.root.add(this.bodyInstanced, this.headInstanced);
    this.updateAudienceMatrices();
  }

  updateAudienceMatrices() {
    for (let i = 0; i < this.crowdData.length; i++) {
      const c = this.crowdData[i];
      const bounce = Math.max(0, Math.sin(this.time * c.speed + c.phase)) * 0.09;

      // Thân khán giả
      this.dummy.position.set(c.x, c.y + 0.26 + bounce, c.z);
      this.dummy.rotation.set(0, c.ry, 0);
      this.dummy.updateMatrix();
      this.bodyInstanced.setMatrixAt(i, this.dummy.matrix);

      // Đầu khán giả
      this.dummy.position.set(c.x, c.y + 0.68 + bounce * 1.15, c.z);
      this.dummy.updateMatrix();
      this.headInstanced.setMatrixAt(i, this.dummy.matrix);
    }

    this.bodyInstanced.instanceMatrix.needsUpdate = true;
    this.headInstanced.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    this.time += dt;
    this.updateAudienceMatrices();
  }
}
