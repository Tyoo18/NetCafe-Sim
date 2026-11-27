import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { GameState } from "../core/GameState";

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: PointerLockControls;

  public isCursorMode = false;
  public isComputerMode = false;
  public isMoving = false;

  private keys: Record<string, boolean> = {};
  private readonly eyeHeight = 1.65;
  private readonly playerRadius = 0.24;

  // State animasi kamera saat zoom masuk/keluar Monitor OP
  private camTransition: {
    active: boolean;
    toComputer: boolean;
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startQuat: THREE.Quaternion;
    endQuat: THREE.Quaternion;
    progress: number;
  } | null = null;

  private savedFpvPos = new THREE.Vector3();
  private savedFpvQuat = new THREE.Quaternion();
  private onComputerArrived?: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    pauseOverlay: HTMLElement,
    resumeBtn: HTMLElement,
    crosshair: HTMLElement,
  ) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#121211");
    this.scene.fog = new THREE.Fog("#121211", 12, 34);

    this.camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.1,
      60,
    );
    this.camera.position.set(0.7, this.eyeHeight, 9.1);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(1);

    this.controls = new PointerLockControls(this.camera, document.body);

    resumeBtn.addEventListener("click", () => {
      if (this.isComputerMode) return;
      this.isCursorMode = false;
      this.controls.lock();
    });

    canvas.addEventListener("click", () => {
      if (
        !this.controls.isLocked &&
        !this.isCursorMode &&
        !this.isComputerMode
      ) {
        this.controls.lock();
      }
    });

    this.controls.addEventListener("lock", () => {
      this.isCursorMode = false;
      pauseOverlay.classList.add("hidden");
      crosshair.classList.remove("hidden");
    });

    this.controls.addEventListener("unlock", () => {
      crosshair.classList.add("hidden");
      this.keys = {};
      if (!this.isCursorMode && !this.isComputerMode) {
        pauseOverlay.classList.remove("hidden");
      }
    });

    window.addEventListener("keydown", (e) => {
      this.keys[e.code] = true;
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    this.setupLights();
    window.addEventListener("resize", this.onResize);
  }

  // Zoom kamera tepat ke posisi duduk Operator (-2.65, 1.32, 9.05) menghadap layar (-Z)
  public enterComputerFocus(onArrived: () => void) {
    if (this.isComputerMode) return;
    this.isComputerMode = true;
    this.isCursorMode = false;
    this.onComputerArrived = onArrived;

    this.savedFpvPos.copy(this.camera.position);
    this.savedFpvQuat.copy(this.camera.quaternion);

    if (this.controls.isLocked) {
      document.exitPointerLock();
    }

    const endPos = new THREE.Vector3(-2.65, 1.32, 9.05);
    const dummyCam = new THREE.PerspectiveCamera();
    dummyCam.position.copy(endPos);
    dummyCam.lookAt(-2.65, 1.28, 8.32);

    this.camTransition = {
      active: true,
      toComputer: true,
      startPos: this.camera.position.clone(),
      endPos,
      startQuat: this.camera.quaternion.clone(),
      endQuat: dummyCam.quaternion.clone(),
      progress: 0,
    };
  }

  // Animasi zoom keluar kembali ke posisi berdiri FPV
  public exitComputerFocus() {
    if (!this.isComputerMode) return;
    this.camTransition = {
      active: true,
      toComputer: false,
      startPos: this.camera.position.clone(),
      endPos: this.savedFpvPos.clone(),
      startQuat: this.camera.quaternion.clone(),
      endQuat: this.savedFpvQuat.clone(),
      progress: 0,
    };
  }

  public setCursorMode(active: boolean) {
    if (this.isComputerMode) return;
    if (active) {
      this.isCursorMode = true;
      if (this.controls.isLocked) {
        document.exitPointerLock();
      }
    } else {
      this.isCursorMode = false;
      if (!this.controls.isLocked) {
        this.controls.lock();
      }
    }
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight("#f5f5f4", "#292524", 1.2);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight("#fffbeb", 0.9);
    dir.position.set(6, 15, 8);
    this.scene.add(dir);
  }

  public updateMovement(delta: number, state: GameState) {
    // 1. Jalankan interpolasi zoom kamera jika sedang transisi ke/dari Monitor OP
    if (this.camTransition?.active) {
      this.isMoving = false;
      this.camTransition.progress = Math.min(
        1,
        this.camTransition.progress + delta * 4.5,
      );
      // Smoothstep easing
      const t = this.camTransition.progress;
      const ease = t * t * (3 - 2 * t);

      this.camera.position.lerpVectors(
        this.camTransition.startPos,
        this.camTransition.endPos,
        ease,
      );
      this.camera.quaternion.slerpQuaternions(
        this.camTransition.startQuat,
        this.camTransition.endQuat,
        ease,
      );

      if (this.camTransition.progress >= 1) {
        const wasZoomingIn = this.camTransition.toComputer;
        this.camTransition = null;
        if (wasZoomingIn) {
          this.onComputerArrived?.();
        } else {
          this.isComputerMode = false;
          this.controls.lock();
        }
      }
      return;
    }

    if (this.isComputerMode) {
      this.isMoving = false;
      return;
    }

    const isPaused = !this.controls.isLocked && !this.isCursorMode;
    if (isPaused) {
      this.isMoving = false;
      return;
    }

    const speed = this.keys["ShiftLeft"] ? 7.0 : 4.2;
    const forward =
      (Number(!!this.keys["KeyW"]) - Number(!!this.keys["KeyS"])) *
      speed *
      delta;
    const right =
      (Number(!!this.keys["KeyD"]) - Number(!!this.keys["KeyA"])) *
      speed *
      delta;

    this.isMoving = forward !== 0 || right !== 0;
    if (!this.isMoving) return;

    const prevX = this.camera.position.x;
    const prevZ = this.camera.position.z;

    this.controls.moveForward(forward);
    this.controls.moveRight(right);

    const targetX = this.camera.position.x;
    const targetZ = this.camera.position.z;

    if (!this.checkCollision(prevX, prevZ, state)) {
      if (this.checkCollision(targetX, prevZ, state)) {
        this.camera.position.x = prevX;
      }
      if (this.checkCollision(this.camera.position.x, targetZ, state)) {
        this.camera.position.z = prevZ;
      }
    }
  }

  private checkCollision(x: number, z: number, state: GameState): boolean {
    const limit = state.roomSize / 2 - 0.2 - this.playerRadius;
    if (Math.abs(x) > limit || Math.abs(z) > limit) return true;

    // Tabrakan fisik Meja OP Bentuk L Booth:
    // 1. Sayap Utama (x: -3.72 .. -1.38, z: 8.08 .. 8.84)
    if (
      x > -3.72 - this.playerRadius &&
      x < -1.38 + this.playerRadius &&
      z > 8.08 - this.playerRadius &&
      z < 8.84 + this.playerRadius
    ) {
      return true;
    }
    // 2. Sayap L Kasir & Kursi Operator (x: -3.10 .. -1.38, z: 8.80 .. 9.95)
    if (
      x > -3.1 - this.playerRadius &&
      x < -1.38 + this.playerRadius &&
      z > 8.8 - this.playerRadius &&
      z < 9.95 + this.playerRadius
    ) {
      return true;
    }

    const { gx, gz } = state.worldToGrid(x, z);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const st = state.stations.get(state.getKey(gx + dx, gz + dz));
        if (!st || !st.parts.desk) continue;

        const deskCenter = state.localToStationWorld(
          st.gx,
          st.gz,
          st.rot ?? 0,
          0,
          -0.35,
        );
        const isRotated90 = (st.rot ?? 0) % 2 === 1;
        const halfW = (isRotated90 ? 0.42 : 0.76) + this.playerRadius;
        const halfD = (isRotated90 ? 0.76 : 0.42) + this.playerRadius;

        if (
          Math.abs(x - deskCenter.x) < halfW &&
          Math.abs(z - deskCenter.z) < halfD
        ) {
          return true;
        }
      }
    }
    return false;
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  public render() {
    this.renderer.render(this.scene, this.camera);
  }
}
