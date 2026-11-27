import * as THREE from "three";
import {
  type ComponentType,
  GameState,
  type GroundItem,
  ITEM_CATALOG,
  type ParcelBox,
  SMALL_ITEMS,
} from "../core/GameState";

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

  // Mesh untuk barang-barang yang tergeletak di lantai setelah dus dibuka / di-drop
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
    // 1. Kardus Paket
    this.boxMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.56, 0.44, 0.56),
      new THREE.MeshLambertMaterial({ color: "#b48352" }),
      this.maxBoxes,
    );
    this.tapeMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.57, 0.015, 0.11),
      new THREE.MeshLambertMaterial({ color: "#e7d5b8" }),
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

    // 3. Barang Tergeletak di Lantai (Ground Items)
    this.groundMeshes = {
      desk: new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.35, 0.08, 0.75),
        new THREE.MeshLambertMaterial({ color: "#52525b" }),
        this.maxGround,
      ),
      chair: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.52, 0.52, 0.52),
        new THREE.MeshLambertMaterial({ color: "#dc2626" }),
        this.maxGround,
      ),
      pc: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.24, 0.48, 0.46),
        new THREE.MeshLambertMaterial({ color: "#18181b" }),
        this.maxGround,
      ),
      monitor: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.72, 0.44, 0.06),
        new THREE.MeshLambertMaterial({ color: "#27272a" }),
        this.maxGround,
      ),
      keyboard: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.46, 0.035, 0.18),
        new THREE.MeshLambertMaterial({ color: "#e4e4e7" }),
        this.maxGround,
      ),
      mouse: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.11, 0.04, 0.16),
        new THREE.MeshLambertMaterial({ color: "#f43f5e" }),
        this.maxGround,
      ),
      headset: new THREE.InstancedMesh(
        new THREE.TorusGeometry(0.12, 0.028, 8, 16, Math.PI),
        new THREE.MeshLambertMaterial({ color: "#a855f7" }),
        this.maxGround,
      ),
      fan: new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.07, 16),
        new THREE.MeshLambertMaterial({ color: "#22d3ee" }),
        this.maxGround,
      ),
    };

    ALL_TYPES.forEach((type) => {
      const m = this.groundMeshes[type];
      m.count = 0;
      scene.add(m);
    });

    // 4. Viewmodel Item di Tangan
    this.handRoot = new THREE.Group();
    this.handRoot.position.set(0.42, -0.34, -0.68);
    this.handRoot.rotation.set(0.12, -0.35, 0.05);
    camera.add(this.handRoot);

    this.handModels = {
      desk: new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.04, 0.28),
        new THREE.MeshLambertMaterial({ color: "#52525b" }),
      ),
      chair: new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshLambertMaterial({ color: "#dc2626" }),
      ),
      pc: new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.34, 0.32),
        new THREE.MeshLambertMaterial({ color: "#18181b" }),
      ),
      monitor: this.buildMonitorViewmodel(),
      keyboard: new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.025, 0.14),
        new THREE.MeshLambertMaterial({ color: "#e4e4e7" }),
      ),
      mouse: new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.035, 0.14),
        new THREE.MeshLambertMaterial({ color: "#f43f5e" }),
      ),
      headset: new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.025, 8, 16, Math.PI),
        new THREE.MeshLambertMaterial({ color: "#a855f7" }),
      ),
      fan: this.buildFanViewmodel(),
    };

    ALL_TYPES.forEach((k) => {
      this.handModels[k].visible = false;
      this.handRoot.add(this.handModels[k]);
    });
  }

  private createBoxLabelTexture(item: ComponentType): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;

    // Stiker kertas retro krem
    ctx.fillStyle = "#f5f0e6";
    ctx.fillRect(0, 0, 256, 128);

    // Garis tepi hitam tegas
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);

    // Strip header kategori
    const isSmall = SMALL_ITEMS.has(item);
    ctx.fillStyle = isSmall ? "#0284c7" : "#d97706";
    ctx.fillRect(12, 12, 232, 28);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isSmall ? "PAKET ITEM KECIL" : "PAKET BARANG BESAR", 128, 26);

    // Nama item besar di tengah stiker
    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 28px monospace";
    ctx.fillText(ITEM_CATALOG[item].label.toUpperCase(), 128, 76);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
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
    g.add(body, screen);
    return g;
  }

  private buildFanViewmodel(): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16),
      new THREE.MeshLambertMaterial({ color: "#22d3ee" }),
    );
    m.rotation.x = Math.PI / 2;
    return m;
  }

  public sync(state: GameState) {
    // 1. Sync Kardus & Stiker Label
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
      this.dummy.position.set(b.x, 0.22, b.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.boxMesh.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(b.x, 0.445, b.z);
      this.dummy.updateMatrix();
      this.tapeMesh.setMatrixAt(i, this.dummy.matrix);

      // Pasang 2 stiker label (sisi +Z dan -Z)
      const labelMesh = this.boxLabelMeshes[b.item];
      const idxFront = labelCounts[b.item]++;
      this.dummy.position.set(b.x, 0.22, b.z + 0.282);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      labelMesh.setMatrixAt(idxFront, this.dummy.matrix);

      const idxBack = labelCounts[b.item]++;
      this.dummy.position.set(b.x, 0.22, b.z - 0.282);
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

    // 2. Sync Barang Tergeletak di Lantai (Ground Items)
    ALL_TYPES.forEach((type) => {
      this.groundIndexToItem[type] = [];
    });

    for (const g of state.groundItems) {
      const list = this.groundIndexToItem[g.item];
      if (list.length >= this.maxGround) continue;
      const idx = list.length;
      list.push(g);

      const yOffset = this.getGroundYOffset(g.item);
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

    // 3. Sync Item di Tangan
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

  // Raycast khusus Kardus Paket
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

  // Raycast khusus Barang Tergeletak di Lantai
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
