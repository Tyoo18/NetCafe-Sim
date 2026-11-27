import * as THREE from "three";
import { GameState } from "../core/GameState";

export type AtmosphereMode = "night" | "dusk" | "day";

export interface WorldCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Ketinggian permukaan lantai/jalan agar kaki player & NPC pas menapak di trotoar
export function getGroundHeight(z: number): number {
  if (z <= 10.0) return 0; // Lantai dalam warnet
  if (z <= 12.4) return 0.04; // Teras depan ruko
  if (z <= 15.2) return 0.12; // Trotoar / Sidewalk
  if (z <= 21.6) return 0; // Jalan aspal
  return 0.12; // Trotoar seberang jalan
}

export class RoomBuilder {
  public floorMesh: THREE.Mesh;
  public opCounterGroup: THREE.Group | undefined;
  public doorSignGroup: THREE.Group;
  public colliders: WorldCollider[] = [];

  private doorSignPivot: THREE.Group;
  private targetSignRotY = 0;
  private signSwingVel = 0;

  private hoverGroup: THREE.Group;
  private hoverMat: THREE.MeshBasicMaterial;
  private arrowMat: THREE.MeshBasicMaterial;

  private neonSignMat!: THREE.MeshBasicMaterial;
  private streetLampBulbMats: THREE.MeshBasicMaterial[] = [];
  private indoorLampMats: THREE.MeshBasicMaterial[] = [];
  private porchLampMats: THREE.MeshBasicMaterial[] = [];
  private indoorLights: THREE.PointLight[] = [];
  private porchLights: THREE.PointLight[] = [];
  private streetLights: THREE.PointLight[] = [];

