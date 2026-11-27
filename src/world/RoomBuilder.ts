import * as THREE from "three";
import { GameState } from "../core/GameState";

export class RoomBuilder {
  public floorMesh: THREE.Mesh;
  public opCounterGroup: THREE.Group;
  public doorSignGroup: THREE.Group;

  private doorSignPivot: THREE.Group;
  private targetSignRotY = 0;
  private signSwingVel = 0;

  private hoverGroup: THREE.Group;
  private hoverMat: THREE.MeshBasicMaterial;
  private arrowMat: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene, state: GameState) {
    const size = state.roomSize;
    const wallHeight = 3.4;

    const floorGeo = new THREE.PlaneGeometry(size, size);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshLambertMaterial({ color: "#1b1f26" });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    scene.add(this.floorMesh);

    const grid = new THREE.GridHelper(
      size,
      state.gridCount,
      "#334155",
      "#232832",
    );
    grid.position.y = 0.01;
    scene.add(grid);

    const ceilingGeo = new THREE.PlaneGeometry(size, size);
    ceilingGeo.rotateX(Math.PI / 2);
    const ceiling = new THREE.Mesh(
      ceilingGeo,
      new THREE.MeshLambertMaterial({ color: "#101318" }),
    );
    ceiling.position.y = wallHeight;
    scene.add(ceiling);

    const wallMat = new THREE.MeshLambertMaterial({ color: "#151820" });
    const half = size / 2;
    [
      { w: size, d: 0.2, x: 0, z: -half },
      { w: size, d: 0.2, x: 0, z: half },
      { w: 0.2, d: size, x: -half, z: 0 },
      { w: 0.2, d: size, x: half, z: 0 },
    ].forEach((w) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w.w, wallHeight, w.d),
        wallMat,
      );
      mesh.position.set(w.x, wallHeight / 2, w.z);
      scene.add(mesh);
    });

    // --- PINTU MASUK + PAPAN GANTUNGAN OPEN / CLOSED ---
    const doorX = 0.95;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.3, 0.22),
      new THREE.MeshLambertMaterial({ color: "#292524" }),
    );
    door.position.set(doorX, 1.15, half - 0.02);
    scene.add(door);

    const frameMat = new THREE.MeshLambertMaterial({ color: "#18181b" });
    const doorFrameTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.08, 0.26),
      frameMat,
    );
    doorFrameTop.position.set(doorX, 2.32, half - 0.02);
    const doorHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.16, 0.08),
      new THREE.MeshLambertMaterial({ color: "#a1a1aa" }),
    );
    doorHandle.position.set(doorX - 0.52, 1.05, half - 0.15);
    scene.add(doorFrameTop, doorHandle);

    // Papan Gantungan Open/Closed di tengah pintu
    this.doorSignGroup = new THREE.Group();
    this.doorSignGroup.position.set(doorX, 1.46, half - 0.17);

    const peg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.06, 8),
      new THREE.MeshLambertMaterial({ color: "#d4d4d8" }),
    );
    peg.rotation.x = Math.PI / 2;
    peg.position.set(0, 0.2, 0.02);
    this.doorSignGroup.add(peg);

    this.doorSignPivot = new THREE.Group();
    this.targetSignRotY = state.isShopOpen ? Math.PI : 0;
    this.doorSignPivot.rotation.y = this.targetSignRotY;

    const cordMat = new THREE.MeshBasicMaterial({ color: "#d6d3d1" });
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
    closedFace.position.z = -0.015;
    closedFace.rotation.y = Math.PI;

    const openFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.2),
      new THREE.MeshBasicMaterial({
        map: this.createSignTexture("OPEN / BUKA", "#22c55e"),
      }),
    );
    openFace.position.z = 0.015;

    const signHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.36, 0.12),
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

    // --- MEJA OP BENTUK L BOOTH (SAMBUNGAN PRESISI & MENGHADAP PINTU) ---
    this.opCounterGroup = new THREE.Group();
    const darkWood = new THREE.MeshLambertMaterial({ color: "#292524" });
    const topSurface = new THREE.MeshLambertMaterial({ color: "#57534e" });
    const matteBlack = new THREE.MeshLambertMaterial({ color: "#18181b" });

    // 1. Sayap Utama (x: -3.70 .. -1.40, z: 8.10 .. 8.82) -> di depan kursi operator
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

    // 2. Sayap L Kasir (x: -2.12 .. -1.40, z: 8.82 .. 9.92) -> menyambung rata ke dinding depan, menghadap pintu (+X)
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

    // 3. Setup PC Operator di atas Sayap Utama (menghadap +Z ke kursi operator)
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

    // 4. Kursi Operator di dalam sudut L (x = -2.72, z = 9.36)
    const opChairSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.1, 0.5),
      new THREE.MeshLambertMaterial({ color: "#1e293b" }),
    );
    opChairSeat.position.set(-2.72, 0.52, 9.36);

    const opChairBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.56, 0.1),
      new THREE.MeshLambertMaterial({ color: "#1e293b" }),
    );
    opChairBack.position.set(-2.72, 0.82, 9.56);

    const opChairBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.48, 0.14),
      matteBlack,
    );
    opChairBase.position.set(-2.72, 0.24, 9.36);

    // 5. Mesin Kasir & Tray Uang di Sayap L (menghadap pintu +X)
    const cashRegister = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.34),
      matteBlack,
    );
    cashRegister.position.set(-1.76, 1.05, 9.48);

    const cashTray = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.03, 0.36),
      new THREE.MeshLambertMaterial({ color: "#27272a" }),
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

    // Preview kotak build + garis penunjuk arah depan meja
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
