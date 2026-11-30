import * as THREE from "three";
import {
  GameState,
  type ItemId,
  type ScreenActivityType,
} from "../core/GameState";

const ACTIVITY_TYPES: ScreenActivityType[] = [
  "game_fps",
  "game_race",
  "thesis",
  "coding",
  "browsing",
  "console_soccer",
  "console_fight",
  "console_race",
  "arcade_classic",
  "arcade_fighter",
  "arcade_rhythm",
];

interface PoolEntry {
  mesh: THREE.InstancedMesh;
  count: number;
}

export class PCBatchRenderer {
  private readonly max = 100;
  private scene: THREE.Scene;
  private pools = new Map<string, PoolEntry>();

  private standbyScreenMesh: THREE.InstancedMesh;
  private tvStandbyMesh: THREE.InstancedMesh;
  private activityScreenMeshes: Record<ScreenActivityType, THREE.InstancedMesh>;
  private activityTextures: Record<ScreenActivityType, THREE.CanvasTexture>;
  private warningMesh: THREE.InstancedMesh;

  private dummy = new THREE.Object3D();
  private screenFrame = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.dummy.rotation.order = "YXZ";

    const steelDark = new THREE.MeshLambertMaterial({ color: "#1e293b" });
    const steelLight = new THREE.MeshLambertMaterial({ color: "#71717a" });
    const matteBlack = new THREE.MeshLambertMaterial({ color: "#18181b" });
    const beigeRetro = new THREE.MeshLambertMaterial({ color: "#d6d3d1" });
    const rgbCyan = new THREE.MeshBasicMaterial({ color: "#22d3ee" });
    const rgbAmber = new THREE.MeshBasicMaterial({ color: "#f59e0b" });
    const rgbPurple = new THREE.MeshBasicMaterial({ color: "#c084fc" });

    // ==================== 1. MEJA PC (3 TIER) ====================
    // Tier 1: Meja Kayu Jadul tipis
    this.registerPool(
      "desk_t1_top",
      new THREE.BoxGeometry(1.42, 0.05, 0.76),
      new THREE.MeshLambertMaterial({
        map: this.createWoodDeskTexture("#92400e", "#78350f"),
      }),
      this.max,
    );
    this.registerPool(
      "desk_t1_leg",
      new THREE.BoxGeometry(0.045, 0.72, 0.045),
      steelLight,
      this.max * 4,
    );

    // Tier 2: Meja Bilik Pro (HPL gelap + sekat + deskmat)
    this.registerPool(
      "desk_t2_top",
      new THREE.BoxGeometry(1.56, 0.07, 0.84),
      new THREE.MeshLambertMaterial({
        map: this.createWoodDeskTexture("#574131", "#3f2e22"),
      }),
      this.max,
    );
    this.registerPool(
      "desk_t2_leg",
      new THREE.BoxGeometry(0.06, 0.72, 0.06),
      steelDark,
      this.max * 4,
    );
    this.registerPool(
      "desk_t2_div",
      new THREE.BoxGeometry(0.045, 0.52, 0.82),
      new THREE.MeshLambertMaterial({ map: this.createDividerTexture() }),
      this.max,
    );
    this.registerPool(
      "desk_t2_mat",
      new THREE.BoxGeometry(0.68, 0.01, 0.28),
      new THREE.MeshLambertMaterial({ color: "#111827" }),
      this.max,
    );

    // Tier 3: Meja Gaming RGB Lebar
    this.registerPool(
      "desk_t3_top",
      new THREE.BoxGeometry(1.74, 0.075, 0.9),
      new THREE.MeshLambertMaterial({ color: "#18181b" }),
      this.max,
    );
    this.registerPool(
      "desk_t3_led",
      new THREE.BoxGeometry(1.75, 0.022, 0.91),
      rgbCyan,
      this.max,
    );
    this.registerPool(
      "desk_t3_leg",
      new THREE.BoxGeometry(0.08, 0.72, 0.14),
      steelDark,
      this.max * 4,
    );
    this.registerPool(
      "desk_t3_mat",
      new THREE.BoxGeometry(0.96, 0.012, 0.34),
      new THREE.MeshLambertMaterial({ color: "#0f172a" }),
      this.max,
    );

    // ==================== 2. KURSI PC (3 TIER) ====================
    // Tier 1: Kursi Plastik Biasa
    const plasticBlue = new THREE.MeshLambertMaterial({ color: "#2563eb" });
    this.registerPool(
      "chair_t1_seat",
      new THREE.BoxGeometry(0.42, 0.05, 0.4),
      plasticBlue,
      this.max,
    );
    this.registerPool(
      "chair_t1_back",
      new THREE.BoxGeometry(0.4, 0.26, 0.045),
      plasticBlue,
      this.max,
    );
    this.registerPool(
      "chair_t1_leg",
      new THREE.BoxGeometry(0.035, 0.42, 0.035),
      steelLight,
      this.max * 4,
    );

    // Tier 2: Kursi Office Jaring
    const meshGrey = new THREE.MeshLambertMaterial({ color: "#334155" });
    this.registerPool(
      "chair_t2_seat",
      new THREE.BoxGeometry(0.48, 0.08, 0.46),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "chair_t2_back",
      new THREE.BoxGeometry(0.46, 0.5, 0.065),
      meshGrey,
      this.max,
    );
    this.registerPool(
      "chair_t2_arm",
      new THREE.BoxGeometry(0.045, 0.18, 0.24),
      steelDark,
      this.max * 2,
    );

