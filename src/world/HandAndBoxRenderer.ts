import * as THREE from "three";
import {
  ALL_ITEM_IDS,
  GameState,
  type GroundItem,
  ITEM_CATALOG,
  type ItemId,
  type ParcelBox,
} from "../core/GameState";
import { getSurfaceHeight } from "./RoomBuilder";

export class HandAndBoxRenderer {
  private readonly maxBoxes = 50;
  private readonly maxGround = 80;

  public boxMesh: THREE.InstancedMesh;
  private tapeMesh: THREE.InstancedMesh;
  private boxLabelMeshes = new Map<ItemId, THREE.InstancedMesh>();

  private groundMeshes = new Map<ItemId, THREE.InstancedMesh>();
  private groundIndexToItem = new Map<ItemId, GroundItem[]>();

  private dummy = new THREE.Object3D();
  private handRoot: THREE.Group;
  private handModels = new Map<ItemId, THREE.Object3D>();

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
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

    const labelGeo = new THREE.PlaneGeometry(0.46, 0.22);
    for (const id of ALL_ITEM_IDS) {
      const tex = this.createBoxLabelTexture(id);
      const inst = new THREE.InstancedMesh(
        labelGeo,
        new THREE.MeshBasicMaterial({ map: tex }),
        this.maxBoxes * 2,
      );
      inst.count = 0;
      this.boxLabelMeshes.set(id, inst);
      scene.add(inst);

      const gMesh = this.createGroundMeshForItem(id);
      gMesh.count = 0;
      this.groundMeshes.set(id, gMesh);
      this.groundIndexToItem.set(id, []);
      scene.add(gMesh);
    }

    this.handRoot = new THREE.Group();
    this.handRoot.position.set(0.42, -0.34, -0.68);
    this.handRoot.rotation.set(0.12, -0.35, 0.05);
    camera.add(this.handRoot);