  constructor(scene: THREE.Scene, state: GameState) {
    const size = state.roomSize;
    const wallHeight = 3.4;
    const half = size / 2;

    // 1. LANTAI KERAMIK PIKSEL 64x64 & GRID INDOOR WARNET (20x20m)
    const floorTex = this.createTileTexture(
      "#2b3344",
      "#333d52",
      "#1d2330",
      10,
    );
    const floorGeo = new THREE.PlaneGeometry(size, size);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshLambertMaterial({ map: floorTex });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    scene.add(this.floorMesh);

    const grid = new THREE.GridHelper(
      size,
      state.gridCount,
      "#475569",
      "#2d3748",
    );
    grid.position.y = 0.01;
    scene.add(grid);

    const ceilingGeo = new THREE.PlaneGeometry(size, size);
    ceilingGeo.rotateX(Math.PI / 2);
    const ceiling = new THREE.Mesh(
      ceilingGeo,
      new THREE.MeshLambertMaterial({ color: "#1b2230" }),
    );
    ceiling.position.y = wallHeight;
    scene.add(ceiling);

    // 6 Lampu TL Plafon Dalam Warnet + Cahaya Merata
    const lampTubeGeo = new THREE.BoxGeometry(1.7, 0.06, 0.18);
    for (const lx of [-5.0, 5.0]) {
      for (const lz of [-5.5, 0.5, 6.2]) {
        const bulbMat = new THREE.MeshBasicMaterial({ color: "#f0f9ff" });
        this.indoorLampMats.push(bulbMat);
        const tube = new THREE.Mesh(lampTubeGeo, bulbMat);
        tube.position.set(lx, wallHeight - 0.04, lz);
        scene.add(tube);
      }
    }

    const indoorCoords: Array<[number, number, number, string, number]> = [
      [-4.8, 3.05, -4.5, "#e0f2fe", 15],
      [4.8, 3.05, -4.5, "#e0f2fe", 15],
      [-4.8, 3.05, 3.8, "#e0f2fe", 15],
      [4.8, 3.05, 3.8, "#e0f2fe", 15],
      [-2.4, 2.75, 8.5, "#fef3c7", 11], // Lampu hangat area Booth OP & Pintu
    ];
    for (const [lx, ly, lz, col, intensity] of indoorCoords) {
      const light = new THREE.PointLight(col, intensity, 22, 1.45);
      light.position.set(lx, ly, lz);
      this.indoorLights.push(light);
      scene.add(light);
    }

    // 2. DINDING BELAKANG, KIRI, & KANAN WARNET
    const wallMat = new THREE.MeshLambertMaterial({ color: "#283142" });
    [
      { w: size, d: 0.22, x: 0, z: -half },
      { w: 0.22, d: size, x: -half, z: 0 },
      { w: 0.22, d: size, x: half, z: 0 },
    ].forEach((w) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w.w, wallHeight, w.d),
        wallMat,
      );
      mesh.position.set(w.x, wallHeight / 2, w.z);
      scene.add(mesh);
    });

    // 3. DINDING DEPAN BERPINTU TERBUKA + KACA ETALASE (z = +10)
    const facadeMat = new THREE.MeshLambertMaterial({ color: "#2b3548" });
    const mullionMat = new THREE.MeshLambertMaterial({ color: "#111827" });
    const glassMat = new THREE.MeshLambertMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });

    const frontLeftWall = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, wallHeight, 0.22),
      facadeMat,
    );
    frontLeftWall.position.set(-7.4, wallHeight / 2, half);

    const winLeftBottom = new THREE.Mesh(
      new THREE.BoxGeometry(4.95, 0.9, 0.22),
      facadeMat,
    );
    winLeftBottom.position.set(-2.325, 0.45, half);
    const winLeftTop = new THREE.Mesh(
      new THREE.BoxGeometry(4.95, 1.05, 0.22),
      facadeMat,
    );
    winLeftTop.position.set(-2.325, 2.875, half);
    const winLeftGlass = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, 1.45, 0.04),
      glassMat,
    );
    winLeftGlass.position.set(-2.325, 1.625, half);
    const winLeftBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.45, 0.12),
      mullionMat,
    );
    winLeftBar.position.set(-2.325, 1.625, half);

    const doorHeader = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.05, 0.22),
      facadeMat,
    );
    doorHeader.position.set(0.95, 2.875, half);
    const doorJambL = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 2.35, 0.24),
      mullionMat,
    );
    doorJambL.position.set(0.19, 1.175, half);
    const doorJambR = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 2.35, 0.24),
      mullionMat,
    );
    doorJambR.position.set(1.71, 1.175, half);

    const openDoorLeaf = new THREE.Group();
    openDoorLeaf.position.set(1.67, 0, half - 0.08);
    openDoorLeaf.rotation.y = 1.35;
    const doorFrameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 2.3, 0.06),
      mullionMat,
    );
    doorFrameMesh.position.set(-0.71, 1.15, 0);
    const doorGlassPane = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 1.95, 0.02),
      glassMat,
    );
    doorGlassPane.position.set(-0.71, 1.22, 0);
    openDoorLeaf.add(doorFrameMesh, doorGlassPane);

    const winRightBottom = new THREE.Mesh(
      new THREE.BoxGeometry(5.65, 0.9, 0.22),
      facadeMat,
    );
    winRightBottom.position.set(4.575, 0.45, half);
    const winRightTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.65, 1.05, 0.22),
      facadeMat,
    );
    winRightTop.position.set(4.575, 2.875, half);
    const winRightGlass = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.45, 0.04),
      glassMat,
    );
    winRightGlass.position.set(4.575, 1.625, half);
    const winRightBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.45, 0.12),
      mullionMat,
    );
    winRightBar.position.set(4.575, 1.625, half);

    const frontRightWall = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, wallHeight, 0.22),
      facadeMat,
    );
    frontRightWall.position.set(8.7, wallHeight / 2, half);

    scene.add(
      frontLeftWall,
      winLeftBottom,
      winLeftTop,
      winLeftGlass,
      winLeftBar,
      doorHeader,
      doorJambL,
      doorJambR,
      openDoorLeaf,
      winRightBottom,
      winRightTop,
      winRightGlass,
      winRightBar,
      frontRightWall,
    );

    // 4. PAPAN GANTUNGAN OPEN / CLOSED DI KACA ETALASE SEBELAH PINTU
    this.doorSignGroup = new THREE.Group();
    this.doorSignGroup.position.set(-0.42, 1.52, half);

    const peg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8),
      new THREE.MeshLambertMaterial({ color: "#e4e4e7" }),
    );
    peg.rotation.x = Math.PI / 2;
    peg.position.set(0, 0.2, 0);
    this.doorSignGroup.add(peg);

    this.doorSignPivot = new THREE.Group();
    this.targetSignRotY = state.isShopOpen ? Math.PI : 0;
    this.doorSignPivot.rotation.y = this.targetSignRotY;

    const cordMat = new THREE.MeshBasicMaterial({ color: "#e7e5e4" });
    const leftCord = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.16, 0.012),
      cordMat,
    );
    leftCord.position.set(-0.11, 0.13, 0);
    leftCord.rotation.z = -0.78;
    const rightCord = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.16, 0.012),
      cordMat,
    );
    rightCord.position.set(0.11, 0.13, 0);
    rightCord.rotation.z = 0.78;

    const boardBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.24, 0.026),
      new THREE.MeshLambertMaterial({ color: "#18181b" }),
    );

    // Saat isShopOpen = false (rotY = 0), sisi z = +0.015 menghadap ke luar jalan (+Z)
    const closedFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.2),
      new THREE.MeshBasicMaterial({
        map: this.createSignTexture("CLOSED / TUTUP", "#ef4444"),
      }),
    );
    closedFace.position.z = 0.015;

    // Saat isShopOpen = true (rotY = Math.PI), sisi z = -0.015 muter menghadap ke luar jalan (+Z)
    const openFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.2),
      new THREE.MeshBasicMaterial({
        map: this.createSignTexture("OPEN / BUKA", "#22c55e"),
      }),
    );
    openFace.position.z = -0.015;
    openFace.rotation.y = Math.PI;

    const signHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.4, 0.34),
      new THREE.MeshBasicMaterial({ visible: false }),
    );

    this.doorSignPivot.add(
      leftCord,
      rightCord,
      boardBody,
      closedFace,
      openFace,
      signHitbox,
    );
    this.doorSignGroup.add(this.doorSignPivot);
    scene.add(this.doorSignGroup);

    // 5. EKSTERIOR RUKO, SIDEWALK BERTINGKAT, BANGKU, TONG SAMPAH & PJU
    this.buildRukoExterior(scene, wallHeight, half);

    // 6. MEJA OP BENTUK L BOOTH
    this.buildOpCounter(scene);

    // 7. PREVIEW KOTAK BUILD
    this.hoverGroup = new THREE.Group();
    this.hoverMat = new THREE.MeshBasicMaterial({
      color: "#22c55e",
      transparent: true,
      opacity: 0.28,
    });
    const baseBox = new THREE.Mesh(
      new THREE.BoxGeometry(state.cellSize * 0.92, 0.05, state.cellSize * 0.92),
      this.hoverMat,
    );
    this.arrowMat = new THREE.MeshBasicMaterial({ color: "#fbbf24" });
    const frontMarker = new THREE.Mesh(
      new THREE.BoxGeometry(state.cellSize * 0.7, 0.07, 0.16),
      this.arrowMat,
    );
    frontMarker.position.set(0, 0.02, -state.cellSize * 0.36);

    this.hoverGroup.add(baseBox, frontMarker);
    this.hoverGroup.visible = false;
    scene.add(this.hoverGroup);

    this.setAtmosphere("night");
  }

  private addCollider(cx: number, cz: number, width: number, depth: number) {
    this.colliders.push({
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: cz - depth / 2,
      maxZ: cz + depth / 2,
    });
  }

  private buildRukoExterior(
    scene: THREE.Scene,
    wallHeight: number,
    half: number,
  ) {
    const extGroup = new THREE.Group();

    // Ruko Tetangga Kiri & Kanan
    const neighborWallMat = new THREE.MeshLambertMaterial({ color: "#273043" });
    const rollingDoorMat = new THREE.MeshLambertMaterial({ color: "#475569" });
    const pillarMat = new THREE.MeshLambertMaterial({ color: "#334155" });

    for (const side of [-1, 1]) {
      const centerX = side * 16;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(12, wallHeight + 0.6, 20),
        neighborWallMat,
      );
      body.position.set(centerX, (wallHeight + 0.6) / 2, 0);

      const shutter = new THREE.Mesh(
        new THREE.BoxGeometry(7.5, 2.5, 0.15),
        rollingDoorMat,
      );
      shutter.position.set(centerX, 1.25, half + 0.02);

      // Pilar pembatas antar unit ruko
      const pillarX = side * 10;
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, wallHeight, 0.4),
        pillarMat,
      );
      pillar.position.set(pillarX, wallHeight / 2, 12.2);
      this.addCollider(pillarX, 12.2, 0.4, 0.4);

      extGroup.add(body, shutter, pillar);
    }

    // Unit Outdoor AC di dinding fasad atas (khas ruko warnet)
    const acMat = new THREE.MeshLambertMaterial({ color: "#cbd5e1" });
    const fanGrillMat = new THREE.MeshBasicMaterial({ color: "#1e293b" });
    for (const acX of [-7.4, 8.7]) {
      const acBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.55, 0.32),
        acMat,
      );
      acBox.position.set(acX, 2.65, half + 0.24);
      const grill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.03, 12),
        fanGrillMat,
      );
      grill.rotation.x = Math.PI / 2;
      grill.position.set(acX - 0.14, 2.65, half + 0.405);
      extGroup.add(acBox, grill);
    }

    // Atap & Kanopi Teras Ruko
    const roofUpper = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.65, 20.2),
      new THREE.MeshLambertMaterial({ color: "#1e2636" }),
    );
    roofUpper.position.set(0, wallHeight + 0.32, 0);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.24, 2.5),
      new THREE.MeshLambertMaterial({ color: "#293447" }),
    );
    canopy.position.set(0, 3.05, 11.2);

    // Lampu Teras di Bawah Kanopi (menerangi depan pintu, kaca etalase & kurir box)
    for (const px of [-4.5, 0.95, 6.2]) {
      const fixture = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.05, 0.22),
        new THREE.MeshLambertMaterial({ color: "#0f172a" }),
      );
      fixture.position.set(px, 2.91, 11.25);

      const bulbMat = new THREE.MeshBasicMaterial({ color: "#fef3c7" });
      this.porchLampMats.push(bulbMat);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.03, 0.14),
        bulbMat,
      );
      bulb.position.set(px, 2.885, 11.25);

      const porchLight = new THREE.PointLight("#fde68a", 14, 15, 1.45);
      porchLight.position.set(px, 2.75, 11.35);
      this.porchLights.push(porchLight);

      extGroup.add(fixture, bulb, porchLight);
    }

    // Papan Neon / Lightbox "TYOS.NET — 24 JAM"
    this.neonSignMat = new THREE.MeshBasicMaterial({
      map: this.createWarnetBannerTexture(),
    });
    const neonFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.76, 0.22),
      new THREE.MeshLambertMaterial({ color: "#09090b" }),
    );
    neonFrame.position.set(0.5, 3.55, 12.35);

    const neonFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.62),
      this.neonSignMat,
    );
    neonFace.position.set(0.5, 3.55, 12.465);

    // --- TERAS DEPAN RUKO (z: 10.0 .. 12.4, top y = 0.04) ---
    const porchTex = this.createTileTexture(
      "#3b4456",
      "#434d61",
      "#272f3d",
      22,
    );
    const porch = new THREE.Mesh(
      new THREE.BoxGeometry(44, 0.04, 2.4),
      new THREE.MeshLambertMaterial({ map: porchTex }),
    );
    porch.position.set(0, 0.02, 11.2);

    // --- SIDEWALK / TROTOAR PAVING BERTINGKAT (z: 12.4 .. 15.2, top y = 0.12) ---
    const sidewalkTex = this.createTileTexture(
      "#525c70",
      "#5e6980",
      "#333b4a",
      26,
    );
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(48, 0.12, 2.8),
      new THREE.MeshLambertMaterial({ map: sidewalkTex }),
    );
    sidewalk.position.set(0, 0.06, 13.8);

    // Kanstin / Curb Pembatas Trotoar & Jalan (bertekstur belang kuning-abu terang)
    const curbTex = this.createCurbTexture();
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(48, 0.15, 0.24),
      new THREE.MeshLambertMaterial({ map: curbTex }),
    );
    curb.position.set(0, 0.075, 15.16);

    // --- JALAN ASPAL RAYA (z: 15.2 .. 21.6, y = 0.0) ---
    const asphaltTex = this.createAsphaltTexture();
    const roadGeo = new THREE.PlaneGeometry(54, 6.4);
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(
      roadGeo,
      new THREE.MeshLambertMaterial({ map: asphaltTex }),
    );
    road.position.set(0, 0.002, 18.4);

    // Marka Jalan Putus-Putus
    const stripeMat = new THREE.MeshBasicMaterial({ color: "#facc15" });
    for (let sx = -22; sx <= 22; sx += 3.4) {
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(1.65, 0.15),
        stripeMat,
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(sx, 0.01, 18.4);
      extGroup.add(stripe);
    }

    // --- TROTOAR SEBERANG JALAN (z: 21.6 .. 24.4, top y = 0.12) ---
    const oppCurb = new THREE.Mesh(
      new THREE.BoxGeometry(54, 0.15, 0.24),
      new THREE.MeshLambertMaterial({ map: curbTex }),
    );
    oppCurb.position.set(0, 0.075, 21.64);

    const oppSidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(54, 0.12, 2.8),
      new THREE.MeshLambertMaterial({ map: sidewalkTex }),
    );
    oppSidewalk.position.set(0, 0.06, 23.0);

    // --- PROPERTI PINGGIR JALAN (BANGKU, TONG SAMPAH, POT POHON, BOLLARD) ---
    // 1. Bangku Trotoar (Menghadap jalan / nongkrong depan warnet)
    for (const bx of [-13.5, -5.6, 5.6, 13.5]) {
      const bench = this.createStreetBench();
      bench.position.set(bx, 0.12, 14.55);
      extGroup.add(bench);
      this.addCollider(bx, 14.55, 1.72, 0.62);
    }

    // 2. Tong Sampah Pinggir Trotoar & Dekat Pintu
    const binSpots: Array<[number, number, number]> = [
      [2.15, 0.12, 12.62], // Samping pintu masuk warnet
      [-7.6, 0.12, 14.65], // Dekat bangku kiri
      [8.4, 0.12, 14.65], // Dekat bangku kanan
    ];
    for (const [tx, ty, tz] of binSpots) {
      const bin = this.createTrashBin();
      bin.position.set(tx, ty, tz);
      extGroup.add(bin);
      this.addCollider(tx, tz, 0.46, 0.46);
    }

    // 3. Pot Tanaman / Pohon Kota di Batas Ruko
    for (const px of [-9.6, 9.6]) {
      const planter = this.createPlanterBox();
      planter.position.set(px, 0.12, 14.65);
      extGroup.add(planter);
      this.addCollider(px, 14.65, 0.85, 0.85);
    }

    // 4. Bollard Pembatas Trotoar di Depan Area Pintu Masuk
    const bollardMat = new THREE.MeshLambertMaterial({ color: "#1e293b" });
    const bollardStripeMat = new THREE.MeshBasicMaterial({ color: "#facc15" });
    for (const blx of [-1.1, 2.9]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.72, 8),
        bollardMat,
      );
      post.position.set(blx, 0.12 + 0.36, 14.95);
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.084, 0.084, 0.12, 8),
        bollardStripeMat,
      );
      ring.position.set(blx, 0.12 + 0.56, 14.95);
      extGroup.add(post, ring);
      this.addCollider(blx, 14.95, 0.24, 0.24);
    }

    // --- 4 TIANG LAMPU JALAN (PJU) TERANG ---
    const poleMat = new THREE.MeshLambertMaterial({ color: "#27303f" });
    for (const lx of [-14.5, -4.2, 6.2, 15.5]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.09, 4.4, 8),
        poleMat,
      );
      pole.position.set(lx, 0.12 + 2.2, 14.95);

      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, 0.95),
        poleMat,
      );
      arm.position.set(lx, 4.45, 15.3);

      const bulbMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
      this.streetLampBulbMats.push(bulbMat);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.08, 0.46),
        bulbMat,
      );
      bulb.position.set(lx, 4.38, 15.6);

      const lampLight = new THREE.PointLight("#fbbf24", 24, 22, 1.45);
      lampLight.position.set(lx, 4.1, 15.4);
      this.streetLights.push(lampLight);

      extGroup.add(pole, arm, bulb, lampLight);
    }

    // --- BANGUNAN SEBERANG JALAN DENGAN JENDELA LAMPU HANGAT ---
    const farMat = new THREE.MeshLambertMaterial({ color: "#1b2232" });
    const litWindowMat = new THREE.MeshBasicMaterial({ color: "#fde68a" });
    const dimWindowMat = new THREE.MeshBasicMaterial({ color: "#38bdf8" });

    for (let bx = -20; bx <= 20; bx += 10) {
      const h = 4.6 + ((Math.abs(bx) * 3) % 3);
      const farBuilding = new THREE.Mesh(
        new THREE.BoxGeometry(9.2, h, 3.2),
        farMat,
      );
      farBuilding.position.set(bx, 0.12 + h / 2, 25.4);
      extGroup.add(farBuilding);

      // Jendela menyala di gedung seberang supaya horizon hidup
      for (const wx of [-2.4, 0, 2.4]) {
        const winMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1, 0.85),
          Math.abs(bx + wx) % 2 === 0 ? litWindowMat : dimWindowMat,
        );
        winMesh.position.set(bx + wx, 2.3, 23.79);
        winMesh.rotation.y = Math.PI;
        extGroup.add(winMesh);
      }
    }

    extGroup.add(
      roofUpper,
      canopy,
      neonFrame,
      neonFace,
      porch,
      sidewalk,
      curb,
      road,
      oppCurb,
      oppSidewalk,
    );
    scene.add(extGroup);
  }

  private createStreetBench(): THREE.Group {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: "#b45309" });
    const ironMat = new THREE.MeshLambertMaterial({ color: "#18181b" });

    // 2 Bilah dudukan kayu
    for (const dz of [-0.11, 0.11]) {
      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 0.05, 0.18),
        woodMat,
      );
      plank.position.set(0, 0.42, dz);
      group.add(plank);
    }

    // 2 Bilah sandaran punggung (di sisi -Z sehingga bangku menghadap jalan raya +Z)
    for (const dy of [0.62, 0.78]) {
      const backPlank = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 0.11, 0.045),
        woodMat,
      );
      backPlank.position.set(0, dy, -0.22);
      backPlank.rotation.x = -0.14;
      group.add(backPlank);
    }

    // Rangka kaki & sandaran tangan besi kiri-kanan
    for (const lx of [-0.72, 0.72]) {
      const frontLeg = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.42, 0.06),
        ironMat,
      );
      frontLeg.position.set(lx, 0.21, 0.18);
      const backLeg = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.84, 0.06),
        ironMat,
      );
      backLeg.position.set(lx, 0.42, -0.2);
      const seatBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.05, 0.46),
        ironMat,
      );
      seatBar.position.set(lx, 0.39, -0.01);
      const armRest = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.04, 0.42),
        ironMat,
      );
      armRest.position.set(lx, 0.58, 0.0);
      group.add(frontLeg, backLeg, seatBar, armRest);
    }

    return group;
  }

  private createTrashBin(): THREE.Group {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: "#15803d" });
    const lidMat = new THREE.MeshLambertMaterial({ color: "#18181b" });
    const accentMat = new THREE.MeshBasicMaterial({ color: "#facc15" });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.64, 0.42),
      bodyMat,
    );
    body.position.y = 0.32;

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.43, 0.06, 0.43),
      accentMat,
    );
    stripe.position.y = 0.52;

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), lidMat);
    lid.position.y = 0.71;

    group.add(body, stripe, lid);
    return group;
  }

  private createPlanterBox(): THREE.Group {
    const group = new THREE.Group();
    const potMat = new THREE.MeshLambertMaterial({ color: "#475569" });
    const soilMat = new THREE.MeshLambertMaterial({ color: "#3f2e21" });
    const trunkMat = new THREE.MeshLambertMaterial({ color: "#78350f" });
    const leafMat = new THREE.MeshLambertMaterial({ color: "#16a34a" });

    const pot = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.82), potMat);
    pot.position.y = 0.21;

    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.05, 0.72),
      soilMat,
    );
    soil.position.y = 0.41;

    const trunk = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.85, 0.14),
      trunkMat,
    );
    trunk.position.y = 0.82;

    const crown1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.65, 0.95),
      leafMat,
    );
    crown1.position.y = 1.45;
    const crown2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.45, 0.65),
      leafMat,
    );
    crown2.position.y = 1.92;

    group.add(pot, soil, trunk, crown1, crown2);
    return group;
  }

  private createTileTexture(
    c1: string,
    c2: string,
    grout: string,
    repeat: number,
  ): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = c1;
    ctx.fillRect(1, 1, 30, 30);
    ctx.fillRect(33, 33, 30, 30);

    ctx.fillStyle = c2;
    ctx.fillRect(33, 1, 30, 30);
    ctx.fillRect(1, 33, 30, 30);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createCurbTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 16;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(0, 0, 32, 16);
    ctx.fillStyle = "#27272a";
    ctx.fillRect(32, 0, 32, 16);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 1);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createAsphaltTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#1e232d";
    ctx.fillRect(0, 0, 64, 64);

    for (let y = 0; y < 64; y += 2) {
      for (let x = 0; x < 64; x += 2) {
        const v = (x * 17 + y * 31) % 7;
        if (v === 0) {
          ctx.fillStyle = "#282f3c";
          ctx.fillRect(x, y, 2, 2);
        } else if (v === 1) {
          ctx.fillStyle = "#171b24";
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 4);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private buildOpCounter(scene: THREE.Scene) {
    this.opCounterGroup = new THREE.Group();
    const darkWood = new THREE.MeshLambertMaterial({ color: "#3b332e" });
    const topSurface = new THREE.MeshLambertMaterial({ color: "#6b645c" });
    const matteBlack = new THREE.MeshLambertMaterial({ color: "#18181b" });

    const mainBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.24, 0.92, 0.66),
      darkWood,
    );
    mainBody.position.set(-2.55, 0.46, 8.46);
    const mainTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.06, 0.72),
      topSurface,
    );
    mainTop.position.set(-2.55, 0.95, 8.46);

    const armBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.92, 1.07),
      darkWood,
    );
    armBody.position.set(-1.76, 0.46, 9.355);
    const armTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.06, 1.1),
      topSurface,
    );
    armTop.position.set(-1.76, 0.95, 9.37);

    const opTower = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.5, 0.48),
      matteBlack,
    );
    opTower.position.set(-3.38, 1.23, 8.46);
    const opLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.14, 0.02),
      new THREE.MeshBasicMaterial({ color: "#f59e0b" }),
    );
    opLed.position.set(-3.31, 1.36, 8.705);

    const opStand = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 0.12),
      matteBlack,
    );
    opStand.position.set(-2.65, 1.04, 8.28);
    const opMonitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.44, 0.05),
      matteBlack,
    );
    opMonitor.position.set(-2.65, 1.28, 8.32);
    const opScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.38),
      new THREE.MeshBasicMaterial({ map: this.createOpPreviewTexture() }),
    );
    opScreen.position.set(-2.65, 1.28, 8.348);

    const opKeyboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.025, 0.16),
      new THREE.MeshLambertMaterial({ color: "#e4e4e7" }),
    );
    opKeyboard.position.set(-2.65, 0.992, 8.62);
    const opMousepad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.01, 0.2),
      matteBlack,
    );
    opMousepad.position.set(-2.22, 0.985, 8.62);
    const opMouse = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.025, 0.11),
      new THREE.MeshLambertMaterial({ color: "#f59e0b" }),
    );
    opMouse.position.set(-2.22, 0.998, 8.62);

    const opChairSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.1, 0.5),
      new THREE.MeshLambertMaterial({ color: "#273549" }),
    );
    opChairSeat.position.set(-2.72, 0.52, 9.36);
    const opChairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.56, 0.1),
      new THREE.MeshLambertMaterial({ color: "#273549" }),
    );
    opChairBack.position.set(-2.72, 0.82, 9.56);
    const opChairBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.48, 0.14),
      matteBlack,
    );
    opChairBase.position.set(-2.72, 0.24, 9.36);

    const cashRegister = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.34),
      matteBlack,
    );
    cashRegister.position.set(-1.76, 1.05, 9.48);
    const cashTray = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.03, 0.36),
      new THREE.MeshLambertMaterial({ color: "#3f3f46" }),
    );
    cashTray.position.set(-1.68, 0.995, 9.05);

    this.opCounterGroup.add(
      mainBody,
      mainTop,
      armBody,
      armTop,
      opTower,
      opLed,
      opStand,
      opMonitor,
      opScreen,
      opKeyboard,
      opMousepad,
      opMouse,
      opChairSeat,
      opChairBack,
      opChairBase,
      cashRegister,
      cashTray,
    );
    scene.add(this.opCounterGroup);
  }

  public setAtmosphere(mode: AtmosphereMode) {
    const isNight = mode === "night" || mode === "dusk";
    for (const l of this.streetLights) l.intensity = isNight ? 24 : 0.4;
    for (const l of this.porchLights) l.intensity = isNight ? 14 : 0.5;
    for (const l of this.indoorLights) l.intensity = isNight ? 15 : 8;
    for (const m of this.streetLampBulbMats) {
      m.color.set(isNight ? "#fef08a" : "#cbd5e1");
    }
    for (const m of this.porchLampMats) {
      m.color.set(isNight ? "#fef3c7" : "#cbd5e1");
    }
    for (const m of this.indoorLampMats) {
      m.color.set(isNight ? "#f0f9ff" : "#e2e8f0");
    }
    if (this.neonSignMat) {
      this.neonSignMat.color.set(isNight ? "#ffffff" : "#cbd5e1");
    }
  }

  private createWarnetBannerTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, 256, 48);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 42);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TYOS.NET — 24 JAM", 128, 25);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  private createOpPreviewTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#d97706";
    ctx.fillRect(4, 6, 6, 6);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(4, 15, 6, 6);
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(4, 24, 6, 6);

    ctx.fillStyle = "#18181b";
    ctx.fillRect(14, 8, 44, 42);
    ctx.fillStyle = "#27272a";
    ctx.fillRect(14, 8, 44, 6);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(18, 18, 36, 8);
    ctx.fillStyle = "#3f3f46";
    ctx.fillRect(18, 30, 36, 5);
    ctx.fillRect(18, 38, 36, 5);

    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 56, 64, 8);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(2, 58, 9, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createSignTexture(
    label: string,
    accent: string,
  ): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 104;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#141413";
    ctx.fillRect(0, 0, 256, 104);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 96);

    ctx.fillStyle = accent;
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 128, 52);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  public syncShopSign(isOpen: boolean) {
    const nextTarget = isOpen ? Math.PI : 0;
    if (nextTarget !== this.targetSignRotY) {
      this.targetSignRotY = nextTarget;
      this.signSwingVel = isOpen ? 2.4 : -2.4;
    }
  }

  public updateAnimations(delta: number) {
    const diff = this.targetSignRotY - this.doorSignPivot.rotation.y;
    if (Math.abs(diff) > 0.002) {
      this.doorSignPivot.rotation.y += diff * Math.min(1, delta * 12);
    } else {
      this.doorSignPivot.rotation.y = this.targetSignRotY;
    }

    if (
      Math.abs(this.signSwingVel) > 0.001 ||
      Math.abs(this.doorSignPivot.rotation.z) > 0.001
    ) {
      this.doorSignPivot.rotation.z += this.signSwingVel * delta;
      this.signSwingVel += -this.doorSignPivot.rotation.z * 28 * delta;
      this.signSwingVel *= Math.exp(-5 * delta);
    }
  }

  public updateHover(x: number, z: number, canPlace: boolean, rot: number) {
    this.hoverGroup.visible = true;
    this.hoverGroup.position.set(x, 0.03, z);
    this.hoverGroup.rotation.y = rot * (Math.PI / 2);
    this.hoverMat.color.set(canPlace ? "#22c55e" : "#ef4444");
    this.arrowMat.color.set(canPlace ? "#fbbf24" : "#fca5a5");
  }

  public hideHover() {
    this.hoverGroup.visible = false;
  }
}
