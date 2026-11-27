import * as THREE from "three";
import {
  type ComponentType,
  GameState,
  type ScreenActivityType,
} from "../core/GameState";

const ACTIVITY_TYPES: ScreenActivityType[] = [
  "game_fps",
  "game_race",
  "thesis",
  "coding",
  "browsing",
];

export class PCBatchRenderer {
  private readonly max = 100;
  private meshes: Record<ComponentType, THREE.InstancedMesh>;

  private standbyScreenMesh: THREE.InstancedMesh;
  private activityScreenMeshes: Record<ScreenActivityType, THREE.InstancedMesh>;
  private activityTextures: Record<ScreenActivityType, THREE.CanvasTexture>;
  private warningMesh: THREE.InstancedMesh;

  private dummy = new THREE.Object3D();
  private screenFrame = 0;

  constructor(scene: THREE.Scene) {
    this.meshes = {
      desk: new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.55, 0.08, 0.85),
        new THREE.MeshLambertMaterial({ color: "#3f3f46" }),
        this.max,
      ),
      chair: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.55, 0.55, 0.55),
        new THREE.MeshLambertMaterial({ color: "#dc2626" }),
        this.max,
      ),
      pc: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.24, 0.48, 0.46),
        new THREE.MeshLambertMaterial({ color: "#18181b" }),
        this.max,
      ),
      monitor: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.75, 0.45, 0.05),
        new THREE.MeshLambertMaterial({ color: "#18181b" }),
        this.max,
      ),
      keyboard: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.44, 0.03, 0.16),
        new THREE.MeshLambertMaterial({ color: "#e4e4e7" }),
        this.max,
      ),
      mouse: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.08, 0.03, 0.12),
        new THREE.MeshLambertMaterial({ color: "#f43f5e" }),
        this.max,
      ),
      headset: new THREE.InstancedMesh(
        new THREE.TorusGeometry(0.1, 0.025, 8, 16, Math.PI),
        new THREE.MeshLambertMaterial({ color: "#a855f7" }),
        this.max,
      ),
      fan: new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16),
        new THREE.MeshLambertMaterial({ color: "#22d3ee" }),
        this.max,
      ),
    };

    const standbyTex = this.createStandbyTexture();
    this.standbyScreenMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.7, 0.4),
      new THREE.MeshBasicMaterial({ map: standbyTex }),
      this.max,
    );

    this.activityTextures = {
      game_fps: this.createActivitySheet("game_fps"),
      game_race: this.createActivitySheet("game_race"),
      thesis: this.createActivitySheet("thesis"),
      coding: this.createActivitySheet("coding"),
      browsing: this.createActivitySheet("browsing"),
    };

    this.activityScreenMeshes = {} as Record<
      ScreenActivityType,
      THREE.InstancedMesh
    >;
    for (const act of ACTIVITY_TYPES) {
      const m = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.7, 0.4),
        new THREE.MeshBasicMaterial({ map: this.activityTextures[act] }),
        this.max,
      );
      m.count = 0;
      scene.add(m);
      this.activityScreenMeshes[act] = m;
    }

    this.warningMesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.14),
      new THREE.MeshBasicMaterial({ color: "#ef4444" }),
      this.max,
    );

    Object.values(this.meshes).forEach((m) => {
      m.count = 0;
      scene.add(m);
    });
    this.standbyScreenMesh.count = 0;
    this.warningMesh.count = 0;
    scene.add(this.standbyScreenMesh, this.warningMesh);
  }

  private createStandbyTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 56, 64, 8);
    ctx.fillStyle = "#d97706";
    ctx.fillRect(2, 58, 10, 4);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(14, 18, 36, 26);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(14, 18, 36, 5);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(18, 28, 28, 4);
    ctx.fillRect(18, 35, 20, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Sprite sheet 256x64 (4 frame animasi 64x64) untuk tiap aktivitas berbeda
  private createActivitySheet(type: ScreenActivityType): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext("2d")!;

    for (let f = 0; f < 4; f++) {
      const ox = f * 64;

      if (type === "game_fps") {
        ctx.fillStyle = "#1e1b4b";
        ctx.fillRect(ox, 0, 64, 34);
        ctx.fillStyle = "#312e81";
        ctx.fillRect(ox, 34, 64, 30);

        const shift = (f % 2 === 0 ? -4 : 4) + f * 2;
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(ox + 22 + shift, 22, 10, 14);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(ox + 25 + shift, 25, 4, 4);

        if (f === 1 || f === 3) {
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(ox + 28, 32, 8, 16);
        }

        ctx.fillStyle = "#09090b";
        ctx.fillRect(ox, 54, 64, 10);
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(ox + 4, 57, 22 - f * 2, 4);
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(ox + 34, 57, 24, 4);
      } else if (type === "game_race") {
        // Langit & aspal balap bergerak
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(ox, 0, 64, 24);
        ctx.fillStyle = "#15803d";
        ctx.fillRect(ox, 24, 64, 40);
        ctx.fillStyle = "#27272a";
        ctx.fillRect(ox + 12, 24, 40, 40);

        // Marka jalan bergerak per frame
        ctx.fillStyle = "#facc15";
        for (let y = 26 + (f % 2) * 6; y < 62; y += 12) {
          ctx.fillRect(ox + 31, y, 2, 5);
        }

        // Mobil balap
        const carX = ox + 24 + (f === 2 ? 6 : f === 3 ? -4 : 0);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(carX, 46, 14, 10);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(carX + 2, 53, 3, 2);
        ctx.fillRect(carX + 9, 53, 3, 2);
      } else if (type === "thesis") {
        // Aplikasi Pengolah Kata (Ngetik Skripsi)
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#1d4ed8";
        ctx.fillRect(ox, 0, 64, 9);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(ox, 9, 64, 6);

        // Kertas putih A4 di tengah
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox + 10, 17, 44, 45);

        // Baris paragraf skripsi bertambah per frame
        ctx.fillStyle = "#334155";
        ctx.fillRect(ox + 18, 21, 28, 3); // Judul Bab
        ctx.fillStyle = "#64748b";
        const lineCount = 3 + f;
        for (let l = 0; l < lineCount; l++) {
          const w = l === lineCount - 1 ? 14 + (f % 2) * 8 : 34;
          ctx.fillRect(ox + 14, 28 + l * 5, w, 2);
        }
        // Kursor ketik berkedip
        if (f % 2 === 0) {
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(ox + 29, 28 + (lineCount - 1) * 5, 2, 3);
        }
      } else if (type === "coding") {
        // IDE / Code Editor gelap
        ctx.fillStyle = "#09090b";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#18181b";
        ctx.fillRect(ox, 0, 14, 64); // Sidebar folder
        ctx.fillStyle = "#27272a";
        ctx.fillRect(ox + 14, 0, 50, 7); // Tab file

        const colors = ["#38bdf8", "#fbbf24", "#4ade80", "#c084fc", "#f87171"];
        for (let l = 0; l < 7; l++) {
          const indent = (l % 3) * 4;
          const len = 14 + ((l + f) % 4) * 6;
          ctx.fillStyle = colors[(l + f) % colors.length];
          ctx.fillRect(ox + 18 + indent, 12 + l * 6, len, 2);
        }

        // Terminal bawah
        ctx.fillStyle = "#14532d";
        ctx.fillRect(ox + 14, 54, 50, 10);
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(ox + 18, 58, 18 + f * 4, 2);
      } else {
        // Browsing Web / Sosmed
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#334155";
        ctx.fillRect(ox, 0, 64, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox + 10, 3, 44, 4); // Address bar

        // Konten kartu feed bergulir
        const scrollY = (f % 2) * 4;
        ctx.fillStyle = "#f97316";
        ctx.fillRect(ox + 6, 14 - scrollY, 52, 16);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(ox + 6, 34 - scrollY, 24, 22);
        ctx.fillRect(ox + 34, 34 - scrollY, 24, 22);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.repeat.set(0.25, 1);
    return tex;
  }

  public tickScreenAnimation() {
    this.screenFrame = (this.screenFrame + 1) % 4;
    for (const act of ACTIVITY_TYPES) {
      if (this.activityScreenMeshes[act].count > 0) {
        this.activityTextures[act].offset.x = this.screenFrame * 0.25;
      }
    }
  }

  public sync(state: GameState) {
    const counts: Record<ComponentType, number> = {
      desk: 0,
      chair: 0,
      pc: 0,
      monitor: 0,
      keyboard: 0,
      mouse: 0,
      headset: 0,
      fan: 0,
    };
    const actCounts: Record<ScreenActivityType, number> = {
      game_fps: 0,
      game_race: 0,
      thesis: 0,
      coding: 0,
      browsing: 0,
    };
    let standbyCount = 0;
    let warningCount = 0;

    this.dummy.rotation.order = "YXZ";

    state.stations.forEach((st, key) => {
      const rot = st.rot ?? 0;
      const rotAngle = rot * (Math.PI / 2);
      const p = st.parts;
      const operational = state.isOperational(st);
      const session = state.occupiedStations.get(key);

      const setPartMatrix = (
        mesh: THREE.InstancedMesh,
        idx: number,
        lx: number,
        ly: number,
        lz: number,
        extraRx = 0,
        extraRy = 0,
      ) => {
        const pos = state.localToStationWorld(st.gx, st.gz, rot, lx, lz);
        this.dummy.position.set(pos.x, ly, pos.z);
        this.dummy.rotation.set(extraRx, rotAngle + extraRy, 0);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(idx, this.dummy.matrix);
      };

      if (p.desk)
        setPartMatrix(this.meshes.desk, counts.desk++, 0, 0.75, -0.35);
      if (p.chair)
        setPartMatrix(this.meshes.chair, counts.chair++, -0.1, 0.32, 0.35);
      if (p.pc) setPartMatrix(this.meshes.pc, counts.pc++, 0.55, 1.03, -0.35);
      if (p.monitor)
        setPartMatrix(this.meshes.monitor, counts.monitor++, -0.1, 1.08, -0.52);
      if (p.keyboard)
        setPartMatrix(
          this.meshes.keyboard,
          counts.keyboard++,
          -0.15,
          0.81,
          -0.22,
        );
      if (p.mouse)
        setPartMatrix(this.meshes.mouse, counts.mouse++, 0.2, 0.81, -0.22);
      if (p.headset)
        setPartMatrix(
          this.meshes.headset,
          counts.headset++,
          -0.62,
          0.82,
          -0.25,
        );
      if (p.fan)
        setPartMatrix(
          this.meshes.fan,
          counts.fan++,
          -0.62,
          0.88,
          -0.52,
          Math.PI / 2,
          0.4,
        );

      if (operational) {
        if (session && session.isSeated) {
          const actMesh = this.activityScreenMeshes[session.activity];
          setPartMatrix(
            actMesh,
            actCounts[session.activity]++,
            -0.1,
            1.08,
            -0.492,
          );
        } else {
          setPartMatrix(
            this.standbyScreenMesh,
            standbyCount++,
            -0.1,
            1.08,
            -0.492,
          );
        }
      } else {
        setPartMatrix(this.warningMesh, warningCount++, 0, 1.65, -0.35);
      }
    });

    (Object.keys(this.meshes) as ComponentType[]).forEach((key) => {
      const m = this.meshes[key];
      m.count = counts[key];
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });

    for (const act of ACTIVITY_TYPES) {
      const m = this.activityScreenMeshes[act];
      m.count = actCounts[act];
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }

    this.standbyScreenMesh.count = standbyCount;
    this.standbyScreenMesh.instanceMatrix.needsUpdate = true;
    this.standbyScreenMesh.computeBoundingSphere();

    this.warningMesh.count = warningCount;
    this.warningMesh.instanceMatrix.needsUpdate = true;
    this.warningMesh.computeBoundingSphere();
  }
}