    for (const id of ALL_ITEM_IDS) {
      const vm = this.buildViewmodel(id);
      vm.visible = false;
      this.handModels.set(id, vm);
      this.handRoot.add(vm);
    }
  }

  private getItemColor(id: ItemId): string {
    if (id.endsWith("_t1") || id === "tv_small" || id === "arcade_classic") {
      return id.startsWith("chair")
        ? "#2563eb"
        : id.startsWith("desk")
          ? "#92400e"
          : id === "arcade_classic"
            ? "#1d4ed8"
            : "#a8a29e";
    }
    if (id.endsWith("_t3") || id === "ps5" || id === "arcade_rhythm") {
      return id === "ps5"
        ? "#f8fafc"
        : id === "arcade_rhythm"
          ? "#4c1d95"
          : "#09090b";
    }
    if (id === "sofa_single") return "#b45309";
    if (id === "sofa_double" || id === "arcade_fighter") return "#dc2626";
    if (id === "tv_stand") return "#4b382a";
    if (id === "headset") return "#f59e0b";
    if (id === "fan") return "#0e7490";
    return "#18181b";
  }

  private createGroundMeshForItem(id: ItemId): THREE.InstancedMesh {
    const cat = ITEM_CATALOG[id].category;
    const mat = new THREE.MeshLambertMaterial({
      color: this.getItemColor(id),
    });

    let geo: THREE.BufferGeometry;
    switch (cat) {
      case "desk":
      case "tv_stand":
        geo = new THREE.BoxGeometry(1.3, 0.08, 0.72);
        break;
      case "chair":
        geo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        break;
      case "sofa":
        geo = new THREE.BoxGeometry(
          id === "sofa_double" ? 1.3 : 0.75,
          0.42,
          0.62,
        );
        break;
      case "pc":
        geo = new THREE.BoxGeometry(0.24, 0.48, 0.46);
        break;
      case "monitor":
      case "tv":
        geo = new THREE.BoxGeometry(
          id === "monitor_t3" || id === "tv_large" ? 1.05 : 0.72,
          0.46,
          0.06,
        );
        break;
      case "console":
        geo = new THREE.BoxGeometry(0.32, 0.1, 0.32);
        break;
      case "arcade":
        geo = new THREE.BoxGeometry(0.75, 1.65, 0.68);
        break;
      case "keyboard":
        geo = new THREE.BoxGeometry(0.46, 0.035, 0.18);
        break;
      case "mouse":
        geo = new THREE.BoxGeometry(0.11, 0.04, 0.16);
        break;
      case "headset":
        geo = new THREE.TorusGeometry(0.12, 0.028, 8, 16, Math.PI);
        break;
      case "fan":
        geo = new THREE.CylinderGeometry(0.13, 0.13, 0.07, 16);
        break;
    }

    return new THREE.InstancedMesh(geo, mat, this.maxGround);
  }

  private buildViewmodel(id: ItemId): THREE.Object3D {
    const cat = ITEM_CATALOG[id].category;
    const col = this.getItemColor(id);
    const mat = new THREE.MeshLambertMaterial({ color: col });
    const g = new THREE.Group();

    if (cat === "desk" || cat === "tv_stand") {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.28), mat));
    } else if (cat === "chair" || cat === "sofa") {
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(id === "sofa_double" ? 0.42 : 0.25, 0.08, 0.22),
        mat,
      );
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(id === "sofa_double" ? 0.42 : 0.25, 0.22, 0.05),
        mat,
      );
      back.position.set(0, 0.12, 0.09);
      g.add(seat, back);
    } else if (cat === "pc") {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.32), mat);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.26, 0.01),
        new THREE.MeshBasicMaterial({
          color: id === "pc_t3" ? "#22d3ee" : "#f59e0b",
        }),
      );
      led.position.set(-0.06, 0, 0.162);
      g.add(body, led);
    } else if (cat === "monitor" || cat === "tv") {
      const w = id === "monitor_t3" || id === "tv_large" ? 0.56 : 0.42;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.27, 0.03), mat);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(w - 0.04, 0.23),
        new THREE.MeshBasicMaterial({ color: "#38bdf8" }),
      );
      screen.position.z = 0.017;
      g.add(body, screen);
    } else if (cat === "console") {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(
          id === "ps5" ? 0.1 : 0.26,
          id === "ps5" ? 0.32 : 0.08,
          0.24,
        ),
        mat,
      );
      const accent = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.24, 0.25),
        new THREE.MeshBasicMaterial({ color: "#38bdf8" }),
      );
      g.add(body, accent);
    } else if (cat === "arcade") {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.22), mat);
      const marquee = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.06, 0.02),
        new THREE.MeshBasicMaterial({ color: "#facc15" }),
      );
      marquee.position.set(0, 0.2, 0.115);
      g.add(body, marquee);
    } else if (cat === "keyboard") {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.14), mat));
    } else if (cat === "mouse") {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.14), mat));
    } else if (cat === "headset") {
      g.add(
        new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 16, Math.PI), mat),
      );
    } else if (cat === "fan") {
      const cage = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16),
        mat,
      );
      cage.rotation.x = Math.PI / 2;
      g.add(cage);
    }

    return g;
  }

  private createCardboardTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#b88655";
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = "#8c6137";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 60, 60);
    ctx.fillStyle = "#a67546";
    ctx.fillRect(0, 31, 64, 2);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createBoxLabelTexture(item: ItemId): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#f5f0e6";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);

    const info = ITEM_CATALOG[item];
    ctx.fillStyle =
      info.stationKind === "arcade"
        ? "#7c3aed"
        : info.stationKind === "console"
          ? "#dc2626"
          : info.isSmall
            ? "#0284c7"
            : "#d97706";
    ctx.fillRect(12, 12, 232, 28);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      info.stationKind === "arcade"
        ? "MESIN ARCADE"
        : info.stationKind === "console"
          ? "PERANGKAT CONSOLE"
          : info.isSmall
            ? "ITEM KECIL (TAS)"
            : "KOMPONEN PC",
      128,
      26,
    );

    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 20px monospace";
    ctx.fillText(info.label.toUpperCase(), 128, 76);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  public sync(state: GameState) {
    const labelCounts = new Map<ItemId, number>();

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

      const labelMesh = this.boxLabelMeshes.get(b.item);
      if (labelMesh) {
        const cur = labelCounts.get(b.item) ?? 0;
        this.dummy.position.set(b.x, baseY + 0.22, b.z + 0.282);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.updateMatrix();
        labelMesh.setMatrixAt(cur, this.dummy.matrix);

        this.dummy.position.set(b.x, baseY + 0.22, b.z - 0.282);
        this.dummy.rotation.set(0, Math.PI, 0);
        this.dummy.updateMatrix();
        labelMesh.setMatrixAt(cur + 1, this.dummy.matrix);
        labelCounts.set(b.item, cur + 2);
      }
    }

    this.boxMesh.count = boxCount;
    this.boxMesh.instanceMatrix.needsUpdate = true;
    if (boxCount > 0) this.boxMesh.computeBoundingSphere();

    this.tapeMesh.count = boxCount;
    this.tapeMesh.instanceMatrix.needsUpdate = true;
    if (boxCount > 0) this.tapeMesh.computeBoundingSphere();

    for (const id of ALL_ITEM_IDS) {
      const m = this.boxLabelMeshes.get(id)!;
      const c = labelCounts.get(id) ?? 0;
      m.count = c;
      m.instanceMatrix.needsUpdate = true;
      if (c > 0) m.computeBoundingSphere();

      this.groundIndexToItem.set(id, []);
    }

    for (const g of state.groundItems) {
      const list = this.groundIndexToItem.get(g.item);
      const mesh = this.groundMeshes.get(g.item);
      if (!list || !mesh || list.length >= this.maxGround) continue;
      const idx = list.length;
      list.push(g);

      const cat = ITEM_CATALOG[g.item].category;
      const yOffset =
        getSurfaceHeight(g.floor ?? 0, g.x, g.z) + this.getGroundYOffset(cat);
      this.dummy.position.set(g.x, yOffset, g.z);
      this.dummy.rotation.set(cat === "fan" ? Math.PI / 2 : 0, g.rotY, 0);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(idx, this.dummy.matrix);
    }

    for (const id of ALL_ITEM_IDS) {
      const m = this.groundMeshes.get(id)!;
      const c = this.groundIndexToItem.get(id)!.length;
      m.count = c;
      m.instanceMatrix.needsUpdate = true;
      if (c > 0) m.computeBoundingSphere();
    }

    const held = state.getActiveHandItem();
    for (const id of ALL_ITEM_IDS) {
      const vm = this.handModels.get(id);
      if (vm) vm.visible = id === held;
    }
  }

  private getGroundYOffset(cat: string): number {
    switch (cat) {
      case "desk":
      case "tv_stand":
      case "keyboard":
      case "mouse":
      case "headset":
      case "fan":
        return 0.04;
      case "console":
        return 0.06;
      case "chair":
      case "pc":
      case "monitor":
      case "tv":
      case "sofa":
        return 0.24;
      case "arcade":
        return 0.82;
      default:
        return 0.1;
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

    for (const id of ALL_ITEM_IDS) {
      const mesh = this.groundMeshes.get(id)!;
      if (mesh.count === 0) continue;
      const hits = raycaster.intersectObject(mesh);
      if (
        hits.length > 0 &&
        hits[0].instanceId !== undefined &&
        hits[0].distance < closestDist
      ) {
        const item = this.groundIndexToItem.get(id)?.[hits[0].instanceId];
        if (item) {
          closestDist = hits[0].distance;
          found = item;
        }
      }
    }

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
