import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GameState } from "../core/GameState";

export type AtmosphereMode = "night" | "dusk" | "day";

export interface WorldCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export function getGroundHeight(x: number, feetY: number, z: number): number {
  // Outdoor depan deretan ruko (z > 7.0)
  if (z > 7.0) {
    if (z <= 9.2) return 0.04; // Teras depan 24m
    if (z <= 11.8) return 0.12; // Trotoar
    if (z <= 17.8) return 0.0; // Jalan aspal
    return 0.12; // Trotoar seberang
  }

  // Area Tangga di pojok belakang kiri TYOS.NET (x: -4.0 .. -2.45, z: -7.0 .. -1.0)
  if (x >= -4.0 && x <= -2.45 && z >= -7.0 && z <= -1.0) {
    if (z <= -5.2) return 3.5; // Bordes atas Lantai 2
    const t = (-1.0 - z) / 4.2; // 0 di z=-1.0 sampai 1 di z=-5.2
    return Math.max(0, Math.min(3.5, t * 3.5));
  }

  // Ruangan Lantai 1 vs Lantai 2 berdasarkan ketinggian pemain saat ini
  return feetY >= 2.2 ? 3.5 : 0.0;
}

export function getSurfaceHeight(floor: number, x: number, z: number): number {
  if (z > 7.0) return getGroundHeight(x, 0, z);
  return floor * 3.5;
}

export class RoomBuilder {
  public floor1Mesh: THREE.Mesh;
  public floor2Mesh: THREE.Mesh;
  public floorMeshes: THREE.Mesh[];
  public opCounterGroup: THREE.Group | undefined;
  public doorSignGroup: THREE.Group;
  public colliders: WorldCollider[] = [];
  public sightBlockers: THREE.Object3D[] = [];

  private doorSignPivot: THREE.Group;
  private targetSignRotY = 0;
  private signSwingVel = 0;

  private hoverGroup: THREE.Group;
  private hoverMat: THREE.MeshBasicMaterial;
  private arrowMat: THREE.MeshBasicMaterial;

  private neonSignMat!: THREE.MeshBasicMaterial;
  private cafeSignMat!: THREE.MeshBasicMaterial;
  private foodSignMat!: THREE.MeshBasicMaterial;
  private streetLampBulbMat!: THREE.MeshBasicMaterial;
  private indoorLampMat!: THREE.MeshBasicMaterial;
  private porchLampMat!: THREE.MeshBasicMaterial;
  private lightPoolMat!: THREE.MeshBasicMaterial;

  private streetLight!: THREE.PointLight;