    // Tier 3: Kursi Gaming Racing
    const gamingMat = new THREE.MeshLambertMaterial({
      map: this.createChairFabricTexture(),
    });
    this.registerPool(
      "chair_t3_seat",
      new THREE.BoxGeometry(0.54, 0.1, 0.52),
      gamingMat,
      this.max,
    );
    this.registerPool(
      "chair_t3_back",
      new THREE.BoxGeometry(0.52, 0.68, 0.095),
      gamingMat,
      this.max,
    );
    this.registerPool(
      "chair_t3_pillow",
      new THREE.BoxGeometry(0.24, 0.11, 0.06),
      rgbAmber,
      this.max,
    );
    this.registerPool(
      "chair_t3_arm",
      new THREE.BoxGeometry(0.06, 0.22, 0.28),
      matteBlack,
      this.max * 2,
    );

    // Shared hydraulic stem & star base for T2 & T3 chairs
    this.registerPool(
      "chair_stem",
      new THREE.CylinderGeometry(0.035, 0.04, 0.38, 8),
      steelDark,
      this.max,
    );
    this.registerPool(
      "chair_base",
      new THREE.BoxGeometry(0.46, 0.045, 0.46),
      steelDark,
      this.max,
    );

    // ==================== 3. PC CASE (3 TIER) ====================
    // Tier 1: PC Kentang Office Putih/Abu
    this.registerPool(
      "pc_t1_body",
      new THREE.BoxGeometry(0.21, 0.44, 0.42),
      beigeRetro,
      this.max,
    );
    this.registerPool(
      "pc_t1_front",
      new THREE.PlaneGeometry(0.19, 0.42),
      new THREE.MeshBasicMaterial({ map: this.createRetroPCFrontTex() }),
      this.max,
    );

    // Tier 2: PC Proper Tempered Glass + Amber LED
    this.registerPool(
      "pc_t2_body",
      new THREE.BoxGeometry(0.24, 0.48, 0.46),
      new THREE.MeshLambertMaterial({
        map: this.createPCSideTexture("#f59e0b"),
      }),
      this.max,
    );
    this.registerPool(
      "pc_t2_front",
      new THREE.PlaneGeometry(0.22, 0.46),
      new THREE.MeshBasicMaterial({
        map: this.createPCFrontTexture("#f59e0b"),
      }),
      this.max,
    );

    // Tier 3: PC Sultan Full RGB + AIO Watercooling
    this.registerPool(
      "pc_t3_body",
      new THREE.BoxGeometry(0.27, 0.54, 0.5),
      new THREE.MeshLambertMaterial({
        map: this.createPCSideTexture("#22d3ee"),
      }),
      this.max,
    );
    this.registerPool(
      "pc_t3_front",
      new THREE.PlaneGeometry(0.25, 0.52),
      new THREE.MeshBasicMaterial({
        map: this.createPCFrontTexture("#c084fc"),
      }),
      this.max,
    );
    this.registerPool(
      "pc_t3_rgb",
      new THREE.BoxGeometry(0.28, 0.025, 0.51),
      rgbCyan,
      this.max,
    );

    // ==================== 4. MONITOR (3 TIER) ====================
    // Tier 1: Monitor Kotak 4:3 bezel tebal
    this.registerPool(
      "mon_t1_body",
      new THREE.BoxGeometry(0.56, 0.44, 0.09),
      new THREE.MeshLambertMaterial({ color: "#57534e" }),
      this.max,
    );
    // Tier 2: Monitor 24" 1080p
    this.registerPool(
      "mon_t2_body",
      new THREE.BoxGeometry(0.76, 0.45, 0.045),
      matteBlack,
      this.max,
    );
    // Tier 3: Monitor Ultrawide 34" + Sayap Miring + LED Belakang
    this.registerPool(
      "mon_t3_body",
      new THREE.BoxGeometry(1.06, 0.46, 0.045),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "mon_t3_led",
      new THREE.BoxGeometry(0.84, 0.04, 0.02),
      rgbCyan,
      this.max,
    );

    this.registerPool(
      "mon_stand",
      new THREE.BoxGeometry(0.09, 0.22, 0.05),
      steelDark,
      this.max,
    );
    this.registerPool(
      "mon_base",
      new THREE.BoxGeometry(0.28, 0.022, 0.18),
      steelDark,
      this.max,
    );

    // ==================== 5. KEYBOARD, MOUSE & AKSESORIS ====================
    this.registerPool(
      "kb_t1",
      new THREE.BoxGeometry(0.44, 0.026, 0.16),
      beigeRetro,
      this.max,
    );
    this.registerPool(
      "kb_t2",
      new THREE.BoxGeometry(0.44, 0.028, 0.16),
      new THREE.MeshLambertMaterial({
        map: this.createKeyboardTexture("#f59e0b"),
      }),
      this.max,
    );
    this.registerPool(
      "kb_t3",
      new THREE.BoxGeometry(0.4, 0.03, 0.15),
      new THREE.MeshLambertMaterial({
        map: this.createKeyboardTexture("#22d3ee"),
      }),
      this.max,
    );

