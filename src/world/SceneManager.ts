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
  private readonly playerRadius = 0.3;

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
      65,
    );
    // Posisi awal di tengah Lantai 1 menghadap ke dalam ruangan
    this.camera.position.set(0.6, this.playerHeight, 3.8);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(1);

    this.hemiLight = new THREE.HemisphereLight("#93c5fd", "#334155", 1.65);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight("#dbeafe", 1.45);
    this.dirLight.position.set(-10, 22, 16);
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
      this.hemiLight.groundColor.set("#475569");
      this.hemiLight.intensity = 2.05;
      this.dirLight.color.set("#dbeafe");
      this.dirLight.intensity = 1.45;
    } else if (mode === "dusk") {
      this.scene.background = new THREE.Color("#2d1b2e");
      this.fog.color.set("#2d1b2e");
      this.fog.density = 0.013;
      this.hemiLight.color.set("#fdba74");
      this.hemiLight.groundColor.set("#475569");
      this.hemiLight.intensity = 1.9;
      this.dirLight.color.set("#fb923c");
      this.dirLight.intensity = 1.5;
    } else {
      this.scene.background = new THREE.Color("#7dd3fc");
      this.fog.color.set("#bae6fd");
      this.fog.density = 0.008;
      this.hemiLight.color.set("#f0f9ff");
      this.hemiLight.groundColor.set("#475569");
      this.hemiLight.intensity = 2.15;
      this.dirLight.color.set("#fef9c3");
      this.dirLight.intensity = 1.9;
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

    // Zoom ke monitor OP di meja depan-kiri Lantai 1
    const endPos = new THREE.Vector3(-2.6, 1.32, 5.65);
    const dummyCam = new THREE.PerspectiveCamera();
    dummyCam.position.copy(endPos);
    dummyCam.lookAt(-2.6, 1.28, 6.4);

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

  public getPlayerFloor(): number {
    const feetY = this.camera.position.y - this.playerHeight;
    return feetY >= 2.2 ? 1 : 0;
  }

  private checkCollision(
    x: number,
    z: number,
    state: GameState,
    extraColliders: WorldCollider[],
  ): boolean {
    const r = this.playerRadius;
    const feetY = this.camera.position.y - this.playerHeight;
    const currentFloor = feetY >= 2.2 ? 1 : 0;

    // Batas belakang & depan jalan raya
    if (z < -7.0 + r || z > 17.6 - r) return true;

    // Batas dinding kiri/kanan: di dalam ruko TYOS.NET x = -4..+4, di trotoar/jalan x = -12.2..+12.2
    if (z < 7.0) {
      if (x < -4.0 + r || x > 4.0 - r) return true;
    } else {
      if (currentFloor === 1) return true; // Tidak bisa tembus kaca Lantai 2 ke luar
      if (x < -12.2 + r || x > 12.2 - r) return true;
    }

    // Fasad dinding depan Lantai 1 (z = 7.0) kecuali lubang pintu masuk (x: 0.42 .. 1.98)
    if (currentFloor === 0 && z > 6.89 - r && z < 7.11 + r) {
      if (x < 0.42 + r || x > 1.98 - r) {
        return true;
      }
    }

    // Collider dinding tangga, pagar Lantai 2 & properti outdoor sesuai ketinggian Y
    for (const box of extraColliders) {
      const minY = box.minY ?? -0.5;
      const maxY = box.maxY ?? 8.0;
      if (feetY + 0.3 > maxY || feetY + this.playerHeight < minY) continue;

      if (
        x > box.minX - r &&
        x < box.maxX + r &&
        z > box.minZ - r &&
        z < box.maxZ + r
      ) {
        return true;
      }
    }

    // Meja OP Bentuk L di Lantai 1 (x: -3.70..-1.50, z: 4.85..6.65)
    if (currentFloor === 0) {
      if (x > -3.73 - r && x < -1.47 + r && z > 5.94 - r && z < 6.66 + r) {
        return true;
      }
      if (x > -2.19 - r && x < -1.47 + r && z > 4.83 - r && z < 5.95 + r) {
        return true;
      }
    }

    // Collider semua station (PC, Console, Arcade) di lantai tempat pemain berada
    if (z < 7.1) {
      for (const st of state.stations.values()) {
        if ((st.floor ?? 0) !== currentFloor) continue;
        const rot = st.rot ?? 0;

        const hitsBox = (
          lx: number,
          lz: number,
          halfW: number,
          halfD: number,
        ) => {
          const c = state.localToStationWorld(st, lx, lz);
          const hx = rot % 2 === 0 ? halfW : halfD;
          const hz = rot % 2 === 0 ? halfD : halfW;
          return Math.abs(x - c.x) < hx + r && Math.abs(z - c.z) < hz + r;
        };

        if (st.kind === "pc" && st.parts.desk) {
          const halfW =
            st.parts.desk === "desk_t3"
              ? 0.87
              : st.parts.desk === "desk_t2"
                ? 0.78
                : 0.71;
          const halfD =
            st.parts.desk === "desk_t3"
              ? 0.45
              : st.parts.desk === "desk_t2"
                ? 0.42
                : 0.38;
          if (hitsBox(0, -0.35, halfW, halfD)) return true;
        } else if (st.kind === "console") {
          if (st.parts.tv_stand && hitsBox(0, -0.64, 0.82, 0.24)) return true;
          if (st.parts.sofa) {
            const sofaHalfW = st.parts.sofa === "sofa_double" ? 0.82 : 0.42;
            if (hitsBox(0, 0.48, sofaHalfW, 0.34)) return true;
          }
        } else if (st.kind === "arcade" && st.parts.arcade) {
          if (hitsBox(0, -0.05, 0.4, 0.42)) return true;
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

    if (!this.isComputerMode) {
      const currentFeetY = this.camera.position.y - this.playerHeight;
      const targetGroundY = getGroundHeight(
        this.camera.position.x,
        currentFeetY,
        this.camera.position.z,
      );
      const targetEyeY = targetGroundY + this.playerHeight;
      this.camera.position.y +=
        (targetEyeY - this.camera.position.y) * Math.min(1, delta * 18);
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
    const speed = isSprint ? 6.8 : 4.2;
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