  constructor(scene: THREE.Scene, state: GameState) {
    const w = state.roomWidth; // 8m (x: -4 .. +4)
    const d = state.roomDepth; // 14m (z: -7 .. +7)
    const halfW = w / 2; // 4
    const halfD = d / 2; // 7
    const f2Y = state.floorHeight; // 3.5
    const ceilY = 6.7;

    // 1. LANTAI 1 & LANTAI 2 TYOS.NET (WORLD-SPACE UV 1x1M SERAGAM)
    const floorTex = this.createTileTexture(
      "#2d3648",
      "#364156",
      "#1e2533",
      1,
      1,
    );
    const floorMat = new THREE.MeshLambertMaterial({ map: floorTex });

    const floor1Geo = new THREE.PlaneGeometry(w, d);
    floor1Geo.rotateX(-Math.PI / 2);
    this.applyWorldFloorUVs(floor1Geo);
    this.floor1Mesh = new THREE.Mesh(floor1Geo, floorMat);
    scene.add(this.floor1Mesh);

    const f2RightW = 6.45; // -2.45 .. +4.0
    const f2FrontD = 7.8; // -0.8 .. +7.0
    const f2SlabMat = new THREE.MeshLambertMaterial({ color: "#1b2230" });

    const f2TopRight = new THREE.PlaneGeometry(f2RightW, d);
    f2TopRight.rotateX(-Math.PI / 2);
    f2TopRight.translate(0.775, f2Y, 0);
    this.applyWorldFloorUVs(f2TopRight);

    const f2TopFrontLeft = new THREE.PlaneGeometry(1.55, f2FrontD);
    f2TopFrontLeft.rotateX(-Math.PI / 2);
    f2TopFrontLeft.translate(-3.225, f2Y, 3.1);
    this.applyWorldFloorUVs(f2TopFrontLeft);

    this.floor2Mesh = this.mergeGeos([f2TopRight, f2TopFrontLeft], floorMat);
    scene.add(this.floor2Mesh);
    this.floorMeshes = [this.floor1Mesh, this.floor2Mesh];

    const slabGeos: THREE.BufferGeometry[] = [];
    this.pushBox(slabGeos, f2RightW, 0.16, d, 0.775, f2Y - 0.085, 0);
    this.pushBox(slabGeos, 1.55, 0.16, f2FrontD, -3.225, f2Y - 0.085, 3.1);
    const slabMesh = this.mergeGeos(slabGeos, f2SlabMat);
    scene.add(slabMesh);
    this.sightBlockers.push(this.floor1Mesh, this.floor2Mesh, slabMesh);

    const ceilGeo = new THREE.PlaneGeometry(w, d);
    ceilGeo.rotateX(Math.PI / 2);
    const ceiling = new THREE.Mesh(ceilGeo, f2SlabMat);
    ceiling.position.y = ceilY;
    scene.add(ceiling);

    // 2. TANGGA & PAGAR PENGAMAN LANTAI 2
    this.buildStaircase(scene, f2Y);

    // 3. LAMPU PLAFON LANTAI 1 & 2 TYOS.NET
    this.indoorLampMat = new THREE.MeshBasicMaterial({ color: "#f0f9ff" });
    const lampGeos: THREE.BufferGeometry[] = [];
    for (const ly of [3.3, ceilY - 0.04]) {
      for (const lx of [-1.2, 2.0]) {
        for (const lz of [-4.0, 0.5, 4.5]) {
          this.pushBox(lampGeos, 1.4, 0.05, 0.16, lx, ly, lz);
        }
      }
    }
    scene.add(this.mergeGeos(lampGeos, this.indoorLampMat));

    // 4. DINDING INDOOR 2 LANTAI + ETALASE DEPAN TYOS.NET
    const wallMat = new THREE.MeshLambertMaterial({ color: "#2b3446" });
    const mullionMat = new THREE.MeshLambertMaterial({ color: "#111827" });
    const glassMat = new THREE.MeshLambertMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });

    const wallGeos: THREE.BufferGeometry[] = [];
    this.pushBox(wallGeos, w, ceilY, 0.22, 0, ceilY / 2, -halfD);
    this.pushBox(wallGeos, 0.22, ceilY, d, -halfW, ceilY / 2, 0);
    this.pushBox(wallGeos, 0.22, ceilY, d, halfW, ceilY / 2, 0);

    // Fasad Lantai 1 TYOS.NET (z = +7.0): Pintu masuk di x: +0.4 .. +2.0 (lebar 1.6m)
    this.pushBox(wallGeos, 0.5, 3.5, 0.22, -3.75, 1.75, halfD);
    this.pushBox(wallGeos, 3.9, 0.9, 0.22, -1.55, 0.45, halfD);
    this.pushBox(wallGeos, 3.9, 1.15, 0.22, -1.55, 2.925, halfD);
    this.pushBox(wallGeos, 1.6, 1.15, 0.22, 1.2, 2.925, halfD);
    this.pushBox(wallGeos, 2.0, 0.9, 0.22, 3.0, 0.45, halfD);
    this.pushBox(wallGeos, 2.0, 1.15, 0.22, 3.0, 2.925, halfD);
    this.pushBox(wallGeos, 0.3, 3.5, 0.22, 3.85, 1.75, halfD);

    // Fasad Lantai 2 TYOS.NET (z = +7.0, y: 3.5 .. 6.7)
    this.pushBox(wallGeos, w, 0.85, 0.22, 0, f2Y + 0.425, halfD);
    this.pushBox(wallGeos, w, 0.85, 0.22, 0, ceilY - 0.425, halfD);
    this.pushBox(wallGeos, 0.65, 1.5, 0.22, -3.675, f2Y + 1.6, halfD);
    this.pushBox(wallGeos, 0.65, 1.5, 0.22, 3.675, f2Y + 1.6, halfD);
    const wallMesh = this.mergeGeos(wallGeos, wallMat);
    scene.add(wallMesh);

    const mullionGeos: THREE.BufferGeometry[] = [];
    this.pushBox(mullionGeos, 0.08, 1.45, 0.12, -1.55, 1.625, halfD);
    this.pushBox(mullionGeos, 0.08, 2.35, 0.24, 0.42, 1.175, halfD);
    this.pushBox(mullionGeos, 0.08, 2.35, 0.24, 1.98, 1.175, halfD);
    this.pushBox(mullionGeos, 0.08, 1.5, 0.12, -1.1, f2Y + 1.6, halfD);
    this.pushBox(mullionGeos, 0.08, 1.5, 0.12, 1.1, f2Y + 1.6, halfD);
    const mullionMesh = this.mergeGeos(mullionGeos, mullionMat);
    scene.add(mullionMesh);

    const glassGeos: THREE.BufferGeometry[] = [];
    this.pushBox(glassGeos, 3.9, 1.45, 0.04, -1.55, 1.625, halfD);
    this.pushBox(glassGeos, 1.7, 1.45, 0.04, 2.85, 1.625, halfD);
    this.pushBox(glassGeos, 6.7, 1.5, 0.04, 0, f2Y + 1.6, halfD);
    const glassMesh = this.mergeGeos(glassGeos, glassMat);
    scene.add(glassMesh);

    // Daun Pintu Terbuka TYOS.NET
    const openDoorLeaf = new THREE.Group();
    openDoorLeaf.position.set(1.94, 0, halfD - 0.08);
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

    this.sightBlockers.push(wallMesh, mullionMesh, glassMesh, openDoorLeaf);
    this.addCollider(1.79, 7.62, 0.38, 1.44, 0, 2.35);

    // 5. PAPAN GANTUNGAN OPEN / CLOSED
    this.doorSignGroup = new THREE.Group();
    this.doorSignGroup.position.set(-0.15, 1.52, halfD);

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

    // 6. EKSTERIOR DERETAN 3 RUKO KEMBAR 1:1 (8m + 8m + 8m = 24m) & JALAN RAYA
    this.buildRukoExterior(
      scene,
      ceilY,
      f2Y,
      halfW,
      halfD,
      glassMat,
      mullionMat,
    );

    // 7. DEKORASI INTERIOR & MEJA OP
    this.buildInteriorProps(scene, f2Y, ceilY, halfW, halfD);
    this.buildOpCounter(scene);

    // 8. PREVIEW KOTAK BUILD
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

  private applyWorldFloorUVs(geo: THREE.BufferGeometry): THREE.BufferGeometry {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      uv.setXY(i, wx * 0.5, wz * 0.5);
    }
    uv.needsUpdate = true;
    return geo;
  }

  private pushBox(
    list: THREE.BufferGeometry[],
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
  ) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotX !== 0) g.rotateX(rotX);
    if (rotY !== 0) g.rotateY(rotY);
    g.translate(x, y, z);
    list.push(g);
  }

  private mergeGeos(
    geos: THREE.BufferGeometry[],
    mat: THREE.Material,
  ): THREE.Mesh {
    const normalized = geos.map((g) => (g.index ? g.toNonIndexed() : g));
    const merged = mergeGeometries(normalized, false);
    return new THREE.Mesh(merged, mat);
  }

  private addCollider(
    cx: number,
    cz: number,
    width: number,
    depth: number,
    minY = -0.5,
    maxY = 8.0,
  ) {
    this.colliders.push({
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: cz - depth / 2,
      maxZ: cz + depth / 2,
      minY,
      maxY,
    });
  }

  private buildStaircase(scene: THREE.Scene, f2Y: number) {
    const stepGeos: THREE.BufferGeometry[] = [];
    const steelGeos: THREE.BufferGeometry[] = [];

    const steps = 14;
    const stepH = f2Y / steps;
    const stepD = 4.2 / steps;
    for (let i = 0; i < steps; i++) {
      const topY = (i + 1) * stepH;
      const cz = -1.0 - (i + 0.5) * stepD;
      const depth = i === steps - 1 ? stepD : stepD + 0.02;
      this.pushBox(stepGeos, 1.5, topY, depth, -3.225, topY / 2, cz);
    }

    this.pushBox(stepGeos, 1.55, 0.2, 1.8, -3.225, f2Y - 0.1, -6.1);

    this.pushBox(steelGeos, 0.1, f2Y, 6.0, -2.45, f2Y / 2, -4.0);
    this.addCollider(-2.45, -4.0, 0.16, 6.0, 0, f2Y - 0.1);

    this.pushBox(steelGeos, 0.08, 0.95, 4.4, -2.45, f2Y + 0.475, -3.0);
    this.addCollider(-2.45, -3.0, 0.14, 4.4, f2Y, f2Y + 1.5);

    this.pushBox(steelGeos, 1.55, 0.95, 0.08, -3.225, f2Y + 0.475, -0.8);
    this.addCollider(-3.225, -0.8, 1.55, 0.14, f2Y, f2Y + 1.5);

    scene.add(
      this.mergeGeos(
        stepGeos,
        new THREE.MeshLambertMaterial({ color: "#475569" }),
      ),
      this.mergeGeos(
        steelGeos,
        new THREE.MeshLambertMaterial({ color: "#1e293b" }),
      ),
    );
  }

  private buildRukoExterior(
    scene: THREE.Scene,
    ceilY: number,
    f2Y: number,
    _halfW: number,
    halfD: number,
    glassMat: THREE.Material,
    mullionMat: THREE.Material,
  ) {
    const extGroup = new THREE.Group();

    const cafeWallGeos: THREE.BufferGeometry[] = [];
    const foodWallGeos: THREE.BufferGeometry[] = [];
    const darkMetalGeos: THREE.BufferGeometry[] = [];
    const lightMetalGeos: THREE.BufferGeometry[] = [];
    const woodGeos: THREE.BufferGeometry[] = [];
    const redGeos: THREE.BufferGeometry[] = [];
    const yellowGeos: THREE.BufferGeometry[] = [];
    const whiteGeos: THREE.BufferGeometry[] = [];
    const foliageGeos: THREE.BufferGeometry[] = [];
    const farBuildingGeos: THREE.BufferGeometry[] = [];
    const litWinGeos: THREE.BufferGeometry[] = [];
    const dimWinGeos: THREE.BufferGeometry[] = [];
    const extGlassGeos: THREE.BufferGeometry[] = [];
    const extMullionGeos: THREE.BufferGeometry[] = [];
    const lightPoolGeos: THREE.BufferGeometry[] = [];
    const cableGeos: THREE.BufferGeometry[] = [];

    const totalBlockH = ceilY + 0.55; // 7.25m

    // =========================================================================
    // 1. RUKO KIRI (x: -12.0 .. -4.0, lebar 8.0m) — COFFEE SHOP "KOPI AKAR"
    // =========================================================================
    const cafeCenterX = -8.0;
    // Dinding luar kiri, belakang, dan partisi ruang belakang (z = 0.5)
    this.pushBox(cafeWallGeos, 0.22, ceilY, 14.0, -12.0, ceilY / 2, 0);
    this.pushBox(
      cafeWallGeos,
      8.0,
      ceilY,
      0.22,
      cafeCenterX,
      ceilY / 2,
      -halfD,
    );
    this.pushBox(cafeWallGeos, 7.8, 3.45, 0.2, cafeCenterX, 1.725, 0.5);
    // Plafon lantai 1 & latar hangat lantai 2
    this.pushBox(cafeWallGeos, 7.8, 0.16, 13.8, cafeCenterX, f2Y - 0.08, 0);
    this.pushBox(woodGeos, 7.8, 3.0, 0.1, cafeCenterX, f2Y + 1.6, 5.2);

    // Lantai keramik kayu hangat Coffee Shop
    const cafeFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(7.8, 13.8),
      new THREE.MeshLambertMaterial({
        map: this.createTileTexture("#5c4033", "#6b4c3b", "#3e2723", 4, 7),
      }),
    );
    cafeFloor.rotation.x = -Math.PI / 2;
    cafeFloor.position.set(cafeCenterX, 0.005, 0);
    extGroup.add(cafeFloor);

    // Fasad Lantai 1 Coffee Shop (z = +7.0): Pintu terbuka di x: -6.9 .. -5.1 (lebar 1.8m)
    this.pushBox(cafeWallGeos, 0.5, 3.5, 0.22, -11.75, 1.75, halfD); // Pilar kiri
    this.pushBox(cafeWallGeos, 4.6, 0.9, 0.22, -9.2, 0.45, halfD); // Bawah jendela kiri
    this.pushBox(cafeWallGeos, 4.6, 1.15, 0.22, -9.2, 2.925, halfD); // Atas jendela kiri
    this.pushBox(cafeWallGeos, 1.8, 1.15, 0.22, -6.0, 2.925, halfD); // Atas pintu
    this.pushBox(cafeWallGeos, 1.1, 0.9, 0.22, -4.55, 0.45, halfD); // Bawah jendela kanan
    this.pushBox(cafeWallGeos, 1.1, 1.15, 0.22, -4.55, 2.925, halfD); // Atas jendela kanan

    // Kaca & Kusen Fasad Lantai 1 & 2 Coffee Shop (1:1 identik dengan TYOS.NET)
    this.pushBox(extGlassGeos, 4.6, 1.45, 0.04, -9.2, 1.625, halfD);
    this.pushBox(extGlassGeos, 1.1, 1.45, 0.04, -4.55, 1.625, halfD);
    this.pushBox(extMullionGeos, 0.08, 1.45, 0.12, -9.2, 1.625, halfD);
    this.pushBox(extMullionGeos, 0.08, 2.35, 0.24, -6.9, 1.175, halfD);
    this.pushBox(extMullionGeos, 0.08, 2.35, 0.24, -5.1, 1.175, halfD);

    // Fasad Lantai 2 Coffee Shop (1:1 identik)
    this.pushBox(
      cafeWallGeos,
      8.0,
      0.85,
      0.22,
      cafeCenterX,
      f2Y + 0.425,
      halfD,
    );
    this.pushBox(
      cafeWallGeos,
      8.0,
      0.85,
      0.22,
      cafeCenterX,
      ceilY - 0.425,
      halfD,
    );
    this.pushBox(cafeWallGeos, 0.65, 1.5, 0.22, -11.675, f2Y + 1.6, halfD);
    this.pushBox(cafeWallGeos, 0.65, 1.5, 0.22, -4.325, f2Y + 1.6, halfD);
    this.pushBox(extGlassGeos, 6.7, 1.5, 0.04, cafeCenterX, f2Y + 1.6, halfD);
    this.pushBox(extMullionGeos, 0.08, 1.5, 0.12, -9.1, f2Y + 1.6, halfD);
    this.pushBox(extMullionGeos, 0.08, 1.5, 0.12, -6.9, f2Y + 1.6, halfD);

    // Daun pintu terbuka Coffee Shop
    const cafeDoorLeaf = new THREE.Group();
    cafeDoorLeaf.position.set(-5.14, 0, halfD - 0.08);
    cafeDoorLeaf.rotation.y = 1.35;
    const cafeDoorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.3, 0.06),
      mullionMat,
    );
    cafeDoorFrame.position.set(-0.75, 1.15, 0);
    const cafeDoorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.95, 0.02),
      glassMat,
    );
    cafeDoorGlass.position.set(-0.75, 1.22, 0);
    cafeDoorLeaf.add(cafeDoorFrame, cafeDoorGlass);
    extGroup.add(cafeDoorLeaf);

    // Interior Coffee Shop: Bar Kopi, Mesin Espresso, Menu Board & Meja Bistro
    this.pushBox(woodGeos, 4.0, 1.02, 0.72, -9.2, 0.51, 2.65); // Meja Bar Kopi
    this.pushBox(darkMetalGeos, 4.1, 0.06, 0.78, -9.2, 1.05, 2.65); // Top Bar
    this.pushBox(lightMetalGeos, 0.72, 0.44, 0.44, -9.9, 1.3, 2.65); // Mesin Espresso
    this.pushBox(darkMetalGeos, 0.24, 0.34, 0.24, -8.8, 1.25, 2.65); // Grinder Kopi
    // Rak cangkir diturunkan ke bawah papan menu agar teks menu tetap terlihat
    this.pushBox(woodGeos, 3.6, 0.08, 0.28, -9.2, 1.35, 0.75);

    // Papan Menu Coffee Shop di dinding partisi z = 0.62
    const cafeMenuPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.2),
      new THREE.MeshBasicMaterial({ map: this.createCafeMenuTexture() }),
    );
    cafeMenuPlane.position.set(-9.2, 2.25, 0.62);
    extGroup.add(cafeMenuPlane);

    // 2 Set Meja Bistro Indoor + 1 Set di Teras (mepet jendela, trotoar tetap plong)
    const cafeTableSpots: Array<{
      tx: number;
      tz: number;
      cx: number;
      cz: number;
      baseY: number;
    }> = [
      { tx: -10.3, tz: 4.9, cx: -10.3, cz: 4.15, baseY: 0 },
      { tx: -8.0, tz: 5.1, cx: -8.0, cz: 4.35, baseY: 0 },
      { tx: -9.6, tz: 8.05, cx: -10.35, cz: 8.05, baseY: 0.04 }, // Teras depan jendela
    ];
    for (const spot of cafeTableSpots) {
      this.pushBox(
        woodGeos,
        0.74,
        0.05,
        0.74,
        spot.tx,
        spot.baseY + 0.74,
        spot.tz,
      );
      this.pushBox(
        darkMetalGeos,
        0.1,
        0.72,
        0.1,
        spot.tx,
        spot.baseY + 0.36,
        spot.tz,
      );
      this.pushBox(
        darkMetalGeos,
        0.42,
        0.04,
        0.42,
        spot.tx,
        spot.baseY + 0.02,
        spot.tz,
      );
      // Kursi Bistro
      this.pushBox(
        woodGeos,
        0.44,
        0.06,
        0.44,
        spot.cx,
        spot.baseY + 0.48,
        spot.cz,
      );
      this.pushBox(
        darkMetalGeos,
        0.38,
        0.46,
        0.38,
        spot.cx,
        spot.baseY + 0.23,
        spot.cz,
      );
      this.addCollider(
        spot.tx,
        spot.tz,
        0.78,
        0.78,
        spot.baseY,
        spot.baseY + 1.2,
      );
    }

    // Neon Sign KOPI AKAR di kanopi kiri
    this.cafeSignMat = new THREE.MeshBasicMaterial({
      map: this.createShopBannerTexture(
        "KOPI AKAR — COFFEE & ROAST",
        "#1c1917",
        "#f59e0b",
        "#fef3c7",
      ),
    });
    this.pushBox(darkMetalGeos, 4.4, 0.72, 0.2, cafeCenterX, 3.65, 9.15);
    const cafeNeonFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.58),
      this.cafeSignMat,
    );
    cafeNeonFace.position.set(cafeCenterX, 3.65, 9.26);
    extGroup.add(cafeNeonFace);

    // =========================================================================
    // 2. RUKO KANAN (x: +4.0 .. +12.0, lebar 8.0m) — FAST FOOD "FAST BITE 24H"
    // =========================================================================
    const foodCenterX = 8.0;
    this.pushBox(foodWallGeos, 0.22, ceilY, 14.0, 12.0, ceilY / 2, 0);
    this.pushBox(
      foodWallGeos,
      8.0,
      ceilY,
      0.22,
      foodCenterX,
      ceilY / 2,
      -halfD,
    );
    this.pushBox(foodWallGeos, 7.8, 3.45, 0.2, foodCenterX, 1.725, 0.5);
    this.pushBox(foodWallGeos, 7.8, 0.16, 13.8, foodCenterX, f2Y - 0.08, 0);
    this.pushBox(yellowGeos, 7.8, 3.0, 0.1, foodCenterX, f2Y + 1.6, 5.2);

    // Lantai keramik catur terang Fast Food
    const foodFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(7.8, 13.8),
      new THREE.MeshLambertMaterial({
        map: this.createTileTexture("#e2e8f0", "#cbd5e1", "#94a3b8", 4, 7),
      }),
    );
    foodFloor.rotation.x = -Math.PI / 2;
    foodFloor.position.set(foodCenterX, 0.005, 0);
    extGroup.add(foodFloor);

    // Fasad Lantai 1 Fast Food (z = +7.0): Pintu terbuka di x: +5.1 .. +6.9 (lebar 1.8m)
    this.pushBox(foodWallGeos, 1.1, 0.9, 0.22, 4.55, 0.45, halfD);
    this.pushBox(foodWallGeos, 1.1, 1.15, 0.22, 4.55, 2.925, halfD);
    this.pushBox(foodWallGeos, 1.8, 1.15, 0.22, 6.0, 2.925, halfD);
    this.pushBox(foodWallGeos, 4.6, 0.9, 0.22, 9.2, 0.45, halfD);
    this.pushBox(foodWallGeos, 4.6, 1.15, 0.22, 9.2, 2.925, halfD);
    this.pushBox(foodWallGeos, 0.5, 3.5, 0.22, 11.75, 1.75, halfD);

    // Kaca & Kusen Fasad Lantai 1 & 2 Fast Food (1:1 identik)
    this.pushBox(extGlassGeos, 1.1, 1.45, 0.04, 4.55, 1.625, halfD);
    this.pushBox(extGlassGeos, 4.6, 1.45, 0.04, 9.2, 1.625, halfD);
    this.pushBox(extMullionGeos, 0.08, 2.35, 0.24, 5.1, 1.175, halfD);
    this.pushBox(extMullionGeos, 0.08, 2.35, 0.24, 6.9, 1.175, halfD);
    this.pushBox(extMullionGeos, 0.08, 1.45, 0.12, 9.2, 1.625, halfD);

    // Fasad Lantai 2 Fast Food (1:1 identik)
    this.pushBox(
      foodWallGeos,
      8.0,
      0.85,
      0.22,
      foodCenterX,
      f2Y + 0.425,
      halfD,
    );
    this.pushBox(
      foodWallGeos,
      8.0,
      0.85,
      0.22,
      foodCenterX,
      ceilY - 0.425,
      halfD,
    );
    this.pushBox(foodWallGeos, 0.65, 1.5, 0.22, 4.325, f2Y + 1.6, halfD);
    this.pushBox(foodWallGeos, 0.65, 1.5, 0.22, 11.675, f2Y + 1.6, halfD);
    this.pushBox(extGlassGeos, 6.7, 1.5, 0.04, foodCenterX, f2Y + 1.6, halfD);
    this.pushBox(extMullionGeos, 0.08, 1.5, 0.12, 6.9, f2Y + 1.6, halfD);
    this.pushBox(extMullionGeos, 0.08, 1.5, 0.12, 9.1, f2Y + 1.6, halfD);

    // Daun pintu terbuka Fast Food
    const foodDoorLeaf = new THREE.Group();
    foodDoorLeaf.position.set(6.86, 0, halfD - 0.08);
    foodDoorLeaf.rotation.y = 1.35;
    const foodDoorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.3, 0.06),
      mullionMat,
    );
    foodDoorFrame.position.set(-0.75, 1.15, 0);
    const foodDoorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.95, 0.02),
      glassMat,
    );
    foodDoorGlass.position.set(-0.75, 1.22, 0);
    foodDoorLeaf.add(foodDoorFrame, foodDoorGlass);
    extGroup.add(foodDoorLeaf);

    // Interior Fast Food: Ordering Counter, Kasir, Menu Backlit & Meja Makan
    this.pushBox(redGeos, 4.2, 0.96, 0.74, 8.9, 0.48, 2.5); // Meja Kasir Merah
    this.pushBox(whiteGeos, 4.28, 0.08, 0.8, 8.9, 1.0, 2.5); // Top Meja Putih
    this.pushBox(darkMetalGeos, 0.36, 0.28, 0.32, 8.8, 1.18, 2.55); // Mesin Kasir POS
    this.pushBox(yellowGeos, 0.36, 0.22, 0.32, 9.6, 1.15, 2.55); // Penghangat Kentang/Ayam

    // Papan Menu Menyala Fast Food di dinding partisi z = 0.62
    const foodMenuPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.15),
      new THREE.MeshBasicMaterial({ map: this.createFastFoodMenuTexture() }),
    );
    foodMenuPlane.position.set(8.9, 2.35, 0.62);
    extGroup.add(foodMenuPlane);

    // 2 Set Meja Makan Fast Food
    const foodTableSpots: Array<{
      tx: number;
      tz: number;
      cx: number;
      cz: number;
    }> = [
      { tx: 9.8, tz: 4.9, cx: 9.8, cz: 4.15 },
      { tx: 7.8, tz: 5.1, cx: 7.8, cz: 4.35 },
    ];
    for (const spot of foodTableSpots) {
      this.pushBox(whiteGeos, 0.78, 0.06, 0.78, spot.tx, 0.74, spot.tz);
      this.pushBox(lightMetalGeos, 0.12, 0.71, 0.12, spot.tx, 0.355, spot.tz);
      this.pushBox(redGeos, 0.44, 0.07, 0.44, spot.cx, 0.48, spot.cz);
      this.pushBox(lightMetalGeos, 0.36, 0.45, 0.36, spot.cx, 0.225, spot.cz);
    }

    // Neon Sign FAST BITE 24H di kanopi kanan
    this.foodSignMat = new THREE.MeshBasicMaterial({
      map: this.createShopBannerTexture(
        "FAST BITE — BURGER & CHICKEN",
        "#991b1b",
        "#facc15",
        "#ffffff",
      ),
    });
    this.pushBox(darkMetalGeos, 4.4, 0.72, 0.2, foodCenterX, 3.65, 9.15);
    const foodNeonFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.58),
      this.foodSignMat,
    );
    foodNeonFace.position.set(foodCenterX, 3.65, 9.26);
    extGroup.add(foodNeonFace);

    // =========================================================================
    // 3. STRUKTUR ATAP, KANOPI & PILAR SERAGAM 3 RUKO (24.4m: x -12.2 .. +12.2)
    // =========================================================================
    for (const pillarX of [-12.0, -4.0, 4.0, 12.0]) {
      this.pushBox(
        darkMetalGeos,
        0.34,
        totalBlockH,
        0.34,
        pillarX,
        totalBlockH / 2,
        9.0,
      );
      this.addCollider(pillarX, 9.0, 0.34, 0.34);
    }

    // Dak Atap & Kanopi Teras untuk 1 Deret 3 Ruko Kembar (lebar 24.4m)
    this.pushBox(cafeWallGeos, 24.4, 0.55, 14.3, 0, ceilY + 0.275, 0.1);
    this.pushBox(darkMetalGeos, 24.4, 0.22, 2.3, 0, 3.15, 8.15);
    this.pushBox(darkMetalGeos, 24.4, 0.18, 0.8, 0, ceilY + 0.08, 7.45);

    // Lampu Teras di Bawah Kanopi untuk ketiga ruko
    this.porchLampMat = new THREE.MeshBasicMaterial({ color: "#fef3c7" });
    const porchBulbGeos: THREE.BufferGeometry[] = [];
    for (const px of [-9.5, -6.2, -2.2, 1.2, 3.2, 6.2, 9.5]) {
      this.pushBox(darkMetalGeos, 0.5, 0.05, 0.2, px, 3.01, 8.2);
      this.pushBox(porchBulbGeos, 0.42, 0.03, 0.12, px, 2.985, 8.2);
    }
    extGroup.add(this.mergeGeos(porchBulbGeos, this.porchLampMat));

    // Neon Sign TYOS.NET di atas kanopi tengah
    this.neonSignMat = new THREE.MeshBasicMaterial({
      map: this.createWarnetBannerTexture(),
    });
    this.pushBox(darkMetalGeos, 4.4, 0.72, 0.2, 0, 3.65, 9.15);
    const neonFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.58),
      this.neonSignMat,
    );
    neonFace.position.set(0, 3.65, 9.26);
    extGroup.add(neonFace);

    // =========================================================================
    // 4. TERAS, TROTOAR PLONG 100%, JALAN ASPAL & DETAIL RL (Lebar 32m)
    // =========================================================================
    const porchTex = this.createTileTexture(
      "#3b4456",
      "#434d61",
      "#272f3d",
      12,
      1,
    );
    const porch = new THREE.Mesh(
      new THREE.BoxGeometry(24.4, 0.04, 2.2),
      new THREE.MeshLambertMaterial({ map: porchTex }),
    );
    porch.position.set(0, 0.02, 8.1);

    const sidewalkTex = this.createTileTexture(
      "#525c70",
      "#5e6980",
      "#333b4a",
      16,
      2,
    );
    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(32, 0.12, 2.6),
      new THREE.MeshLambertMaterial({ map: sidewalkTex }),
    );
    sidewalk.position.set(0, 0.06, 10.5);

    const curbTex = this.createCurbTexture();
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(32, 0.15, 0.22),
      new THREE.MeshLambertMaterial({ map: curbTex }),
    );
    curb.position.set(0, 0.075, 11.76);

    const asphaltTex = this.createAsphaltTexture();
    const roadGeo = new THREE.PlaneGeometry(34, 6.0);
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(
      roadGeo,
      new THREE.MeshLambertMaterial({ map: asphaltTex }),
    );
    road.position.set(0, 0.002, 14.8);

    const oppCurb = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.15, 0.22),
      new THREE.MeshLambertMaterial({ map: curbTex }),
    );
    oppCurb.position.set(0, 0.075, 17.84);

    const oppSidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.12, 2.4),
      new THREE.MeshLambertMaterial({ map: sidewalkTex }),
    );
    oppSidewalk.position.set(0, 0.06, 19.0);

    // Marka Jalan Putus-Putus (jeda di area zebra cross x = -3.4)
    for (let sx = -14; sx <= 14; sx += 3.4) {
      if (sx > -5.2 && sx < -1.6) continue;
      const stripe = new THREE.PlaneGeometry(1.6, 0.15);
      stripe.rotateX(-Math.PI / 2);
      stripe.translate(sx, 0.01, 14.8);
      yellowGeos.push(stripe);
    }

    // Zebra Cross melintang dari trotoar depan (z=11.8) ke seberang (z=17.8) di x = -3.4
    for (let zz = 12.45; zz <= 17.15; zz += 0.94) {
      const zebra = new THREE.PlaneGeometry(2.4, 0.45);
      zebra.rotateX(-Math.PI / 2);
      zebra.translate(-3.4, 0.011, zz);
      whiteGeos.push(zebra);
    }

    // Tong Sampah (mepet sudut teras dekat pilar, TIDAK di tengah trotoar)
    for (const binX of [3.45, 11.35]) {
      this.pushBox(foliageGeos, 0.4, 0.62, 0.4, binX, 0.04 + 0.31, 8.85);
      this.pushBox(darkMetalGeos, 0.44, 0.12, 0.44, binX, 0.04 + 0.68, 8.85);
      this.addCollider(binX, 8.85, 0.44, 0.44);
    }

    // 3 Tiang Lampu Jalan PJU mepet kanstin tepi jalan (z = 11.66)
    this.streetLampBulbMat = new THREE.MeshBasicMaterial({ color: "#fef08a" });
    const streetBulbGeos: THREE.BufferGeometry[] = [];
    for (const lx of [-8.0, 0.2, 8.0]) {
      this.pushBox(darkMetalGeos, 0.14, 4.4, 0.14, lx, 0.12 + 2.2, 11.66);
      this.pushBox(darkMetalGeos, 0.08, 0.08, 0.95, lx, 4.45, 12.02);
      this.pushBox(streetBulbGeos, 0.32, 0.08, 0.46, lx, 4.38, 12.32);

      const pool = new THREE.CircleGeometry(3.4, 16);
      pool.rotateX(-Math.PI / 2);
      pool.translate(lx, 0.015, 13.8);
      lightPoolGeos.push(pool);
    }
    extGroup.add(this.mergeGeos(streetBulbGeos, this.streetLampBulbMat));

    // 2 Tiang Listrik PLN Beton + Kotak Trafo + Kabel Melintang (x = -12.4 dan +12.4, z = 11.66)
    for (const poleX of [-12.4, 12.4]) {
      this.pushBox(lightMetalGeos, 0.22, 6.2, 0.22, poleX, 0.12 + 3.1, 11.66);
      this.pushBox(darkMetalGeos, 1.1, 0.08, 0.08, poleX, 5.85, 11.66);
      this.pushBox(darkMetalGeos, 1.1, 0.08, 0.08, poleX, 5.45, 11.66);
      this.pushBox(lightMetalGeos, 0.36, 0.56, 0.28, poleX, 3.6, 11.48); // Kotak Trafo/Panel
      this.addCollider(poleX, 11.66, 0.28, 0.28);
    }
    // Bentangan kabel listrik melintang sepanjang deretan ruko (x: -13 .. +13)
    for (const cz of [11.25, 11.66, 12.05]) {
      this.pushBox(cableGeos, 26.5, 0.025, 0.025, 0, 5.88, cz);
      this.pushBox(cableGeos, 26.5, 0.025, 0.025, 0, 5.48, cz);
    }

    this.lightPoolMat = new THREE.MeshBasicMaterial({
      color: "#fde047",
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    extGroup.add(this.mergeGeos(lightPoolGeos, this.lightPoolMat));

    this.streetLight = new THREE.PointLight("#fbbf24", 24, 38, 1.15);
    this.streetLight.position.set(0.2, 4.3, 12.2);
    extGroup.add(this.streetLight);

    // Bangunan Seberang Jalan (4 gedung bertingkat spanning x: -15 .. +15)
    for (let bx = -11.5; bx <= 11.5; bx += 7.6) {
      const h = 5.8 + (Math.abs(Math.round(bx)) % 3);
      this.pushBox(farBuildingGeos, 7.2, h, 3.2, bx, 0.12 + h / 2, 21.4);
      for (const wy of [2.4, 4.4]) {
        for (const wx of [-2.0, 0, 2.0]) {
          const winGeo = new THREE.PlaneGeometry(1.0, 0.85);
          winGeo.rotateY(Math.PI);
          winGeo.translate(bx + wx, wy, 19.79);
          if (Math.abs(Math.round(bx + wx + wy)) % 2 === 0) {
            litWinGeos.push(winGeo);
          } else {
            dimWinGeos.push(winGeo);
          }
        }
      }
    }

    extGroup.add(
      this.mergeGeos(
        cafeWallGeos,
        new THREE.MeshLambertMaterial({ color: "#3d2f28" }),
      ),
      this.mergeGeos(
        foodWallGeos,
        new THREE.MeshLambertMaterial({ color: "#334155" }),
      ),
      this.mergeGeos(
        darkMetalGeos,
        new THREE.MeshLambertMaterial({ color: "#1e293b" }),
      ),
      this.mergeGeos(
        lightMetalGeos,
        new THREE.MeshLambertMaterial({ color: "#64748b" }),
      ),
      this.mergeGeos(
        woodGeos,
        new THREE.MeshLambertMaterial({ color: "#b45309" }),
      ),
      this.mergeGeos(
        redGeos,
        new THREE.MeshLambertMaterial({ color: "#dc2626" }),
      ),
      this.mergeGeos(
        yellowGeos,
        new THREE.MeshBasicMaterial({ color: "#facc15" }),
      ),
      this.mergeGeos(
        whiteGeos,
        new THREE.MeshBasicMaterial({ color: "#f8fafc" }),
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
      this.mergeGeos(
        cableGeos,
        new THREE.MeshBasicMaterial({ color: "#09090b" }),
      ),
      this.mergeGeos(extMullionGeos, mullionMat),
      this.mergeGeos(extGlassGeos, glassMat),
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
    f2Y: number,
    ceilY: number,
    halfW: number,
    halfD: number,
  ) {
    const props = new THREE.Group();

    const tariffTex = this.createTariffPosterTexture();
    const tariffFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.25, 0.04),
      new THREE.MeshLambertMaterial({ color: "#09090b" }),
    );
    tariffFrame.position.set(0.8, 1.85, -halfD + 0.13);

    const tariffFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.08, 1.14),
      new THREE.MeshBasicMaterial({ map: tariffTex }),
    );
    tariffFace.position.set(0.8, 1.85, -halfD + 0.155);
    props.add(tariffFrame, tariffFace);

    for (const cy of [2.9, ceilY - 0.45]) {
      const clockBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16),
        new THREE.MeshLambertMaterial({ color: "#18181b" }),
      );
      clockBody.rotation.x = Math.PI / 2;
      clockBody.position.set(0.8, cy, -halfD + 0.14);

      const clockDial = new THREE.Mesh(
        new THREE.CircleGeometry(0.18, 16),
        new THREE.MeshBasicMaterial({ color: "#f8fafc" }),
      );
      clockDial.position.set(0.8, cy, -halfD + 0.168);
      props.add(clockBody, clockDial);
    }

    const posterThemes: Array<{ title: string; bg: string; accent: string }> = [
      { title: "CS 1.6 TOURNEY", bg: "#1e1b4b", accent: "#f59e0b" },
      { title: "NFSMW NIGHT", bg: "#0f172a", accent: "#38bdf8" },
    ];

    posterThemes.forEach((p, idx) => {
      const tex = this.createGamePosterTexture(p.title, p.bg, p.accent);
      const zPos = -3.0 + idx * 4.5;

      const rightPoster1 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 1.3),
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      rightPoster1.position.set(halfW - 0.125, 1.85, zPos);
      rightPoster1.rotation.y = -Math.PI / 2;

      const rightPoster2 = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 1.3),
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      rightPoster2.position.set(halfW - 0.125, f2Y + 1.8, zPos);
      rightPoster2.rotation.y = -Math.PI / 2;

      props.add(rightPoster1, rightPoster2);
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

  private createCafeMenuTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#1c1917";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 120);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText("KOPI AKAR — ESPRESSO BAR", 128, 24);

    ctx.font = "bold 12px monospace";
    ctx.textAlign = "left";
    const items: Array<[string, string]> = [
      ["AMERICANO / ESPRESSO", "$3"],
      ["KOPI SUSU GULA AREN", "$4"],
      ["V60 ARABICA POUR OVER", "$5"],
      ["CROISSANT & PASTRY", "$4"],
    ];
    items.forEach(([name, price], i) => {
      const y = 48 + i * 20;
      ctx.fillStyle = "#fef3c7";
      ctx.fillText(name, 16, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(price, 240, y);
      ctx.textAlign = "left";
    });

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createFastFoodMenuTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 90);

    const panels: Array<{ title: string; price: string; col: string }> = [
      { title: "DOUBLE BURGER", price: "$6", col: "#f59e0b" },
      { title: "CRISPY CHICKEN", price: "$5", col: "#ef4444" },
      { title: "FRIES & COLA", price: "$3", col: "#eab308" },
    ];

    panels.forEach((p, idx) => {
      const px = 12 + idx * 80;
      ctx.fillStyle = "#18181b";
      ctx.fillRect(px, 12, 72, 72);
      ctx.fillStyle = p.col;
      ctx.fillRect(px + 18, 20, 36, 24);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 7px monospace";
      ctx.textAlign = "center";
      ctx.fillText(p.title, px + 36, 58);
      ctx.fillStyle = "#facc15";
      ctx.font = "bold 11px monospace";
      ctx.fillText(p.price, px + 36, 74);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createShopBannerTexture(
    text: string,
    bg: string,
    border: string,
    fg: string,
  ): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 48;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 48);
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 42);
    ctx.fillStyle = fg;
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 25);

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
    repX: number,
    repY: number,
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
    tex.repeat.set(repX, repY);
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
    tex.repeat.set(18, 1);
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
    tex.repeat.set(18, 4);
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
      new THREE.BoxGeometry(2.2, 0.92, 0.66),
      darkWood,
    );
    mainBody.position.set(-2.6, 0.46, 6.3);
    const mainTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 0.06, 0.72),
      topSurface,
    );
    mainTop.position.set(-2.6, 0.95, 6.3);

    const armBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.92, 1.1),
      darkWood,
    );
    armBody.position.set(-1.83, 0.46, 5.4);
    const armTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.06, 1.14),
      topSurface,
    );
    armTop.position.set(-1.83, 0.95, 5.4);

    const opTower = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.5, 0.48),
      matteBlack,
    );
    opTower.position.set(-3.38, 1.23, 6.3);
    const opLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.14, 0.02),
      new THREE.MeshBasicMaterial({ color: "#f59e0b" }),
    );
    opLed.position.set(-3.31, 1.36, 6.055);

    const opStand = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 0.12),
      matteBlack,
    );
    opStand.position.set(-2.6, 1.04, 6.46);
    const opMonitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.44, 0.05),
      matteBlack,
    );
    opMonitor.position.set(-2.6, 1.28, 6.42);
    const opScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.38),
      new THREE.MeshBasicMaterial({ map: this.createOpPreviewTexture() }),
    );
    opScreen.position.set(-2.6, 1.28, 6.392);
    opScreen.rotation.y = Math.PI;

    const opKeyboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.025, 0.16),
      new THREE.MeshLambertMaterial({ color: "#e4e4e7" }),
    );
    opKeyboard.position.set(-2.6, 0.992, 6.12);
    const opMousepad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.01, 0.2),
      matteBlack,
    );
    opMousepad.position.set(-3.02, 0.985, 6.12);
    const opMouse = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.025, 0.11),
      new THREE.MeshLambertMaterial({ color: "#f59e0b" }),
    );
    opMouse.position.set(-3.02, 0.998, 6.12);

    const opChairSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.1, 0.5),
      new THREE.MeshLambertMaterial({ color: "#273549" }),
    );
    opChairSeat.position.set(-2.72, 0.52, 5.45);
    const opChairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.56, 0.1),
      new THREE.MeshLambertMaterial({ color: "#273549" }),
    );
    opChairBack.position.set(-2.72, 0.82, 5.25);
    const opChairBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.48, 0.14),
      matteBlack,
    );
    opChairBase.position.set(-2.72, 0.24, 5.45);

    const cashRegister = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.34),
      matteBlack,
    );
    cashRegister.position.set(-1.83, 1.05, 5.25);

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
    );
    scene.add(this.opCounterGroup);
  }

  public setAtmosphere(mode: AtmosphereMode) {
    const isNight = mode === "night" || mode === "dusk";
    if (this.streetLight) this.streetLight.intensity = isNight ? 24 : 0.4;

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
      this.lightPoolMat.opacity = isNight ? 0.12 : 0.0;
    }
    if (this.neonSignMat) {
      this.neonSignMat.color.set(isNight ? "#ffffff" : "#cbd5e1");
    }
    if (this.cafeSignMat) {
      this.cafeSignMat.color.set(isNight ? "#ffffff" : "#cbd5e1");
    }
    if (this.foodSignMat) {
      this.foodSignMat.color.set(isNight ? "#ffffff" : "#cbd5e1");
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
    ctx.font = "bold 22px monospace";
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

  public updateHover(
    floor: number,
    x: number,
    z: number,
    canPlace: boolean,
    rot: number,
  ) {
    this.hoverGroup.visible = true;
    this.hoverGroup.position.set(x, floor * 3.5 + 0.03, z);
    this.hoverGroup.rotation.y = rot * (Math.PI / 2);
    this.hoverMat.color.set(canPlace ? "#22c55e" : "#ef4444");
    this.arrowMat.color.set(canPlace ? "#fbbf24" : "#fca5a5");
  }

  public hideHover() {
    this.hoverGroup.visible = false;
  }
}