    this.registerPool(
      "ms_t1",
      new THREE.BoxGeometry(0.075, 0.028, 0.115),
      beigeRetro,
      this.max,
    );
    this.registerPool(
      "ms_t2",
      new THREE.BoxGeometry(0.08, 0.03, 0.12),
      new THREE.MeshLambertMaterial({
        map: this.createMouseTexture("#f59e0b"),
      }),
      this.max,
    );
    this.registerPool(
      "ms_t3",
      new THREE.BoxGeometry(0.078, 0.03, 0.12),
      new THREE.MeshLambertMaterial({
        map: this.createMouseTexture("#22d3ee"),
      }),
      this.max,
    );

    this.registerPool(
      "headset_band",
      new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI),
      new THREE.MeshLambertMaterial({ color: "#27272a" }),
      this.max,
    );
    this.registerPool(
      "headset_stand",
      new THREE.BoxGeometry(0.05, 0.25, 0.05),
      steelDark,
      this.max,
    );
    this.registerPool(
      "headset_cup",
      new THREE.BoxGeometry(0.04, 0.085, 0.075),
      rgbAmber,
      this.max * 2,
    );

    this.registerPool(
      "fan_cage",
      new THREE.CylinderGeometry(0.11, 0.11, 0.055, 14),
      new THREE.MeshLambertMaterial({ map: this.createFanGrillTexture() }),
      this.max,
    );
    this.registerPool(
      "fan_base",
      new THREE.BoxGeometry(0.12, 0.035, 0.12),
      steelDark,
      this.max,
    );

    // ==================== 6. CONSOLE SETUP (MEJA TV, TV, PS2-5, SOFA) ====================
    this.registerPool(
      "tv_stand_body",
      new THREE.BoxGeometry(1.64, 0.42, 0.48),
      new THREE.MeshLambertMaterial({
        map: this.createWoodDeskTexture("#4b382a", "#291d15"),
      }),
      this.max,
    );
    this.registerPool(
      "tv_stand_leg",
      new THREE.BoxGeometry(0.08, 0.08, 0.42),
      steelDark,
      this.max * 2,
    );

    // TV Kecil 32" & TV Besar 55"
    this.registerPool(
      "tv_small_body",
      new THREE.BoxGeometry(0.86, 0.52, 0.06),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "tv_large_body",
      new THREE.BoxGeometry(1.24, 0.78, 0.065),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "tv_large_ambi",
      new THREE.BoxGeometry(1.28, 0.82, 0.02),
      rgbAmber,
      this.max,
    );

    // PlayStation 2, 3, 4, 5 & Stick Nganggur di Meja TV
    this.registerPool(
      "ps2_body",
      new THREE.BoxGeometry(0.24, 0.08, 0.3),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "ps2_stripe",
      new THREE.BoxGeometry(0.245, 0.015, 0.28),
      new THREE.MeshBasicMaterial({ color: "#2563eb" }),
      this.max,
    );
    this.registerPool(
      "ps3_body",
      new THREE.BoxGeometry(0.29, 0.095, 0.29),
      new THREE.MeshLambertMaterial({ color: "#27272a" }),
      this.max,
    );
    this.registerPool(
      "ps4_body",
      new THREE.BoxGeometry(0.28, 0.065, 0.31),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "ps4_led",
      new THREE.BoxGeometry(0.015, 0.012, 0.3),
      rgbCyan,
      this.max,
    );
    this.registerPool(
      "ps5_shell",
      new THREE.BoxGeometry(0.12, 0.38, 0.27),
      new THREE.MeshLambertMaterial({ color: "#f8fafc" }),
      this.max,
    );
    this.registerPool(
      "ps5_core",
      new THREE.BoxGeometry(0.075, 0.36, 0.25),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "ps5_led",
      new THREE.BoxGeometry(0.085, 0.3, 0.015),
      rgbCyan,
      this.max,
    );
    this.registerPool(
      "console_pad_idle",
      new THREE.BoxGeometry(0.15, 0.032, 0.09),
      matteBlack,
      this.max * 2,
    );

    // Sofa Single (1P) & Sofa Double (2P) — permukaan bantalan pas di 0.42m
    const sofaSingleMat = new THREE.MeshLambertMaterial({ color: "#b45309" });
    const sofaDoubleMat = new THREE.MeshLambertMaterial({ color: "#991b1b" });
    this.registerPool(
      "sofa_1_base",
      new THREE.BoxGeometry(0.8, 0.16, 0.64),
      steelDark,
      this.max,
    );
    this.registerPool(
      "sofa_1_seat",
      new THREE.BoxGeometry(0.84, 0.26, 0.68),
      sofaSingleMat,
      this.max,
    );
    this.registerPool(
      "sofa_1_back",
      new THREE.BoxGeometry(0.84, 0.54, 0.16),
      sofaSingleMat,
      this.max,
    );
    this.registerPool(
      "sofa_2_base",
      new THREE.BoxGeometry(1.5, 0.16, 0.64),
      steelDark,
      this.max,
    );
    this.registerPool(
      "sofa_2_seat",
      new THREE.BoxGeometry(1.54, 0.26, 0.68),
      sofaDoubleMat,
      this.max,
    );
    this.registerPool(
      "sofa_2_back",
      new THREE.BoxGeometry(1.54, 0.54, 0.16),
      sofaDoubleMat,
      this.max,
    );
    this.registerPool(
      "sofa_2_arm",
      new THREE.BoxGeometry(0.14, 0.46, 0.68),
      sofaDoubleMat,
      this.max * 2,
    );

    // ==================== 7. MESIN ARCADE SATUAN ====================
    const arcadeColors: Record<
      "arcade_classic" | "arcade_fighter" | "arcade_rhythm",
      { body: string; marquee: string; title: string }
    > = {
      arcade_classic: {
        body: "#1d4ed8",
        marquee: "#facc15",
        title: "METAL SLUG X",
      },
      arcade_fighter: {
        body: "#dc2626",
        marquee: "#f97316",
        title: "TEKKEN TAG",
      },
      arcade_rhythm: {
        body: "#4c1d95",
        marquee: "#22d3ee",
        title: "BEAT MANIA",
      },
    };

    (
      Object.keys(arcadeColors) as Array<
        "arcade_classic" | "arcade_fighter" | "arcade_rhythm"
      >
    ).forEach((arcId) => {
      const cfg = arcadeColors[arcId];
      this.registerPool(
        `${arcId}_body`,
        new THREE.BoxGeometry(0.78, 1.88, 0.72),
        new THREE.MeshLambertMaterial({ color: cfg.body }),
        this.max,
      );
      this.registerPool(
        `${arcId}_marquee`,
        new THREE.PlaneGeometry(0.7, 0.22),
        new THREE.MeshBasicMaterial({
          map: this.createArcadeMarqueeTex(cfg.title, cfg.marquee),
        }),
        this.max,
      );
    });

    this.registerPool(
      "arcade_deck",
      new THREE.BoxGeometry(0.82, 0.1, 0.34),
      matteBlack,
      this.max,
    );
    this.registerPool(
      "arcade_stick",
      new THREE.CylinderGeometry(0.015, 0.015, 0.08, 6),
      rgbAmber,
      this.max * 2,
    );
    this.registerPool(
      "arcade_btn",
      new THREE.BoxGeometry(0.18, 0.025, 0.1),
      rgbPurple,
      this.max,
    );

    // ==================== 8. LAYAR MONITOR / TV / ARCADE ====================
    this.standbyScreenMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.createStandbyTexture() }),
      this.max,
    );
    this.tvStandbyMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.createConsoleDashboardTex() }),
      this.max,
    );

    this.activityTextures = {
      game_fps: this.createActivitySheet("game_fps"),
      game_race: this.createActivitySheet("game_race"),
      thesis: this.createActivitySheet("thesis"),
      coding: this.createActivitySheet("coding"),
      browsing: this.createActivitySheet("browsing"),
      console_soccer: this.createActivitySheet("console_soccer"),
      console_fight: this.createActivitySheet("console_fight"),
      console_race: this.createActivitySheet("console_race"),
      arcade_classic: this.createActivitySheet("arcade_classic"),
      arcade_fighter: this.createActivitySheet("arcade_fighter"),
      arcade_rhythm: this.createActivitySheet("arcade_rhythm"),
    };

    this.activityScreenMeshes = {} as Record<
      ScreenActivityType,
      THREE.InstancedMesh
    >;
    for (const act of ACTIVITY_TYPES) {
      const m = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1, 1),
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

    this.standbyScreenMesh.count = 0;
    this.tvStandbyMesh.count = 0;
    this.warningMesh.count = 0;
    scene.add(this.standbyScreenMesh, this.tvStandbyMesh, this.warningMesh);
  }

  private registerPool(
    key: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    maxCount: number,
  ) {
    const mesh = new THREE.InstancedMesh(geo, mat, maxCount);
    mesh.count = 0;
    this.scene.add(mesh);
    this.pools.set(key, { mesh, count: 0 });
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

  private createWoodDeskTexture(
    cMain: string,
    cStripe: string,
  ): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = cMain;
      ctx.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? cMain : cStripe;
        ctx.fillRect(0, y, 64, 2);
      }
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 62, 62);
    });
  }

  private createDividerTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(4, 6, 56, 4);
      ctx.fillStyle = "#334155";
      ctx.fillRect(8, 16, 48, 40);
    });
  }

  private createChairFabricTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(0, 0, 9, 64);
      ctx.fillRect(55, 0, 9, 64);
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 2;
      for (let y = 8; y < 60; y += 12) ctx.strokeRect(13, y, 38, 10);
    });
  }

  private createRetroPCFrontTex(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#d6d3d1";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(10, 6, 44, 7);
      ctx.fillRect(10, 16, 44, 7);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(14, 30, 5, 4);
      ctx.fillStyle = "#78716c";
      for (let y = 42; y < 58; y += 4) ctx.fillRect(12, y, 40, 2);
    });
  }

  private createPCSideTexture(accent: string): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(8, 8, 48, 48);
      ctx.fillStyle = "#27272a";
      ctx.fillRect(12, 12, 26, 30);
      ctx.fillStyle = accent;
      ctx.fillRect(20, 18, 10, 10);
      ctx.fillRect(12, 34, 34, 4);
    });
  }

  private createPCFrontTexture(accent: string): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#141416";
      ctx.fillRect(0, 0, 64, 64);
      for (const cy of [18, 36, 52]) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(15, cy - 6, 34, 12);
      }
    });
  }

  private createKeyboardTexture(accent: string): THREE.CanvasTexture {
    return this.makePixelTex(64, 32, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 64, 32);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 14; c++) {
          ctx.fillStyle = r === 0 && c === 0 ? accent : "#d4d4d8";
          ctx.fillRect(3 + c * 4, 4 + r * 6, 3, 4);
        }
      }
    });
  }

  private createMouseTexture(accent: string): THREE.CanvasTexture {
    return this.makePixelTex(32, 32, (ctx) => {
      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = accent;
      ctx.fillRect(14, 5, 4, 7);
      ctx.fillRect(6, 18, 20, 2);
    });
  }

  private createFanGrillTexture(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#0e7490";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(28, 10, 8, 44);
      ctx.fillRect(10, 28, 44, 8);
    });
  }

  private createArcadeMarqueeTex(
    title: string,
    bg: string,
  ): THREE.CanvasTexture {
    return this.makePixelTex(128, 32, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 128, 32);
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 124, 28);
      ctx.fillStyle = "#09090b";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, 64, 16);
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
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(14, 18, 36, 5);
    });
  }

  private createConsoleDashboardTex(): THREE.CanvasTexture {
    return this.makePixelTex(64, 64, (ctx) => {
      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i === 0 ? "#38bdf8" : "#1d4ed8";
        ctx.fillRect(8 + i * 13, 22, 10, 10);
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(8, 38, 32, 3);
    });
  }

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
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(ox + 4, 57, 22 - f * 2, 4);
      } else if (type === "game_race") {
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(ox, 0, 64, 24);
        ctx.fillStyle = "#27272a";
        ctx.fillRect(ox + 12, 24, 40, 40);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(ox + 24 + (f % 2) * 5, 46, 14, 10);
      } else if (type === "thesis") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#1d4ed8";
        ctx.fillRect(ox, 0, 64, 9);
        ctx.fillStyle = "#64748b";
        for (let l = 0; l < 4 + (f % 2); l++) {
          ctx.fillRect(ox + 10, 18 + l * 7, 40, 3);
        }
      } else if (type === "coding") {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(ox, 0, 64, 64);
        const colors = ["#38bdf8", "#fbbf24", "#4ade80", "#c084fc"];
        for (let l = 0; l < 7; l++) {
          ctx.fillStyle = colors[(l + f) % colors.length];
          ctx.fillRect(ox + 10 + (l % 3) * 4, 10 + l * 7, 24, 3);
        }
      } else if (type === "console_soccer") {
        // Lapangan bola hijau + scoreboard + P1, P2 & bola
        ctx.fillStyle = "#15803d";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#166534";
        ctx.fillRect(ox, 16, 64, 16);
        ctx.fillRect(ox, 48, 64, 16);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(ox + 5, 11, 54, 48);
        ctx.beginPath();
        ctx.moveTo(ox + 32, 11);
        ctx.lineTo(ox + 32, 59);
        ctx.stroke();
        ctx.fillStyle = "#09090b";
        ctx.fillRect(ox + 18, 2, 28, 7);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(ox + 20, 4, 8, 3);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(ox + 36, 4, 8, 3);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(ox + 14 + f * 4, 24, 6, 7);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(ox + 44 - f * 3, 36, 6, 7);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(ox + 28 + (f % 2) * 6, 30 + f * 2, 4, 4);
      } else if (type === "console_fight") {
        // Arena fighting 1v1 + HP bar + efek jurus
        ctx.fillStyle = "#1e1b4b";
        ctx.fillRect(ox, 0, 64, 44);
        ctx.fillStyle = "#451a03";
        ctx.fillRect(ox, 44, 64, 20);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(ox + 5, 5, 22 - f * 2, 4);
        ctx.fillRect(ox + 37 + f * 2, 5, 22 - f * 2, 4);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(ox + 14 + f * 3, 26, 10, 18);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(ox + 40 - f * 3, 26, 10, 18);
        if (f % 2 === 1) {
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(ox + 27, 29, 10, 8);
        }
      } else if (type === "console_race") {
        // Balapan console malam + lampu neon + 2 mobil
        ctx.fillStyle = "#09090b";
        ctx.fillRect(ox, 0, 64, 22);
        ctx.fillStyle = "#18181b";
        ctx.fillRect(ox + 8, 22, 48, 42);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(ox + 31, 24 + (f % 2) * 8, 2, 8);
        ctx.fillRect(ox + 31, 44 + (f % 2) * 8, 2, 8);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(ox + 16 + (f % 2) * 4, 45, 12, 9);
        ctx.fillStyle = "#22d3ee";
        ctx.fillRect(ox + 36 - (f % 2) * 4, 38, 11, 8);
      } else if (type === "arcade_classic") {
        // Side-scroller run & gun ala Metal Slug
        ctx.fillStyle = "#0369a1";
        ctx.fillRect(ox, 0, 64, 46);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(ox, 46, 64, 18);
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(ox + 10, 32, 9, 14);
        ctx.fillStyle = "#facc15";
        ctx.fillRect(ox + 22 + f * 7, 36, 5, 3);
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(ox + 48 - f * 2, 31, 10, 15);
      } else if (type === "arcade_fighter") {
        // Arcade fighting klasik + combo flash
        ctx.fillStyle = "#31102f";
        ctx.fillRect(ox, 0, 64, 48);
        ctx.fillStyle = "#1f2937";
        ctx.fillRect(ox, 48, 64, 16);
        ctx.fillStyle = "#f97316";
        ctx.fillRect(ox + 6, 5, 22 - f * 2, 4);
        ctx.fillRect(ox + 36 + f * 2, 5, 22 - f * 2, 4);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(ox + 13 + f * 3, 30, 10, 18);
        ctx.fillStyle = "#a855f7";
        ctx.fillRect(ox + 41 - f * 3, 30, 10, 18);
        if (f === 2 || f === 3) {
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(ox + 26, 33, 12, 8);
        }
      } else if (type === "arcade_rhythm") {
        // Rhythm notes 4 lane turun ke garis hit bawah
        ctx.fillStyle = "#09090b";
        ctx.fillRect(ox, 0, 64, 64);
        const laneColors = ["#22d3ee", "#f43f5e", "#facc15", "#a855f7"];
        for (let l = 0; l < 4; l++) {
          const lx = ox + 8 + l * 13;
          ctx.fillStyle = "#18181b";
          ctx.fillRect(lx, 4, 10, 54);
          const ny = 6 + ((f * 14 + l * 11) % 44);
          ctx.fillStyle = laneColors[l];
          ctx.fillRect(lx + 1, ny, 8, 5);
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox + 6, 52, 52, 3);
      } else {
        ctx.fillStyle = "#f1f5f9";
        ctx.fillRect(ox, 0, 64, 64);
        ctx.fillStyle = "#f97316";
        ctx.fillRect(ox + 6, 14 - (f % 2) * 4, 52, 16);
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
    this.pools.forEach((p) => {
      p.count = 0;
    });

    const actCounts: Record<ScreenActivityType, number> = {
      game_fps: 0,
      game_race: 0,
      thesis: 0,
      coding: 0,
      browsing: 0,
      console_soccer: 0,
      console_fight: 0,
      console_race: 0,
      arcade_classic: 0,
      arcade_fighter: 0,
      arcade_rhythm: 0,
    };

    let standbyCount = 0;
    let tvStandbyCount = 0;
    let warningCount = 0;

    state.stations.forEach((st, key) => {
      const rot = st.rot ?? 0;
      const rotAngle = rot * (Math.PI / 2);
      const cos = Math.cos(rotAngle);
      const sin = Math.sin(rotAngle);
      const center = state.getStationWorldCenter(st);
      const floorY = (st.floor ?? 0) * state.floorHeight;
      const operational = state.isOperational(st);
      const sessions = state.occupiedStations.get(key) ?? [];
      const activeSessions = sessions.filter((s) => s.isSeated);
      const activeSession = activeSessions[0];

      const push = (
        poolKey: string,
        lx: number,
        ly: number,
        lz: number,
        rx = 0,
        ry = 0,
        sx = 1,
        sy = 1,
        sz = 1,
      ) => {
        const entry = this.pools.get(poolKey);
        if (!entry || entry.count >= entry.mesh.instanceMatrix.count) return;
        const wx = center.x + lx * cos + lz * sin;
        const wz = center.z - lx * sin + lz * cos;
        this.dummy.position.set(wx, floorY + ly, wz);
        this.dummy.rotation.set(rx, rotAngle + ry, 0);
        this.dummy.scale.set(sx, sy, sz);
        this.dummy.updateMatrix();
        entry.mesh.setMatrixAt(entry.count++, this.dummy.matrix);
      };

      const placeScreen = (
        mesh: THREE.InstancedMesh,
        idx: number,
        lx: number,
        ly: number,
        lz: number,
        w: number,
        h: number,
        rx = 0,
      ) => {
        const wx = center.x + lx * cos + lz * sin;
        const wz = center.z - lx * sin + lz * cos;
        this.dummy.position.set(wx, floorY + ly, wz);
        this.dummy.rotation.set(rx, rotAngle, 0);
        this.dummy.scale.set(w, h, 1);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(idx, this.dummy.matrix);
      };

      // ==================== RENDER ARCADE ====================
      if (st.kind === "arcade") {
        const arcId = st.parts.arcade;
        if (arcId) {
          push(`${arcId}_body`, 0, 0.94, -0.22);
          push(`${arcId}_marquee`, 0, 1.72, 0.145);
          push("arcade_deck", 0, 0.98, 0.22, 0.14);
          push("arcade_stick", -0.18, 1.05, 0.22);
          push("arcade_stick", 0.12, 1.05, 0.22);
          push("arcade_btn", -0.04, 1.03, 0.24, 0.14);

          if (operational) {
            if (activeSession) {
              const m = this.activityScreenMeshes[activeSession.activity];
              placeScreen(
                m,
                actCounts[activeSession.activity]++,
                0,
                1.34,
                0.155,
                0.62,
                0.44,
                -0.22,
              );
            } else {
              placeScreen(
                this.standbyScreenMesh,
                standbyCount++,
                0,
                1.34,
                0.155,
                0.62,
                0.44,
                -0.22,
              );
            }
          } else {
            placeScreen(this.warningMesh, warningCount++, 0, 2.05, -0.15, 1, 1);
          }
        }
        return;
      }

      // ==================== RENDER CONSOLE SETUP ====================
      if (st.kind === "console") {
        const p = st.parts;
        if (p.tv_stand) {
          push("tv_stand_body", 0, 0.25, -0.64);
          push("tv_stand_leg", -0.74, 0.04, -0.64);
          push("tv_stand_leg", 0.74, 0.04, -0.64);
        }

        if (p.tv === "tv_small") {
          push("tv_small_body", -0.22, 0.76, -0.66);
          push("mon_stand", -0.22, 0.5, -0.67);
          push("mon_base", -0.22, 0.47, -0.66);
        } else if (p.tv === "tv_large") {
          push("tv_large_body", -0.15, 0.89, -0.66);
          push("tv_large_ambi", -0.15, 0.89, -0.695);
          push("mon_stand", -0.15, 0.5, -0.67);
          push("mon_base", -0.15, 0.47, -0.66);
        }

        if (p.console === "ps2") {
          push("ps2_body", 0.62, 0.5, -0.58);
          push("ps2_stripe", 0.62, 0.52, -0.58);
        } else if (p.console === "ps3") {
          push("ps3_body", 0.62, 0.51, -0.58);
        } else if (p.console === "ps4") {
          push("ps4_body", 0.62, 0.495, -0.58);
          push("ps4_led", 0.62, 0.525, -0.58);
        } else if (p.console === "ps5") {
          push("ps5_shell", 0.64, 0.65, -0.58);
          push("ps5_core", 0.64, 0.65, -0.58);
          push("ps5_led", 0.64, 0.65, -0.445);
        }

        // Stick PS nganggur di atas meja TV (berkurang sesuai jumlah pemain yang duduk)
        const maxPads = p.sofa === "sofa_double" ? 2 : 1;
        const idlePads = Math.max(0, maxPads - activeSessions.length);
        if (idlePads >= 1) push("console_pad_idle", 0.24, 0.476, -0.5);
        if (idlePads >= 2)
          push("console_pad_idle", 0.42, 0.476, -0.48, 0, 0.25);

        if (p.sofa === "sofa_single") {
          push("sofa_1_base", 0, 0.08, 0.46);
          push("sofa_1_seat", 0, 0.29, 0.46);
          push("sofa_1_back", 0, 0.52, 0.72);
        } else if (p.sofa === "sofa_double") {
          push("sofa_2_base", 0, 0.08, 0.46);
          push("sofa_2_seat", 0, 0.29, 0.46);
          push("sofa_2_back", 0, 0.52, 0.72);
          push("sofa_2_arm", -0.76, 0.35, 0.46);
          push("sofa_2_arm", 0.76, 0.35, 0.46);
        }

        if (operational && p.tv) {
          const isLarge = p.tv === "tv_large";
          const sx = isLarge ? -0.15 : -0.22;
          const sy = isLarge ? 0.89 : 0.76;
          const sw = isLarge ? 1.16 : 0.8;
          const sh = isLarge ? 0.71 : 0.46;

          if (activeSession) {
            const m = this.activityScreenMeshes[activeSession.activity];
            placeScreen(
              m,
              actCounts[activeSession.activity]++,
              sx,
              sy,
              -0.625,
              sw,
              sh,
            );
          } else {
            placeScreen(
              this.tvStandbyMesh,
              tvStandbyCount++,
              sx,
              sy,
              -0.625,
              sw,
              sh,
            );
          }
        } else {
          placeScreen(this.warningMesh, warningCount++, 0, 1.45, -0.45, 1, 1);
        }
        return;
      }

      // ==================== RENDER PC SETUP (3 TIER) ====================
      const p = st.parts;
      const deskTier: ItemId = p.desk ?? "desk_t2";

      if (p.desk) {
        if (deskTier === "desk_t1") {
          push("desk_t1_top", 0, 0.745, -0.35);
          for (const [lx, lz] of [
            [-0.65, -0.68],
            [0.65, -0.68],
            [-0.65, -0.02],
            [0.65, -0.02],
          ]) {
            push("desk_t1_leg", lx, 0.36, lz);
          }
        } else if (deskTier === "desk_t3") {
          push("desk_t3_top", 0, 0.75, -0.35);
          push("desk_t3_led", 0, 0.73, -0.35);
          push("desk_t3_mat", -0.04, 0.794, -0.2);
          for (const [lx, lz] of [
            [-0.78, -0.7],
            [0.78, -0.7],
            [-0.78, 0.0],
            [0.78, 0.0],
          ]) {
            push("desk_t3_leg", lx, 0.36, lz);
          }
        } else {
          push("desk_t2_top", 0, 0.75, -0.35);
          push("desk_t2_div", -0.75, 1.01, -0.35);
          push("desk_t2_mat", -0.02, 0.79, -0.22);
          for (const [lx, lz] of [
            [-0.71, -0.71],
            [0.71, -0.71],
            [-0.71, 0.01],
            [0.71, 0.01],
          ]) {
            push("desk_t2_leg", lx, 0.36, lz);
          }
        }
      }

      if (p.chair === "chair_t1") {
        push("chair_t1_seat", -0.1, 0.43, 0.35);
        push("chair_t1_back", -0.1, 0.58, 0.53);
        for (const [ox, oz] of [
          [-0.17, 0.19],
          [0.17, 0.19],
          [-0.17, 0.51],
          [0.17, 0.51],
        ]) {
          push("chair_t1_leg", -0.1 + ox, 0.21, oz);
        }
      } else if (p.chair === "chair_t2") {
        push("chair_t2_seat", -0.1, 0.45, 0.35);
        push("chair_t2_back", -0.1, 0.74, 0.56, -0.1);
        push("chair_t2_arm", -0.33, 0.56, 0.35);
        push("chair_t2_arm", 0.13, 0.56, 0.35);
        push("chair_stem", -0.1, 0.22, 0.35);
        push("chair_base", -0.1, 0.03, 0.35);
      } else if (p.chair === "chair_t3") {
        push("chair_t3_seat", -0.1, 0.46, 0.35);
        push("chair_t3_back", -0.1, 0.82, 0.57, -0.14);
        push("chair_t3_pillow", -0.1, 1.04, 0.52, -0.14);
        push("chair_t3_arm", -0.36, 0.58, 0.35);
        push("chair_t3_arm", 0.16, 0.58, 0.35);
        push("chair_stem", -0.1, 0.22, 0.35);
        push("chair_base", -0.1, 0.03, 0.35);
      }

      if (p.pc === "pc_t1") {
        push("pc_t1_body", 0.54, 1.0, -0.35);
        push("pc_t1_front", 0.54, 1.0, -0.138);
      } else if (p.pc === "pc_t2") {
        push("pc_t2_body", 0.55, 1.03, -0.35);
        push("pc_t2_front", 0.55, 1.03, -0.118);
      } else if (p.pc === "pc_t3") {
        push("pc_t3_body", 0.58, 1.06, -0.35);
        push("pc_t3_front", 0.58, 1.06, -0.098);
        push("pc_t3_rgb", 0.58, 1.34, -0.35);
      }

      let screenW = 0.7;
      let screenH = 0.39;
      let screenZ = -0.495;
      if (p.monitor === "monitor_t1") {
        push("mon_t1_body", -0.1, 1.12, -0.52);
        push("mon_stand", -0.1, 0.9, -0.54);
        push("mon_base", -0.1, 0.796, -0.51);
        screenW = 0.46;
        screenH = 0.36;
        screenZ = -0.472;
      } else if (p.monitor === "monitor_t2") {
        push("mon_t2_body", -0.1, 1.13, -0.52);
        push("mon_stand", -0.1, 0.9, -0.54);
        push("mon_base", -0.1, 0.796, -0.51);
      } else if (p.monitor === "monitor_t3") {
        push("mon_t3_body", -0.12, 1.14, -0.52);
        push("mon_t3_led", -0.12, 1.14, -0.546);
        push("mon_stand", -0.12, 0.9, -0.54);
        push("mon_base", -0.12, 0.796, -0.51);
        screenW = 0.98;
        screenH = 0.4;
      }

      if (p.keyboard === "keyboard_t1") push("kb_t1", -0.15, 0.805, -0.22);
      else if (p.keyboard === "keyboard_t2") push("kb_t2", -0.15, 0.808, -0.22);
      else if (p.keyboard === "keyboard_t3") push("kb_t3", -0.15, 0.81, -0.22);

      if (p.mouse === "mouse_t1") push("ms_t1", 0.2, 0.806, -0.22);
      else if (p.mouse === "mouse_t2") push("ms_t2", 0.2, 0.809, -0.22);
      else if (p.mouse === "mouse_t3") push("ms_t3", 0.2, 0.81, -0.22);

      if (p.headset) {
        push("headset_stand", -0.62, 0.91, -0.25);
        push("headset_band", -0.62, 1.02, -0.25);
        push("headset_cup", -0.7, 0.99, -0.25);
        push("headset_cup", -0.54, 0.99, -0.25);
      }

      if (p.fan) {
        push("fan_base", -0.62, 0.802, -0.52);
        push("fan_cage", -0.62, 0.92, -0.52, Math.PI / 2, 0.35);
      }

      if (operational) {
        const monX = p.monitor === "monitor_t3" ? -0.12 : -0.1;
        if (activeSession) {
          const actMesh = this.activityScreenMeshes[activeSession.activity];
          placeScreen(
            actMesh,
            actCounts[activeSession.activity]++,
            monX,
            1.13,
            screenZ,
            screenW,
            screenH,
          );
        } else {
          placeScreen(
            this.standbyScreenMesh,
            standbyCount++,
            monX,
            1.13,
            screenZ,
            screenW,
            screenH,
          );
        }
      } else {
        placeScreen(this.warningMesh, warningCount++, 0, 1.68, -0.35, 1, 1);
      }
    });

    this.pools.forEach((p) => {
      p.mesh.count = p.count;
      p.mesh.instanceMatrix.needsUpdate = true;
      if (p.count > 0) p.mesh.computeBoundingSphere();
    });

    for (const act of ACTIVITY_TYPES) {
      const m = this.activityScreenMeshes[act];
      m.count = actCounts[act];
      m.instanceMatrix.needsUpdate = true;
      if (m.count > 0) m.computeBoundingSphere();
    }

    this.standbyScreenMesh.count = standbyCount;
    this.standbyScreenMesh.instanceMatrix.needsUpdate = true;
    if (standbyCount > 0) this.standbyScreenMesh.computeBoundingSphere();

    this.tvStandbyMesh.count = tvStandbyCount;
    this.tvStandbyMesh.instanceMatrix.needsUpdate = true;
    if (tvStandbyCount > 0) this.tvStandbyMesh.computeBoundingSphere();

    this.warningMesh.count = warningCount;
    this.warningMesh.instanceMatrix.needsUpdate = true;
    if (warningCount > 0) this.warningMesh.computeBoundingSphere();
  }
}
