import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GameState } from "../core/GameState";

export type AtmosphereMode = "night" | "dusk" | "day";

export interface WorldCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function getGroundHeight(z: number): number {
  if (z <= 10.0) return 0;
  if (z <= 12.4) return 0.04;
  if (z <= 15.2) return 0.12;
  if (z <= 21.6) return 0;
  return 0.12;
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
  private streetLampBulbMat!: THREE.MeshBasicMaterial;
  private indoorLampMat!: THREE.MeshBasicMaterial;
  private porchLampMat!: THREE.MeshBasicMaterial;
  private lightPoolMat!: THREE.MeshBasicMaterial;

  private indoorLight!: THREE.PointLight;
  private porchLight!: THREE.PointLight;
  private streetLight!: THREE.PointLight;

  constructor(scene: THREE.Scene, state: GameState) {
    const size = state.roomSize;
    const wallHeight = 3.4;
    const half = size / 2;

    // 1. LANTAI KERAMIK & GRID INDOOR
    const floorTex = this.createTileTexture(
      "#2d3648",
      "#364156",
      "#1e2533",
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

    // 6 Kap Lampu TL Plafon di-merge jadi 1 draw call
    this.indoorLampMat = new THREE.MeshBasicMaterial({ color: "#f0f9ff" });
    const lampGeos: THREE.BufferGeometry[] = [];
    for (const lx of [-5.0, 5.0]) {
      for (const lz of [-5.5, 0.5, 6.2]) {
        const g = new THREE.BoxGeometry(1.7, 0.06, 0.18);
        g.translate(lx, wallHeight - 0.04, lz);
        lampGeos.push(g);
      }
    }
    scene.add(this.mergeGeos(lampGeos, this.indoorLampMat));

    // Cukup 1 PointLight utama di tengah ruangan indoor (hemat beban GPU)
    this.indoorLight = new THREE.PointLight("#e0f2fe", 22, 30, 1.15);
    this.indoorLight.position.set(0, 3.05, 0);
    scene.add(this.indoorLight);

    // 2. DINDING INDOOR + FASAD DEPAN DI-MERGE PER MATERIAL
    const wallMat = new THREE.MeshLambertMaterial({ color: "#2b3446" });
    const mullionMat = new THREE.MeshLambertMaterial({ color: "#111827" });
    const glassMat = new THREE.MeshLambertMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });

