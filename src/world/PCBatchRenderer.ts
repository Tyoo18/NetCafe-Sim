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

  // Sub-mesh detail low-poly tambahan (tetap InstancedMesh agar draw calls rendah)
  private deskLegMesh: THREE.InstancedMesh;
  private deskDividerMesh: THREE.InstancedMesh;
  private deskMatMesh: THREE.InstancedMesh;

  private chairBackMesh: THREE.InstancedMesh;
  private chairStemMesh: THREE.InstancedMesh;
  private chairBaseMesh: THREE.InstancedMesh;

  private pcFrontMesh: THREE.InstancedMesh;
  private monitorStandMesh: THREE.InstancedMesh;
  private monitorBaseMesh: THREE.InstancedMesh;

  private headsetStandMesh: THREE.InstancedMesh;
  private headsetCupMesh: THREE.InstancedMesh;
  private fanBaseMesh: THREE.InstancedMesh;

  private standbyScreenMesh: THREE.InstancedMesh;
  private activityScreenMeshes: Record<ScreenActivityType, THREE.InstancedMesh>;
  private activityTextures: Record<ScreenActivityType, THREE.CanvasTexture>;
  private warningMesh: THREE.InstancedMesh;

  private dummy = new THREE.Object3D();
  private screenFrame = 0;

  constructor(scene: THREE.Scene) {
    const woodTex = this.createWoodDeskTexture();
    const dividerTex = this.createDividerTexture();
    const chairTex = this.createChairFabricTexture();
    const pcSideTex = this.createPCSideTexture();
    const pcFrontTex = this.createPCFrontTexture();
    const keyboardTex = this.createKeyboardTexture();
    const mouseTex = this.createMouseTexture();
    const fanTex = this.createFanGrillTexture();

    const steelMat = new THREE.MeshLambertMaterial({ color: "#1e293b" });
    const matteDarkMat = new THREE.MeshLambertMaterial({ color: "#18181b" });

    // 1. Komponen Utama (8 tipe)
    this.meshes = {
      desk: new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.56, 0.07, 0.84),
        new THREE.MeshLambertMaterial({ map: woodTex }),
        this.max,
      ),
      chair: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.5, 0.09, 0.48),
        new THREE.MeshLambertMaterial({ map: chairTex }),
        this.max,
      ),
      pc: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.24, 0.48, 0.46),
        new THREE.MeshLambertMaterial({ map: pcSideTex }),
        this.max,
      ),
      monitor: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.76, 0.45, 0.045),
        matteDarkMat,
        this.max,
      ),
      keyboard: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.44, 0.026, 0.16),
        new THREE.MeshLambertMaterial({ map: keyboardTex }),
        this.max,
      ),
      mouse: new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.08, 0.028, 0.12),
        new THREE.MeshLambertMaterial({ map: mouseTex }),
        this.max,
      ),
      headset: new THREE.InstancedMesh(
        new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI),
        new THREE.MeshLambertMaterial({ color: "#27272a" }),
        this.max,
      ),
      fan: new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.055, 14),
        new THREE.MeshLambertMaterial({ map: fanTex }),
        this.max,
      ),
    };

    // 2. Sub-part Detail Meja (4 kaki besi, sekat bilik warnet, deskmat)
    this.deskLegMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.06, 0.72, 0.06),
      steelMat,
      this.max * 4,
    );
    this.deskDividerMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.045, 0.52, 0.82),
      new THREE.MeshLambertMaterial({ map: dividerTex }),
      this.max,
    );
    this.deskMatMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.68, 0.01, 0.28),
      new THREE.MeshLambertMaterial({ color: "#111827" }),
      this.max,
    );

    // 3. Sub-part Detail Kursi (sandaran, tiang hidrolik, kaki bintang)
    this.chairBackMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.48, 0.56, 0.085),
      new THREE.MeshLambertMaterial({ map: chairTex }),
      this.max,
    );
    this.chairStemMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.035, 0.04, 0.38, 8),
      steelMat,
      this.max,
    );
    this.chairBaseMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.44, 0.045, 0.44),
      steelMat,
      this.max,
    );

    // 4. Sub-part Detail PC, Monitor, Headset & Kipas
    this.pcFrontMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.22, 0.46),
      new THREE.MeshBasicMaterial({ map: pcFrontTex }),
      this.max,
    );
    this.monitorStandMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.09, 0.22, 0.05),
      steelMat,
      this.max,
    );
    this.monitorBaseMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.26, 0.022, 0.17),
      steelMat,
      this.max,
    );
    this.headsetStandMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.05, 0.25, 0.05),
      steelMat,
      this.max,
    );
    this.headsetCupMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.04, 0.085, 0.075),
      new THREE.MeshLambertMaterial({ color: "#f59e0b" }),
      this.max * 2,
    );
    this.fanBaseMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 0.035, 0.12),
      steelMat,
      this.max,
    );

    // 5. Layar Standby & Layar Aktivitas Pelanggan
    const standbyTex = this.createStandbyTexture();
    this.standbyScreenMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.7, 0.39),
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
        new THREE.PlaneGeometry(0.7, 0.39),
        new THREE.MeshBasicMaterial({ map: this.activityTextures[act] }),
        this.max,
      );
      m.count = 0;
      scene.add(m);
      this.activityScreenMeshes[act] = m;
    }

    this.warningMesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.13),
      new THREE.MeshBasicMaterial({ color: "#ef4444" }),
      this.max,
    );

    const allInstanced = [
      ...Object.values(this.meshes),
      this.deskLegMesh,
      this.deskDividerMesh,
      this.deskMatMesh,
      this.chairBackMesh,
      this.chairStemMesh,
      this.chairBaseMesh,
      this.pcFrontMesh,
      this.monitorStandMesh,
      this.monitorBaseMesh,
      this.headsetStandMesh,
      this.headsetCupMesh,
      this.fanBaseMesh,
      this.standbyScreenMesh,
      this.warningMesh,
    ];

    allInstanced.forEach((m) => {
      m.count = 0;
      scene.add(m);
    });
  }

  private makePixelTex(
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

  private createWoodDeskTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#4b382a";
      ctx.fillRect(0, 0, 64, 64);

      // Papan serat kayu horizontal ala meja warnet HPL
      for (let y = 0; y < 64; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? "#574131" : "#3f2e22";
        ctx.fillRect(0, y, 64, 2);
      }
      // Garis serat halus
      ctx.fillStyle = "#634b39";
      ctx.fillRect(6, 10, 22, 1);
      ctx.fillRect(34, 26, 24, 1);
      ctx.fillRect(12, 46, 28, 1);

      // Lis pinggir gelap
      ctx.strokeStyle = "#291d15";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 62, 62);
    });
  }

  private createDividerTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 60, 60);

      // Strip aksen industrial amber di atas sekat
      ctx.fillStyle = "#d97706";
      ctx.fillRect(4, 6, 56, 4);
      ctx.fillStyle = "#334155";
      ctx.fillRect(8, 16, 48, 40);
    });
  }

  private createChairFabricTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, 64, 64);

      // Lis samping merah-oranye khas kursi warnet
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(0, 0, 8, 64);
      ctx.fillRect(56, 0, 8, 64);

      // Jahitan kotak-kotak di tengah
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      for (let y = 8; y < 60; y += 12) {
        ctx.strokeRect(12, y, 40, 10);
      }
    });
  }

  private createPCSideTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 64, 64);

      // Kaca samping tempered glass gelap
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(8, 8, 48, 48);
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, 48, 48);

      // Siluet motherboard, CPU cooler & GPU di dalam casing
      ctx.fillStyle = "#27272a";
      ctx.fillRect(12, 12, 26, 30);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(20, 18, 10, 10); // Cooler ring
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(12, 34, 34, 4); // GPU LED strip
      ctx.fillStyle = "#09090b";
      ctx.fillRect(10, 46, 44, 8); // PSU shroud
    });
  }

  private createPCFrontTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#141416";
      ctx.fillRect(0, 0, 64, 64);

      // Tombol power & port USB atas
      ctx.fillStyle = "#3f3f46";
      ctx.fillRect(10, 4, 44, 6);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(14, 6, 4, 2);

      // 2 Kipas intake depan dengan ring LED amber
      for (const cy of [24, 46]) {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(14, cy - 9, 36, 18);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.strokeRect(15, cy - 8, 34, 16);
        ctx.fillStyle = "#27272a";
        ctx.fillRect(28, cy - 3, 8, 6);
      }
    });
  }

  private createKeyboardTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 32, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 64, 32);

      // Baris keycaps mekanikal
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 14; c++) {
          const isAccent =
            (r === 0 && c === 0) ||
            (r === 1 && c === 2) ||
            (r === 2 && c >= 1 && c <= 3);
          ctx.fillStyle = isAccent ? "#f59e0b" : "#d4d4d8";
          ctx.fillRect(3 + c * 4, 4 + r * 6, 3, 4);
        }
      }
      // Spacebar
      ctx.fillStyle = "#a1a1aa";
      ctx.fillRect(18, 22, 24, 4);
    });
  }

  private createMouseTexture(): THREE.CanvasTexture {
    return this.makePixelTex(32, 32, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = "#27272a";
      ctx.fillRect(4, 2, 24, 28);
      // Scroll wheel & garis LED
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(14, 5, 4, 7);
      ctx.fillRect(6, 18, 20, 2);
    });
  }

  private createFanGrillTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#0e7490";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#164e63";
      ctx.fillRect(8, 8, 48, 48);
      // Baling-baling kipas & ring jaring
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(28, 10, 8, 44);
      ctx.fillRect(10, 28, 44, 8);
      ctx.strokeStyle = "#ecfeff";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, 40, 40);
      ctx.strokeRect(22, 22, 20, 20);
    });
  }

  private createStandbyTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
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
    });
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
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(ox, 0, 64, 24);
        ctx.fillStyle = "#15803d";
        ctx.fillRect(ox, 24, 64, 40);
        ctx.fillStyle = "#27272a";
        ctx.fillRect(ox + 12, 24, 40, 40);

        ctx.fillStyle = "#facc15";
        for (let y = 26 + (f % 2) * 6; y < 62; y += 12) {
          ctx.fillRect(ox + 31, y, 2, 5);
        }

        const carX = ox + 24 + (f === 2 ? 6 : f === 3 ? -4 : 0);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(carX, 46, 14, 10);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(carX + 2, 53, 3, 2);
        ctx.fillRect(carX + 9, 53, 3, 2);
      } else if (type === "thesis") {
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#1d4ed8";
        ctx.fillRect(ox, 0, 64, 9);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(ox, 9, 64, 6);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox + 10, 17, 44, 45);

        ctx.fillStyle = "#334155";
        ctx.fillRect(ox + 18, 21, 28, 3);
        ctx.fillStyle = "#64748b";
        const lineCount = 3 + f;
        for (let l = 0; l < lineCount; l++) {
          const w = l === lineCount - 1 ? 14 + (f % 2) * 8 : 34;
          ctx.fillRect(ox + 14, 28 + l * 5, w, 2);
        }
        if (f % 2 === 0) {
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(ox + 29, 28 + (lineCount - 1) * 5, 2, 3);
        }
      } else if (type === "coding") {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#18181b";
        ctx.fillRect(ox, 0, 14, 64);
        ctx.fillStyle = "#27272a";
        ctx.fillRect(ox + 14, 0, 50, 7);

        const colors = ["#38bdf8", "#fbbf24", "#4ade80", "#c084fc", "#f87171"];
        for (let l = 0; l < 7; l++) {
          const indent = (l % 3) * 4;
          const len = 14 + ((l + f) % 4) * 6;
          ctx.fillStyle = colors[(l + f) % colors.length];
          ctx.fillRect(ox + 18 + indent, 12 + l * 6, len, 2);
        }

        ctx.fillStyle = "#14532d";
        ctx.fillRect(ox + 14, 54, 50, 10);
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(ox + 18, 58, 18 + f * 4, 2);
      } else {
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#334155";
        ctx.fillRect(ox, 0, 64, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox + 10, 3, 44, 4);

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

    let legCount = 0;
    let cupCount = 0;
    let standbyCount = 0;
    let warningCount = 0;

    this.dummy.rotation.order = "YXZ";

    state.stations.forEach((st, key) => {
      const rot = st.rot ?? 0;
      const rotAngle = rot * (Math.PI / 2);
      const p = st.parts;
      const operational = state.isOperational(st);
      const session = state.occupiedStations.get(key);

      const floorY = (st.floor ?? 0) * state.floorHeight;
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
        this.dummy.position.set(pos.x, floorY + ly, pos.z);
        this.dummy.rotation.set(extraRx, rotAngle + extraRy, 0);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(idx, this.dummy.matrix);
      };

      if (p.desk) {
        const idx = counts.desk++;
        setPartMatrix(this.meshes.desk, idx, 0, 0.75, -0.35);
        setPartMatrix(this.deskDividerMesh, idx, -0.75, 1.01, -0.35);
        setPartMatrix(this.deskMatMesh, idx, -0.02, 0.79, -0.22);

        for (const [lx, lz] of [
          [-0.71, -0.71],
          [0.71, -0.71],
          [-0.71, 0.01],
          [0.71, 0.01],
        ]) {
          setPartMatrix(this.deskLegMesh, legCount++, lx, 0.36, lz);
        }
      }

      if (p.chair) {
        const idx = counts.chair++;
        setPartMatrix(this.meshes.chair, idx, -0.1, 0.45, 0.35);
        setPartMatrix(this.chairBackMesh, idx, -0.1, 0.76, 0.56, -0.12, 0);
        setPartMatrix(this.chairStemMesh, idx, -0.1, 0.22, 0.35);
        setPartMatrix(this.chairBaseMesh, idx, -0.1, 0.03, 0.35);
      }

      if (p.pc) {
        const idx = counts.pc++;
        setPartMatrix(this.meshes.pc, idx, 0.55, 1.03, -0.35);
        setPartMatrix(this.pcFrontMesh, idx, 0.55, 1.03, -0.118);
      }

      if (p.monitor) {
        const idx = counts.monitor++;
        setPartMatrix(this.meshes.monitor, idx, -0.1, 1.13, -0.52);
        setPartMatrix(this.monitorStandMesh, idx, -0.1, 0.9, -0.54);
        setPartMatrix(this.monitorBaseMesh, idx, -0.1, 0.796, -0.51);
      }

      if (p.keyboard) {
        setPartMatrix(
          this.meshes.keyboard,
          counts.keyboard++,
          -0.15,
          0.808,
          -0.22,
        );
      }

      if (p.mouse) {
        setPartMatrix(this.meshes.mouse, counts.mouse++, 0.2, 0.809, -0.22);
      }

      if (p.headset) {
        const idx = counts.headset++;
        setPartMatrix(this.headsetStandMesh, idx, -0.62, 0.91, -0.25);
        setPartMatrix(this.meshes.headset, idx, -0.62, 1.02, -0.25);
        setPartMatrix(this.headsetCupMesh, cupCount++, -0.7, 0.99, -0.25);
        setPartMatrix(this.headsetCupMesh, cupCount++, -0.54, 0.99, -0.25);
      }

      if (p.fan) {
        const idx = counts.fan++;
        setPartMatrix(this.fanBaseMesh, idx, -0.62, 0.802, -0.52);
        setPartMatrix(
          this.meshes.fan,
          idx,
          -0.62,
          0.92,
          -0.52,
          Math.PI / 2,
          0.35,
        );
      }

      if (operational) {
        if (session && session.isSeated) {
          const actMesh = this.activityScreenMeshes[session.activity];
          setPartMatrix(
            actMesh,
            actCounts[session.activity]++,
            -0.1,
            1.13,
            -0.495,
          );
        } else {
          setPartMatrix(
            this.standbyScreenMesh,
            standbyCount++,
            -0.1,
            1.13,
            -0.495,
          );
        }
      } else {
        setPartMatrix(this.warningMesh, warningCount++, 0, 1.68, -0.35);
      }
    });

    (Object.keys(this.meshes) as ComponentType[]).forEach((key) => {
      const m = this.meshes[key];
      m.count = counts[key];
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });

    const syncExtra = (m: THREE.InstancedMesh, c: number) => {
      m.count = c;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    };

    syncExtra(this.deskLegMesh, legCount);
    syncExtra(this.deskDividerMesh, counts.desk);
    syncExtra(this.deskMatMesh, counts.desk);

    syncExtra(this.chairBackMesh, counts.chair);
    syncExtra(this.chairStemMesh, counts.chair);
    syncExtra(this.chairBaseMesh, counts.chair);

    syncExtra(this.pcFrontMesh, counts.pc);
    syncExtra(this.monitorStandMesh, counts.monitor);
    syncExtra(this.monitorBaseMesh, counts.monitor);

    syncExtra(this.headsetStandMesh, counts.headset);
    syncExtra(this.headsetCupMesh, cupCount);
    syncExtra(this.fanBaseMesh, counts.fan);

    for (const act of ACTIVITY_TYPES) {
      const m = this.activityScreenMeshes[act];
      m.count = actCounts[act];
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }

    syncExtra(this.standbyScreenMesh, standbyCount);
    syncExtra(this.warningMesh, warningCount);
  }
}
