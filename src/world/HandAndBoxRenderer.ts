import * as THREE from "three";
import {
  type ComponentType,
  GameState,
  type GroundItem,
  ITEM_CATALOG,
  type ParcelBox,
  SMALL_ITEMS,
} from "../core/GameState";
import { getSurfaceHeight } from "./RoomBuilder";

const ALL_TYPES: ComponentType[] = [
  "desk",
  "chair",
  "pc",
  "monitor",
  "keyboard",
  "mouse",
  "headset",
  "fan",
];

export class HandAndBoxRenderer {
  private readonly maxBoxes = 50;
  private readonly maxGround = 80;

  public boxMesh: THREE.InstancedMesh;
  private tapeMesh: THREE.InstancedMesh;
  private boxLabelMeshes: Record<ComponentType, THREE.InstancedMesh>;

  private groundMeshes: Record<ComponentType, THREE.InstancedMesh>;
  private groundIndexToItem: Record<ComponentType, GroundItem[]> = {
    desk: [],
    chair: [],
    pc: [],
    monitor: [],
    keyboard: [],
    mouse: [],
    headset: [],
    fan: [],
  };

  private dummy = new THREE.Object3D();
  private handRoot: THREE.Group;
  private handModels: Record<ComponentType, THREE.Object3D>;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    // 1. Kardus Paket bertekstur karton piksel 64x64 + lakban
    this.boxMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.56, 0.44, 0.56),
      new THREE.MeshLambertMaterial({ map: this.createCardboardTexture() }),
      this.maxBoxes,
    );
    this.tapeMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.57, 0.015, 0.11),
      new THREE.MeshLambertMaterial({ color: "#ede0c8" }),
      this.maxBoxes,
    );
    this.boxMesh.count = 0;
    this.tapeMesh.count = 0;
    scene.add(this.boxMesh, this.tapeMesh);

    // 2. Stiker Label Nama Isi Box (sisi depan & belakang tiap kardus)
    this.boxLabelMeshes = {} as Record<ComponentType, THREE.InstancedMesh>;
    const labelGeo = new THREE.PlaneGeometry(0.46, 0.22);
    ALL_TYPES.forEach((type) => {
      const tex = this.createBoxLabelTexture(type);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const inst = new THREE.InstancedMesh(labelGeo, mat, this.maxBoxes * 2);
      inst.count = 0;
      this.boxLabelMeshes[type] = inst;
      scene.add(inst);
    });

    // 3. Barang Tergeletak di Lantai / Teras (Ground Items bertekstur 64x64)
    this.groundMeshes = {
      desk: new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.35, 0.08, 0.75),
        new THREE.MeshLambertMaterial({ map: this.createWoodTexture() }),
        this.maxGround,
      ),
      chair: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.52, 0.52, 0.52),
        new THREE.MeshLambertMaterial({ map: this.createChairTexture() }),
        this.maxGround,
      ),
      pc: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.24, 0.48, 0.46),
        new THREE.MeshLambertMaterial({ map: this.createPCTexture() }),
        this.maxGround,
      ),
      monitor: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.72, 0.44, 0.06),
        new THREE.MeshLambertMaterial({ color: "#18181b" }),
        this.maxGround,
      ),
      keyboard: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.46, 0.035, 0.18),
        new THREE.MeshLambertMaterial({ map: this.createKeyboardTexture() }),
        this.maxGround,
      ),
      mouse: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.11, 0.04, 0.16),
        new THREE.MeshLambertMaterial({ color: "#18181b" }),
        this.maxGround,
      ),
      headset: new THREE.InstancedMesh(
        new THREE.TorusGeometry(0.12, 0.028, 8, 16, Math.PI),
        new THREE.MeshLambertMaterial({ color: "#f59e0b" }),
        this.maxGround,
      ),
      fan: new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.07, 16),
        new THREE.MeshLambertMaterial({ map: this.createFanTexture() }),
        this.maxGround,
      ),
    };

    ALL_TYPES.forEach((type) => {
      const m = this.groundMeshes[type];
      m.count = 0;
      scene.add(m);
    });

    // 4. Viewmodel Item Low-Poly Multi-Part di Tangan
    this.handRoot = new THREE.Group();
    this.handRoot.position.set(0.42, -0.34, -0.68);
    this.handRoot.rotation.set(0.12, -0.35, 0.05);
    camera.add(this.handRoot);

    this.handModels = {
      desk: this.buildDeskViewmodel(),
      chair: this.buildChairViewmodel(),
      pc: this.buildPCViewmodel(),
      monitor: this.buildMonitorViewmodel(),
      keyboard: this.buildKeyboardViewmodel(),
      mouse: this.buildMouseViewmodel(),
      headset: this.buildHeadsetViewmodel(),
      fan: this.buildFanViewmodel(),
    };

    ALL_TYPES.forEach((k) => {
      this.handModels[k].visible = false;
      this.handRoot.add(this.handModels[k]);
    });
  }

  private makeTex(
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D) => void,
  ): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    draw(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createCardboardTexture(): THREE.CanvasTexture {
    return this.makeTex(64, 64, (ctx) => {
      ctx.fillStyle = "#b88655";
      ctx.fillRect(0, 0, 64, 64);

      // Serat karton & lipatan pinggir
      ctx.strokeStyle = "#8c6137";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 60, 60);

      ctx.fillStyle = "#a67546";
      ctx.fillRect(0, 31, 64, 2);

      // Stamp icon fragile & kode gudang di pojok bawah
      ctx.fillStyle = "#7c2d12";
      ctx.fillRect(6, 48, 8, 10);
      ctx.fillRect(17, 48, 8, 10);
      ctx.fillStyle = "#451a03";
      ctx.fillRect(42, 52, 16, 4);
    });
  }

  private createWoodTexture(): THREE.CanvasTexture {
    return this.makeTex(64, 64, (ctx) => {
      ctx.fillStyle = "#4b382a";
      ctx.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? "#574131" : "#3f2e22";
        ctx.fillRect(0, y, 64, 2);
      }
    });
  }

  private createChairTexture(): THREE.CanvasTexture {
    return this.makeTex(64, 64, (ctx) => {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(0, 0, 8, 64);
      ctx.fillRect(56, 0, 8, 64);
    });
  }

  private createPCTexture(): THREE.CanvasTexture {
    return this.makeTex(64, 64, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(8, 8, 48, 48);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(20, 20, 12, 12);
    });
  }

  private createKeyboardTexture(): THREE.CanvasTexture {
    return this.makeTex(64, 32, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 64, 32);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 14; c++) {
          ctx.fillStyle = r === 0 && c === 0 ? "#f59e0b" : "#d4d4d8";
          ctx.fillRect(3 + c * 4, 4 + r * 6, 3, 4);
        }
      }
    });
  }

  private createFanTexture(): THREE.CanvasTexture {
    return this.makeTex(64, 64, (ctx) => {
      ctx.fillStyle = "#0e7490";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(28, 10, 8, 44);
      ctx.fillRect(10, 28, 44, 8);
    });
  }

  private buildDeskViewmodel(): THREE.Group {
    const g = new THREE.Group();
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.035, 0.28),
      new THREE.MeshLambertMaterial({ map: this.createWoodTexture() }),
    );
    const legMat = new THREE.MeshLambertMaterial({ color: "#1e293b" });
    for (const [x, z] of [
      [-0.2, -0.11],
      [0.2, -0.11],
      [-0.2, 0.11],
      [0.2, 0.11],
    ]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.18, 0.025),
        legMat,
      );
      leg.position.set(x, -0.1, z);
      g.add(leg);
    }
    g.add(top);
    return g;
  }

  private buildChairViewmodel(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({
      map: this.createChairTexture(),
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.24), mat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.26, 0.045), mat);
    back.position.set(0, 0.14, 0.1);
    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.14, 0.05),
      new THREE.MeshLambertMaterial({ color: "#1e293b" }),
    );
    stem.position.set(0, -0.09, 0);
    g.add(seat, back, stem);
    return g;
  }

  private buildPCViewmodel(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.34, 0.32),
      new THREE.MeshLambertMaterial({ map: this.createPCTexture() }),
    );
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.26, 0.01),
      new THREE.MeshBasicMaterial({ color: "#f59e0b" }),
    );
    led.position.set(-0.06, 0, 0.162);
    g.add(body, led);
    return g;
  }

  private buildMonitorViewmodel(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.27, 0.03),
      new THREE.MeshLambertMaterial({ color: "#18181b" }),
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 0.23),
      new THREE.MeshBasicMaterial({ color: "#38bdf8" }),
    );
    screen.position.z = 0.017;
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, 0.03),
      new THREE.MeshLambertMaterial({ color: "#1e293b" }),
    );
    stand.position.set(0, -0.16, -0.01);
    g.add(body, screen, stand);
    return g;
  }

  private buildKeyboardViewmodel(): THREE.Mesh {
    return new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.025, 0.14),
      new THREE.MeshLambertMaterial({ map: this.createKeyboardTexture() }),
    );
  }

  private buildMouseViewmodel(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.035, 0.14),
      new THREE.MeshLambertMaterial({ color: "#18181b" }),
    );
    const wheel = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.015, 0.03),
      new THREE.MeshBasicMaterial({ color: "#f59e0b" }),
    );
    wheel.position.set(0, 0.018, -0.03);
    g.add(body, wheel);
    return g;
  }

  private buildHeadsetViewmodel(): THREE.Group {
    const g = new THREE.Group();
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.1, 0.02, 8, 16, Math.PI),
      new THREE.MeshLambertMaterial({ color: "#27272a" }),
    );
    const cupMat = new THREE.MeshLambertMaterial({ color: "#f59e0b" });
    const cupL = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.08, 0.07),
      cupMat,
    );
    cupL.position.set(-0.095, -0.02, 0);
    const cupR = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.08, 0.07),
      cupMat,
    );
    cupR.position.set(0.095, -0.02, 0);
    g.add(band, cupL, cupR);
    return g;
  }

  private buildFanViewmodel(): THREE.Group {
    const g = new THREE.Group();
    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16),
      new THREE.MeshLambertMaterial({ map: this.createFanTexture() }),
    );
    cage.rotation.x = Math.PI / 2;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.03, 0.1),
      new THREE.MeshLambertMaterial({ color: "#1e293b" }),
    );
    base.position.set(0, -0.11, 0);
    g.add(cage, base);
    return g;
  }

  private createBoxLabelTexture(item: ComponentType): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#f5f0e6";
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);

    const isSmall = SMALL_ITEMS.has(item);
    ctx.fillStyle = isSmall ? "#0284c7" : "#d97706";
    ctx.fillRect(12, 12, 232, 28);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isSmall ? "PAKET ITEM KECIL" : "PAKET BARANG BESAR", 128, 26);

    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 28px monospace";
    ctx.fillText(ITEM_CATALOG[item].label.toUpperCase(), 128, 76);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  public sync(state: GameState) {
    const labelCounts: Record<ComponentType, number> = {
      desk: 0,
      chair: 0,
      pc: 0,
      monitor: 0,
      keyboard: 0,
      mouse: 0,
      headset: 0,
      fan: 0,
    };

    const boxCount = Math.min(state.boxes.length, this.maxBoxes);
    for (let i = 0; i < boxCount; i++) {
      const b = state.boxes[i];
      const baseY = getSurfaceHeight(b.floor ?? 0, b.x, b.z);

      this.dummy.position.set(b.x, baseY + 0.22, b.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.boxMesh.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(b.x, baseY + 0.445, b.z);
      this.dummy.updateMatrix();
      this.tapeMesh.setMatrixAt(i, this.dummy.matrix);

      const labelMesh = this.boxLabelMeshes[b.item];
      const idxFront = labelCounts[b.item]++;
      this.dummy.position.set(b.x, baseY + 0.22, b.z + 0.282);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      labelMesh.setMatrixAt(idxFront, this.dummy.matrix);

      const idxBack = labelCounts[b.item]++;
      this.dummy.position.set(b.x, baseY + 0.22, b.z - 0.282);
      this.dummy.rotation.set(0, Math.PI, 0);
      this.dummy.updateMatrix();
      labelMesh.setMatrixAt(idxBack, this.dummy.matrix);
    }

    this.boxMesh.count = boxCount;
    this.boxMesh.instanceMatrix.needsUpdate = true;
    this.boxMesh.computeBoundingSphere();

    this.tapeMesh.count = boxCount;
    this.tapeMesh.instanceMatrix.needsUpdate = true;
    this.tapeMesh.computeBoundingSphere();

    ALL_TYPES.forEach((type) => {
      const m = this.boxLabelMeshes[type];
      m.count = labelCounts[type];
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });

    ALL_TYPES.forEach((type) => {
      this.groundIndexToItem[type] = [];
    });

    for (const g of state.groundItems) {
      const list = this.groundIndexToItem[g.item];
      if (list.length >= this.maxGround) continue;
      const idx = list.length;
      list.push(g);

      const yOffset =
        getSurfaceHeight(g.floor ?? 0, g.x, g.z) +
        this.getGroundYOffset(g.item);
      this.dummy.position.set(g.x, yOffset, g.z);
      this.dummy.rotation.set(g.item === "fan" ? Math.PI / 2 : 0, g.rotY, 0);
      this.dummy.updateMatrix();
      this.groundMeshes[g.item].setMatrixAt(idx, this.dummy.matrix);
    }

    ALL_TYPES.forEach((type) => {
      const m = this.groundMeshes[type];
      m.count = this.groundIndexToItem[type].length;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });

    const held = state.getActiveHandItem();
    ALL_TYPES.forEach((k) => {
      this.handModels[k].visible = k === held;
    });
  }

  private getGroundYOffset(item: ComponentType): number {
    switch (item) {
      case "desk":
        return 0.04;
      case "chair":
        return 0.26;
      case "pc":
        return 0.24;
      case "monitor":
        return 0.22;
      case "keyboard":
      case "mouse":
        return 0.02;
      case "headset":
        return 0.03;
      case "fan":
        return 0.04;
    }
  }

  public findTargetedBox(
    raycaster: THREE.Raycaster,
    state: GameState,
  ): ParcelBox | null {
    if (this.boxMesh.count === 0) return null;
    const hits = raycaster.intersectObject(this.boxMesh);
    if (hits.length > 0 && hits[0].instanceId !== undefined) {
      return state.boxes[hits[0].instanceId] ?? null;
    }
    return null;
  }

  public findTargetedGroundItem(raycaster: THREE.Raycaster): GroundItem | null {
    let closestDist = Infinity;
    let found: GroundItem | null = null;

    ALL_TYPES.forEach((type) => {
      const mesh = this.groundMeshes[type];
      if (mesh.count === 0) return;
      const hits = raycaster.intersectObject(mesh);
      if (
        hits.length > 0 &&
        hits[0].instanceId !== undefined &&
        hits[0].distance < closestDist
      ) {
        const item = this.groundIndexToItem[type][hits[0].instanceId];
        if (item) {
          closestDist = hits[0].distance;
          found = item;
        }
      }
    });

    return found;
  }

  public updateBob(elapsedTime: number, isMoving: boolean) {
    const freq = isMoving ? 9 : 2;
    const ampY = isMoving ? 0.018 : 0.004;
    const ampX = isMoving ? 0.012 : 0.002;
    this.handRoot.position.y = -0.34 + Math.sin(elapsedTime * freq) * ampY;
    this.handRoot.position.x =
      0.42 + Math.cos(elapsedTime * (freq * 0.5)) * ampX;
  }
}