    const wallGeos: THREE.BufferGeometry[] = [];
    const addBox = (
      list: THREE.BufferGeometry[],
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
    ) => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      list.push(g);
    };

    // Dinding belakang, kiri, kanan & depan solid
    addBox(wallGeos, size, wallHeight, 0.22, 0, wallHeight / 2, -half);
    addBox(wallGeos, 0.22, wallHeight, size, -half, wallHeight / 2, 0);
    addBox(wallGeos, 0.22, wallHeight, size, half, wallHeight / 2, 0);
    addBox(wallGeos, 5.2, wallHeight, 0.22, -7.4, wallHeight / 2, half);
    addBox(wallGeos, 4.95, 0.9, 0.22, -2.325, 0.45, half);
    addBox(wallGeos, 4.95, 1.05, 0.22, -2.325, 2.875, half);
    addBox(wallGeos, 1.6, 1.05, 0.22, 0.95, 2.875, half);
    addBox(wallGeos, 5.65, 0.9, 0.22, 4.575, 0.45, half);
    addBox(wallGeos, 5.65, 1.05, 0.22, 4.575, 2.875, half);
    addBox(wallGeos, 2.6, wallHeight, 0.22, 8.7, wallHeight / 2, half);
    scene.add(this.mergeGeos(wallGeos, wallMat));

    // Kusen jendela & pintu
    const mullionGeos: THREE.BufferGeometry[] = [];
    addBox(mullionGeos, 0.08, 1.45, 0.12, -2.325, 1.625, half);
    addBox(mullionGeos, 0.08, 2.35, 0.24, 0.19, 1.175, half);
    addBox(mullionGeos, 0.08, 2.35, 0.24, 1.71, 1.175, half);
    addBox(mullionGeos, 0.08, 1.45, 0.12, 4.575, 1.625, half);
    scene.add(this.mergeGeos(mullionGeos, mullionMat));

    // Kaca etalase & daun pintu terbuka
    const glassGeos: THREE.BufferGeometry[] = [];
    addBox(glassGeos, 4.9, 1.45, 0.04, -2.325, 1.625, half);
    addBox(glassGeos, 5.6, 1.45, 0.04, 4.575, 1.625, half);
    scene.add(this.mergeGeos(glassGeos, glassMat));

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
    scene.add(openDoorLeaf);

    // 3. PAPAN GANTUNGAN OPEN / CLOSED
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

    const closedFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.2),
      new THREE.MeshBasicMaterial({
        map: this.createSignTexture("CLOSED / TUTUP", "#ef4444"),
      }),
    );
    closedFace.position.z = 0.015;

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

    // 4. EKSTERIOR RUKO, SIDEWALK & PROPERTI (DI-MERGE AGAR DRAW CALLS MINIM)
    this.buildRukoExterior(scene, wallHeight, half);

    // 5. DEKORASI INTERIOR & MEJA OP
    this.buildInteriorProps(scene, wallHeight, half);
    this.buildOpCounter(scene);

    // 6. PREVIEW KOTAK BUILD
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

  private mergeGeos(
    geos: THREE.BufferGeometry[],
    mat: THREE.Material,
  ): THREE.Mesh {
    const normalized = geos.map((g) => (g.index ? g.toNonIndexed() : g));
    const merged = mergeGeometries(normalized, false);
    return new THREE.Mesh(merged, mat);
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

    const addBox = (
      list: THREE.BufferGeometry[],
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      rotX = 0,
    ) => {
      const g = new THREE.BoxGeometry(w, h, d);
      if (rotX !== 0) g.rotateX(rotX);
      g.translate(x, y, z);
      list.push(g);
    };

    const neighborGeos: THREE.BufferGeometry[] = [];
    const shutterGeos: THREE.BufferGeometry[] = [];
    const darkMetalGeos: THREE.BufferGeometry[] = [];
    const woodGeos: THREE.BufferGeometry[] = [];
    const yellowGeos: THREE.BufferGeometry[] = [];
    const foliageGeos: THREE.BufferGeometry[] = [];
    const farBuildingGeos: THREE.BufferGeometry[] = [];
    const litWinGeos: THREE.BufferGeometry[] = [];
    const dimWinGeos: THREE.BufferGeometry[] = [];
    const lightPoolGeos: THREE.BufferGeometry[] = [];

    // Ruko Tetangga & Pilar
    for (const side of [-1, 1]) {
      const centerX = side * 16;
      addBox(
        neighborGeos,
        12,
        wallHeight + 0.6,
        20,
        centerX,
        (wallHeight + 0.6) / 2,
        0,
      );
      addBox(shutterGeos, 7.5, 2.5, 0.15, centerX, 1.25, half + 0.02);

      const pillarX = side * 10;
      addBox(
        darkMetalGeos,
        0.4,
        wallHeight,
        0.4,
        pillarX,
        wallHeight / 2,
        12.2,
      );
      this.addCollider(pillarX, 12.2, 0.4, 0.4);
    }

    // Atap & Kanopi Teras
    addBox(neighborGeos, 44, 0.65, 20.2, 0, wallHeight + 0.32, 0);
    addBox(darkMetalGeos, 44, 0.24, 2.5, 0, 3.05, 11.2);

    // Outdoor AC
    for (const acX of [-7.4, 8.7]) {
      addBox(shutterGeos, 0.85, 0.55, 0.32, acX, 2.65, half + 0.24);
      addBox(darkMetalGeos, 0.36, 0.36, 0.04, acX - 0.14, 2.65, half + 0.41);
    }

    // Lampu Teras di Bawah Kanopi (mesh di-merge + 1 PointLight terpusat)
    this.porchLampMat = new THREE.MeshBasicMaterial({ color: "#fef3c7" });
    const porchBulbGeos: THREE.BufferGeometry[] = [];
    for (const px of [-4.5, 0.95, 6.2]) {
      addBox(darkMetalGeos, 0.55, 0.05, 0.22, px, 2.91, 11.25);
      addBox(porchBulbGeos, 0.46, 0.03, 0.14, px, 2.885, 11.25);
    }
    extGroup.add(this.mergeGeos(porchBulbGeos, this.porchLampMat));

    this.porchLight = new THREE.PointLight("#fde68a", 15, 20, 1.2);
    this.porchLight.position.set(0.95, 2.75, 11.4);
    extGroup.add(this.porchLight);

    // Neon Sign TYOS.NET
    this.neonSignMat = new THREE.MeshBasicMaterial({
      map: this.createWarnetBannerTexture(),
    });
    addBox(darkMetalGeos, 4.6, 0.76, 0.22, 0.5, 3.55, 12.35);
    const neonFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.62),
      this.neonSignMat,
    );
    neonFace.position.set(0.5, 3.55, 12.465);
    extGroup.add(neonFace);

    // Teras, Sidewalk Bertingkat, Kanstin & Jalan Aspal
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

    const curbTex = this.createCurbTexture();
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(48, 0.15, 0.24),
      new THREE.MeshLambertMaterial({ map: curbTex }),
    );
    curb.position.set(0, 0.075, 15.16);

    const asphaltTex = this.createAsphaltTexture();
    const roadGeo = new THREE.PlaneGeometry(54, 6.4);
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(
      roadGeo,
      new THREE.MeshLambertMaterial({ map: asphaltTex }),
    );
    road.position.set(0, 0.002, 18.4);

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

    // Marka Jalan Putus-Putus
    for (let sx = -22; sx <= 22; sx += 3.4) {
      const stripe = new THREE.PlaneGeometry(1.65, 0.15);
      stripe.rotateX(-Math.PI / 2);
      stripe.translate(sx, 0.01, 18.4);
      yellowGeos.push(stripe);
    }

    // Bangku Trotoar (4 unit di-merge)
    for (const bx of [-13.5, -5.6, 5.6, 13.5]) {
      const bz = 14.55;
      const by = 0.12;
      for (const dz of [-0.11, 0.11]) {
        addBox(woodGeos, 1.68, 0.05, 0.18, bx, by + 0.42, bz + dz);
      }
      for (const dy of [0.62, 0.78]) {
        addBox(woodGeos, 1.68, 0.11, 0.045, bx, by + dy, bz - 0.22, -0.14);
      }
      for (const lx of [-0.72, 0.72]) {
        addBox(darkMetalGeos, 0.06, 0.42, 0.06, bx + lx, by + 0.21, bz + 0.18);
        addBox(darkMetalGeos, 0.06, 0.84, 0.06, bx + lx, by + 0.42, bz - 0.2);
        addBox(darkMetalGeos, 0.06, 0.05, 0.46, bx + lx, by + 0.39, bz - 0.01);
        addBox(darkMetalGeos, 0.06, 0.04, 0.42, bx + lx, by + 0.58, bz);
      }
      this.addCollider(bx, bz, 1.72, 0.62);
    }

    // Tong Sampah (3 unit di-merge)
    for (const [tx, ty, tz] of [
      [2.15, 0.12, 12.62],
      [-7.6, 0.12, 14.65],
      [8.4, 0.12, 14.65],
    ]) {
      addBox(foliageGeos, 0.42, 0.64, 0.42, tx, ty + 0.32, tz);
      addBox(yellowGeos, 0.43, 0.06, 0.43, tx, ty + 0.52, tz);
      addBox(darkMetalGeos, 0.46, 0.14, 0.46, tx, ty + 0.71, tz);
      this.addCollider(tx, tz, 0.46, 0.46);
    }

    // Pot Pohon Kota (2 unit di-merge)
    for (const px of [-9.6, 9.6]) {
      const py = 0.12;
      const pz = 14.65;
      addBox(shutterGeos, 0.82, 0.42, 0.82, px, py + 0.21, pz);
      addBox(woodGeos, 0.14, 0.85, 0.14, px, py + 0.82, pz);
      addBox(foliageGeos, 0.95, 0.65, 0.95, px, py + 1.45, pz);
      addBox(foliageGeos, 0.65, 0.45, 0.65, px, py + 1.92, pz);
      this.addCollider(px, pz, 0.85, 0.85);
    }

    // Bollard Trotoar
    for (const blx of [-1.1, 2.9]) {
      addBox(darkMetalGeos, 0.15, 0.72, 0.15, blx, 0.12 + 0.36, 14.95);
      addBox(yellowGeos, 0.16, 0.12, 0.16, blx, 0.12 + 0.56, 14.95);
      this.addCollider(blx, 14.95, 0.24, 0.24);
    }

    // 4 Tiang Lampu Jalan PJU + Fake Light Pool di Aspal (hanya 1 PointLight pusat jalan)
    this.streetLampBulbMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
    const streetBulbGeos: THREE.BufferGeometry[] = [];
    for (const lx of [-14.5, -4.2, 6.2, 15.5]) {
      addBox(darkMetalGeos, 0.15, 4.4, 0.15, lx, 0.12 + 2.2, 14.95);
      addBox(darkMetalGeos, 0.08, 0.08, 0.95, lx, 4.45, 15.3);
      addBox(streetBulbGeos, 0.32, 0.08, 0.46, lx, 4.38, 15.6);

      const pool = new THREE.CircleGeometry(3.4, 16);
      pool.rotateX(-Math.PI / 2);
      pool.translate(lx, 0.015, 17.2);
      lightPoolGeos.push(pool);
    }
    extGroup.add(this.mergeGeos(streetBulbGeos, this.streetLampBulbMat));

    this.lightPoolMat = new THREE.MeshBasicMaterial({
      color: "#fde047",
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    });
    extGroup.add(this.mergeGeos(lightPoolGeos, this.lightPoolMat));

    this.streetLight = new THREE.PointLight("#fbbf24", 24, 36, 1.15);
    this.streetLight.position.set(0.5, 4.3, 15.6);
    extGroup.add(this.streetLight);

    // Bangunan Seberang Jalan + Jendela Lampu (di-merge)
    for (let bx = -20; bx <= 20; bx += 10) {
      const h = 4.6 + ((Math.abs(bx) * 3) % 3);
      addBox(farBuildingGeos, 9.2, h, 3.2, bx, 0.12 + h / 2, 25.4);

      for (const wx of [-2.4, 0, 2.4]) {
        const winGeo = new THREE.PlaneGeometry(1.1, 0.85);
        winGeo.rotateY(Math.PI);
        winGeo.translate(bx + wx, 2.3, 23.79);
        if (Math.abs(bx + wx) % 2 === 0) {
          litWinGeos.push(winGeo);
        } else {
          dimWinGeos.push(winGeo);
        }
      }
    }

    extGroup.add(
      this.mergeGeos(
        neighborGeos,
        new THREE.MeshLambertMaterial({ color: "#273043" }),
      ),
      this.mergeGeos(
        shutterGeos,
        new THREE.MeshLambertMaterial({ color: "#475569" }),
      ),
      this.mergeGeos(
        darkMetalGeos,
        new THREE.MeshLambertMaterial({ color: "#1e293b" }),
      ),
      this.mergeGeos(
        woodGeos,
        new THREE.MeshLambertMaterial({ color: "#b45309" }),
      ),
      this.mergeGeos(
        yellowGeos,
        new THREE.MeshBasicMaterial({ color: "#facc15" }),
      ),
      this.mergeGeos(
        foliageGeos,
        new THREE.MeshLambertMaterial({ color: "#16a34a" }),
      ),
      this.mergeGeos(
        farBuildingGeos,
        new THREE.MeshLambertMaterial({ color: "#1b2232" }),
      ),
      this.mergeGeos(
        litWinGeos,
        new THREE.MeshBasicMaterial({ color: "#fde68a" }),
      ),
      this.mergeGeos(
        dimWinGeos,
        new THREE.MeshBasicMaterial({ color: "#38bdf8" }),
      ),
      porch,
      sidewalk,
      curb,
      road,
      oppCurb,
      oppSidewalk,
    );

    scene.add(extGroup);
  }

  private buildInteriorProps(
    scene: THREE.Scene,
    wallHeight: number,
    half: number,
  ) {
    const props = new THREE.Group();

    const tariffTex = this.createTariffPosterTexture();
    const tariffFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.35, 0.04),
      new THREE.MeshLambertMaterial({ color: "#09090b" }),
    );
    tariffFrame.position.set(0, 1.85, -half + 0.13);

    const tariffFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.26, 1.22),
      new THREE.MeshBasicMaterial({ map: tariffTex }),
    );
    tariffFace.position.set(0, 1.85, -half + 0.155);
    props.add(tariffFrame, tariffFace);

    const clockBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.05, 16),
      new THREE.MeshLambertMaterial({ color: "#18181b" }),
    );
    clockBody.rotation.x = Math.PI / 2;
    clockBody.position.set(0, wallHeight - 0.55, -half + 0.14);

    const clockDial = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 16),
      new THREE.MeshBasicMaterial({ color: "#f8fafc" }),
    );
    clockDial.position.set(0, wallHeight - 0.55, -half + 0.168);

    const hourHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.1, 0.01),
      new THREE.MeshBasicMaterial({ color: "#0f172a" }),
    );
    hourHand.position.set(-0.02, wallHeight - 0.52, -half + 0.175);
    hourHand.rotation.z = 0.7;

    const minHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.14, 0.01),
      new THREE.MeshBasicMaterial({ color: "#dc2626" }),
    );
    minHand.position.set(0.03, wallHeight - 0.51, -half + 0.178);
    minHand.rotation.z = -0.5;
    props.add(clockBody, clockDial, hourHand, minHand);

    const posterThemes: Array<{ title: string; bg: string; accent: string }> = [
      { title: "CS 1.6 TOURNEY", bg: "#1e1b4b", accent: "#f59e0b" },
      { title: "NFSMW NIGHT", bg: "#0f172a", accent: "#38bdf8" },
      { title: "DOTA ALLSTARS", bg: "#271313", accent: "#ef4444" },
    ];

    posterThemes.forEach((p, idx) => {
      const tex = this.createGamePosterTexture(p.title, p.bg, p.accent);
      const zPos = -5.5 + idx * 5.0;

      const leftPoster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 1.35),
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      leftPoster.position.set(-half + 0.125, 1.85, zPos);
      leftPoster.rotation.y = Math.PI / 2;

      const rightPoster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 1.35),
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      rightPoster.position.set(half - 0.125, 1.85, zPos);
      rightPoster.rotation.y = -Math.PI / 2;

      props.add(leftPoster, rightPoster);
    });

    scene.add(props);
  }

  private createTariffPosterTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 144;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#141413";
    ctx.fillRect(0, 0, 256, 144);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 136);

    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(8, 8, 240, 24);
    ctx.fillStyle = "#09090b";
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("DAFTAR TARIF TYOS.NET", 128, 24);

    ctx.textAlign = "left";
    ctx.font = "bold 13px monospace";
    const rows: Array<[string, string, string]> = [
      ["PAKET REGULER", "$6 - $8 / Sesi", "#e4e4e7"],
      ["PAKET GAMING FPS/RACE", "$8 + Durasi", "#38bdf8"],
      ["PAKET SKRIPSI / CODING", "$10 + Durasi", "#4ade80"],
      ["BONUS HEADSET / KIPAS", "+$5 / Item", "#fbbf24"],
    ];

    rows.forEach(([label, price, col], i) => {
      const y = 52 + i * 22;
      ctx.fillStyle = col;
      ctx.fillText(label, 16, y);
      ctx.textAlign = "right";
      ctx.fillText(price, 240, y);
      ctx.textAlign = "left";
    });

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createGamePosterTexture(
    title: string,
    bg: string,
    accent: string,
  ): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 96;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 96);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 60, 92);

    ctx.fillStyle = accent;
    ctx.fillRect(14, 16, 36, 42);
    ctx.fillStyle = "#09090b";
    ctx.fillRect(20, 24, 24, 26);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(26, 30, 12, 14);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 7px monospace";
    ctx.textAlign = "center";
    ctx.fillText(title, 32, 76);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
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
    if (this.streetLight) this.streetLight.intensity = isNight ? 24 : 0.4;
    if (this.porchLight) this.porchLight.intensity = isNight ? 15 : 0.5;
    if (this.indoorLight) this.indoorLight.intensity = isNight ? 22 : 10;

    if (this.streetLampBulbMat) {
      this.streetLampBulbMat.color.set(isNight ? "#fef08a" : "#cbd5e1");
    }
    if (this.porchLampMat) {
      this.porchLampMat.color.set(isNight ? "#fef3c7" : "#cbd5e1");
    }
    if (this.indoorLampMat) {
      this.indoorLampMat.color.set(isNight ? "#f0f9ff" : "#e2e8f0");
    }
    if (this.lightPoolMat) {
      this.lightPoolMat.opacity = isNight ? 0.11 : 0.0;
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
