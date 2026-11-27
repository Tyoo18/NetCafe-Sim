import * as THREE from "three";
import { PointerLockControls } from "three/examples/jsm/controls/PointerLockControls.js";
import { GameState } from "../core/GameState";
import {
  type AtmosphereMode,
  getGroundHeight,
  type WorldCollider,
} from "./RoomBuilder";

interface CameraTransition {
  active: boolean;
  toComputer: boolean;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startQuat: THREE.Quaternion;
  endQuat: THREE.Quaternion;
  progress: number;
}

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: PointerLockControls;

  public currentAtmosphere: AtmosphereMode = "night";
  public isCursorMode = false;
  public isComputerMode = false;
  public isMoving = false;

  private keys = new Set<string>();
  private readonly playerHeight = 1.65;
  private readonly playerRadius = 0.32;

  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private savedFpvPos = new THREE.Vector3();
  private savedFpvQuat = new THREE.Quaternion();
  private camTransition: CameraTransition | null = null;
  private onComputerArrived: (() => void) | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    pauseOverlay: HTMLElement,
    resumeBtn: HTMLElement,
    crosshair: HTMLElement,
  ) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#0f172a");
    this.fog = new THREE.FogExp2("#0f172a", 0.014);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.1,
      80,
    );
    this.camera.position.set(0.95, this.playerHeight, 6.2);
    this.scene.add(this.camera); // <-- WAJIB ditambah supaya handRoot ke-render

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.hemiLight = new THREE.HemisphereLight("#93c5fd", "#334155", 1.45);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight("#dbeafe", 1.35);
    this.dirLight.position.set(-14, 24, 18);
    this.scene.add(this.dirLight);

    this.setAtmosphere("night");

    this.controls = new PointerLockControls(this.camera, document.body);

    resumeBtn.addEventListener("click", () => {
      this.isCursorMode = false;
      this.controls.lock();
    });

    this.controls.addEventListener("lock", () => {
      pauseOverlay.classList.add("hidden");
      crosshair.classList.remove("hidden");
    });

    this.controls.addEventListener("unlock", () => {
      crosshair.classList.add("hidden");
      if (!this.isCursorMode && !this.isComputerMode) {
        pauseOverlay.classList.remove("hidden");
      }
    });

    window.addEventListener("keydown", (e) => this.keys.add(e.code));
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));

    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  public setAtmosphere(mode: AtmosphereMode) {
    this.currentAtmosphere = mode;
    if (mode === "night") {
      this.scene.background = new THREE.Color("#0f172a");
      this.fog.color.set("#0f172a");
      this.fog.density = 0.014;
      this.hemiLight.color.set("#93c5fd");
      this.hemiLight.groundColor.set("#334155");
      this.hemiLight.intensity = 1.45;
      this.dirLight.color.set("#dbeafe");
      this.dirLight.intensity = 1.35;
    } else if (mode === "dusk") {
      this.scene.background = new THREE.Color("#2d1b2e");
      this.fog.color.set("#2d1b2e");
      this.fog.density = 0.013;
      this.hemiLight.color.set("#fdba74");
      this.hemiLight.groundColor.set("#334155");
      this.hemiLight.intensity = 1.35;
      this.dirLight.color.set("#fb923c");
      this.dirLight.intensity = 1.45;
    } else {
      this.scene.background = new THREE.Color("#7dd3fc");
      this.fog.color.set("#bae6fd");
      this.fog.density = 0.008;
      this.hemiLight.color.set("#f0f9ff");
      this.hemiLight.groundColor.set("#475569");
      this.hemiLight.intensity = 1.55;
      this.dirLight.color.set("#fef9c3");
      this.dirLight.intensity = 1.85;
    }
  }

  public setCursorMode(enabled: boolean) {
    if (this.isComputerMode) return;
    this.isCursorMode = enabled;
    if (enabled) {
      if (this.controls.isLocked) document.exitPointerLock();
    } else {
      this.controls.lock();
    }
  }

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

  private checkCollision(
    x: number,
    z: number,
    state: GameState,
    extraColliders: WorldCollider[],
  ): boolean {
    const r = this.playerRadius;

    // 1. Batas Dunia Indoor & Eksterior Deretan Ruko
    if (z < -10 + r || z > 21.4 - r) return true;

    if (z < 10.0) {
      if (x < -10 + r || x > 10 - r) return true;
    } else {
      if (x < -18.5 + r || x > 18.5 - r) return true;
    }

    // 2. Dinding Depan Warnet (z = 10) dengan lubang pintu terbuka di x: 0.15 .. 1.75
    if (z > 9.89 - r && z < 10.11 + r) {
      if (x < 0.15 + r || x > 1.75 - r) {
        return true;
      }
    }

    // 3. Properti Outdoor (Bangku, Tong Sampah, Pot Tanaman, Bollard, Pilar Ruko)
    for (const box of extraColliders) {
      if (
        x > box.minX - r &&
        x < box.maxX + r &&
        z > box.minZ - r &&
        z < box.maxZ + r
      ) {
        return true;
      }
    }

    // 4. Tabrakan Meja OP Bentuk L Booth
    if (x > -3.72 - r && x < -1.38 + r && z > 8.08 - r && z < 8.84 + r) {
      return true;
    }
    if (x > -3.1 - r && x < -1.38 + r && z > 8.8 - r && z < 9.95 + r) {
      return true;
    }

    // 5. Tabrakan meja-meja PC pelanggan di dalam warnet
    if (z < 10.2) {
      const { gx, gz } = state.worldToGrid(x, z);
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const st = state.stations.get(state.getKey(gx + dx, gz + dz));
          if (!st || !st.parts.desk) continue;

          const rot = st.rot ?? 0;
          const deskCenter = state.localToStationWorld(
            st.gx,
            st.gz,
            rot,
            0,
            -0.35,
          );
          const halfX = rot % 2 === 0 ? 0.78 : 0.43;
          const halfZ = rot % 2 === 0 ? 0.43 : 0.78;

          if (
            Math.abs(x - deskCenter.x) < halfX + r &&
            Math.abs(z - deskCenter.z) < halfZ + r
          ) {
            return true;
          }
        }
      }
    }

    return false;
  }

  public updateMovement(
    delta: number,
    state: GameState,
    extraColliders: WorldCollider[] = [],
  ) {
    if (this.camTransition && this.camTransition.active) {
      this.isMoving = false;
      this.camTransition.progress = Math.min(
        1,
        this.camTransition.progress + delta * 3.8,
      );
      const t = this.camTransition.progress;
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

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

      if (t >= 1) {
        const wasToComputer = this.camTransition.toComputer;
        this.camTransition.active = false;
        if (wasToComputer) {
          this.onComputerArrived?.();
        } else {
          this.isComputerMode = false;
          this.controls.lock();
        }
      }
      return;
    }

    // Penyesuaian ketinggian mata player secara halus saat naik/turun trotoar
    if (!this.isComputerMode) {
      const targetEyeY =
        getGroundHeight(this.camera.position.z) + this.playerHeight;
      this.camera.position.y +=
        (targetEyeY - this.camera.position.y) * Math.min(1, delta * 14);
    }

    if (!this.controls.isLocked) {
      this.isMoving = false;
      return;
    }

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) forward.normalize();

    const right = new THREE.Vector3()
      .crossVectors(forward, new THREE.Vector3(0, 1, 0))
      .normalize();

    const move = new THREE.Vector3();
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) move.add(forward);
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) move.sub(forward);
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) move.add(right);
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) move.sub(right);

    if (move.lengthSq() === 0) {
      this.isMoving = false;
      return;
    }

    this.isMoving = true;
    move.normalize();

    const isSprint = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const speed = isSprint ? 7.2 : 4.4;
    const stepX = move.x * speed * delta;
    const stepZ = move.z * speed * delta;

    const nextX = this.camera.position.x + stepX;
    if (
      !this.checkCollision(nextX, this.camera.position.z, state, extraColliders)
    ) {
      this.camera.position.x = nextX;
    }

    const nextZ = this.camera.position.z + stepZ;
    if (
      !this.checkCollision(this.camera.position.x, nextZ, state, extraColliders)
    ) {
      this.camera.position.z = nextZ;
    }
  }

  public render() {
    this.renderer.render(this.scene, this.camera);
  }
}
