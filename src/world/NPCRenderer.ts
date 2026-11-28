import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { type CustomerNPC } from "../core/NPCManager";

type BodyBuild = "kid" | "slim" | "regular" | "chubby";
type Gender = "male" | "female";

interface BoxTaperSpec {
  y0: number;
  y1: number;
  topW: number;
  topD: number;
  botW: number;
  botD: number;
  topOx?: number;
  topOz?: number;
  botOx?: number;
  botOz?: number;
  uvRect?: [number, number, number, number];
}

interface NPCAppearance {
  gender: Gender;
  build: BodyBuild;
  heightScale: number;
  widthScale: number;
  depthScale: number;
  headScale: number;
  chestScale: number;
  hairStyle: 0 | 1 | 2 | 3; // 0: pendek/bob berponi, 1: ponytail/gondrong, 2: topi cap, 3: panjang tergerai/side-part
  hairColor: number;
  hasGlasses: boolean;
  glassesColor: number;
  hasBackpack: boolean;
  backpackColor: number;
  hasSkirt: boolean;
  isLongSkirt: boolean;
  shirtColor: number;
  pantsColor: number;
  shoeColor: number;
}

const MALE_HAIR_COLORS = [
  0x18181b, // Hitam pekat
  0x27272a, // Hitam arang
  0x3f2305, // Cokelat tua
  0x5c3a21, // Cokelat kopi
  0x1e293b, // Biru gelap
  0x475569, // Abu ash
];

const FEMALE_HAIR_COLORS = [
  0x18181b, // Hitam pekat
  0x3f2305, // Cokelat tua
  0x6b3e26, // Cokelat chestnut
  0xe2e8f0, // Silver / ash white
  0x1e293b, // Biru malam
  0x4c1d95, // Ungu gelap
  0x7c2d12, // Auburn
];

const CAP_COLORS = [0x1e293b, 0xdc2626, 0x0284c7, 0xd97706, 0x18181b, 0x15803d];

const GLASSES_COLORS = [0x09090b, 0x3f2305, 0x64748b, 0x7f1d1d];

const MALE_SHIRT_PALETTE = [
  0x1e293b, // Navy gelap
  0x334155, // Slate abu
  0x18181b, // Kaos hitam
  0xf8fafc, // Kaos putih
  0x991b1b, // Merah marun
  0x065f46, // Hijau botol
  0x1d4ed8, // Biru royal
  0xb45309, // Cokelat karamel
  0x4338ca, // Indigo
];

const FEMALE_SHIRT_PALETTE = [
  0xf43f5e, // Rose
  0xa855f7, // Lavender
  0xec4899, // Pink
  0x14b8a6, // Mint teal
  0xfbbf24, // Kuning pastel
  0xf8fafc, // Putih cream
  0x38bdf8, // Sky blue
  0x334155, // Charcoal streetwear
  0xfb7185, // Coral
];

const BOTTOM_PALETTE = [
  0x1e293b, // Navy gelap
  0x334155, // Abu denim
  0x4c1d95, // Ungu gelap
  0x881337, // Maroon
  0x27272a, // Hitam
  0x0f766e, // Tosca gelap
  0x3f3f46, // Charcoal
  0x1e3a8a, // Jeans biru
];

const SHOE_PALETTE = [
  0x18181b, // Hitam boots
  0xe4e4e7, // Putih sneakers
  0x334155, // Abu tua
  0x5c3a21, // Cokelat kulit
  0x1e3a8a, // Biru navy
  0x991b1b, // Merah sneakers
];

const BACKPACK_COLORS = [0x1e293b, 0x374151, 0x7f1d1d, 0x14532d, 0x1e3a8a];

export class NPCRenderer {
  private readonly max = 35;

  private headMesh: THREE.InstancedMesh;
  private hairCrownMesh: THREE.InstancedMesh;
  private hairSideLocksMesh: THREE.InstancedMesh;
  private hairBackLongMesh: THREE.InstancedMesh;
  private ponytailMesh: THREE.InstancedMesh;
  private capVisorMesh: THREE.InstancedMesh;
  private glassesMesh: THREE.InstancedMesh;

  private torsoMesh: THREE.InstancedMesh;
  private chestMesh: THREE.InstancedMesh;
  private skirtMesh: THREE.InstancedMesh;
  private backpackMesh: THREE.InstancedMesh;

  private legLMesh: THREE.InstancedMesh;
  private legRMesh: THREE.InstancedMesh;
  private shoeLMesh: THREE.InstancedMesh;
  private shoeRMesh: THREE.InstancedMesh;
  private armLMesh: THREE.InstancedMesh;
  private armRMesh: THREE.InstancedMesh;

  private dummy = new THREE.Object3D();
  private colorHelper = new THREE.Color();
  private appearanceCache = new Map<string, NPCAppearance>();

  constructor(scene: THREE.Scene) {
    this.dummy.rotation.order = "YXZ";

    const headMat = new THREE.MeshLambertMaterial({
      map: this.createHeadAtlasTexture(),
    });
    const hairMat = new THREE.MeshLambertMaterial({
      map: this.createHairTexture(),
    });
    const torsoMat = new THREE.MeshLambertMaterial({
      map: this.createShirtAtlasTexture(),
    });
    const chestMat = new THREE.MeshLambertMaterial({
      map: this.createChestTexture(),
    });
    const skirtMat = new THREE.MeshLambertMaterial({
      map: this.createSkirtTexture(),
    });
    const legMat = new THREE.MeshLambertMaterial({
      map: this.createLegTexture(),
    });
    const armMat = new THREE.MeshLambertMaterial({
      map: this.createSleeveTexture(),
    });
    const shoeMat = new THREE.MeshLambertMaterial({
      map: this.createShoeTexture(),
    });
    const solidMat = new THREE.MeshLambertMaterial();

    this.headMesh = new THREE.InstancedMesh(
      this.createHeadGeometry(),
      headMat,
      this.max,
    );
    this.hairCrownMesh = new THREE.InstancedMesh(
      this.createHairCrownGeometry(),
      hairMat,
      this.max,
    );
    this.hairSideLocksMesh = new THREE.InstancedMesh(
      this.createSideLocksGeometry(),
      hairMat,
      this.max,
    );
    this.hairBackLongMesh = new THREE.InstancedMesh(
      this.createBackLongHairGeometry(),
      hairMat,
      this.max,
    );
    this.ponytailMesh = new THREE.InstancedMesh(
      this.createAngledPonytailGeometry(),
      hairMat,
      this.max,
    );
    this.capVisorMesh = new THREE.InstancedMesh(
      this.createCapVisorGeometry(),
      hairMat,
      this.max,
    );
    this.glassesMesh = new THREE.InstancedMesh(
      this.createHollowGlassesGeometry(),
      solidMat,
      this.max,
    );

    this.torsoMesh = new THREE.InstancedMesh(
      this.createTorsoGeometry(),
      torsoMat,
      this.max,
    );
    this.chestMesh = new THREE.InstancedMesh(
      this.createChestWedgeGeometry(),
      chestMat,
      this.max,
    );
    this.skirtMesh = new THREE.InstancedMesh(
      this.createSkirtGeometry(),
      skirtMat,
      this.max,
    );
    this.backpackMesh = new THREE.InstancedMesh(
      this.createBackpackGeometry(),
      solidMat,
      this.max,
    );

    this.legLMesh = new THREE.InstancedMesh(
      this.createTaperedLimbGeometry(0.132, 0.14, 0.112, 0.12),
      legMat,
      this.max,
    );
    this.legRMesh = new THREE.InstancedMesh(
      this.createTaperedLimbGeometry(0.132, 0.14, 0.112, 0.12),
      legMat,
      this.max,
    );
    this.armLMesh = new THREE.InstancedMesh(
      this.createTaperedLimbGeometry(0.115, 0.12, 0.098, 0.104),
      armMat,
      this.max,
    );
    this.armRMesh = new THREE.InstancedMesh(
      this.createTaperedLimbGeometry(0.115, 0.12, 0.098, 0.104),
      armMat,
      this.max,
    );

    const shoeGeo = this.createLayeredShoeGeometry();
    this.shoeLMesh = new THREE.InstancedMesh(shoeGeo, shoeMat, this.max);
    this.shoeRMesh = new THREE.InstancedMesh(shoeGeo, shoeMat, this.max);

    this.getAllMeshes().forEach((m) => {
      m.count = 0;
      scene.add(m);
    });
  }

  private getAllMeshes(): THREE.InstancedMesh[] {
    return [
      this.headMesh,
      this.hairCrownMesh,
      this.hairSideLocksMesh,
      this.hairBackLongMesh,
      this.ponytailMesh,
      this.capVisorMesh,
      this.glassesMesh,
      this.torsoMesh,
      this.chestMesh,
      this.skirtMesh,
      this.backpackMesh,
      this.legLMesh,
      this.legRMesh,
      this.shoeLMesh,
      this.shoeRMesh,
      this.armLMesh,
      this.armRMesh,
    ];
  }

  // PRNG independen agar setiap atribut karakter benar-benar acak dan tidak berkorelasi
  private createRng(seedStr: string): () => number {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  private createTaperedBox(
    spec: BoxTaperSpec,
    faceUVs?: {
      front?: [number, number, number, number];
      back?: [number, number, number, number];
      right?: [number, number, number, number];
      left?: [number, number, number, number];
      top?: [number, number, number, number];
      bottom?: [number, number, number, number];
    },
  ): THREE.BufferGeometry {
    const {
      y0,
      y1,
      topW,
      topD,
      botW,
      botD,
      topOx = 0,
      topOz = 0,
      botOx = 0,
      botOz = 0,
      uvRect = [0, 0, 1, 1],
    } = spec;

    const tlf: [number, number, number] = [
      -topW / 2 + topOx,
      y1,
      topD / 2 + topOz,
    ];
    const trf: [number, number, number] = [
      topW / 2 + topOx,
      y1,
      topD / 2 + topOz,
    ];
    const trb: [number, number, number] = [
      topW / 2 + topOx,
      y1,
      -topD / 2 + topOz,
    ];
    const tlb: [number, number, number] = [
      -topW / 2 + topOx,
      y1,
      -topD / 2 + topOz,
    ];

    const blf: [number, number, number] = [
      -botW / 2 + botOx,
      y0,
      botD / 2 + botOz,
    ];
    const brf: [number, number, number] = [
      botW / 2 + botOx,
      y0,
      botD / 2 + botOz,
    ];
    const brb: [number, number, number] = [
      botW / 2 + botOx,
      y0,
      -botD / 2 + botOz,
    ];
    const blb: [number, number, number] = [
      -botW / 2 + botOx,
      y0,
      -botD / 2 + botOz,
    ];

    const positions: number[] = [];
    const uvs: number[] = [];

    const pushQuad = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
      rect: [number, number, number, number],
    ) => {
      const [u0, v0, u1, v1] = rect;
      positions.push(...p0, ...p1, ...p2);
      uvs.push(u0, v0, u1, v0, u1, v1);
      positions.push(...p0, ...p2, ...p3);
      uvs.push(u0, v0, u1, v1, u0, v1);
    };

    pushQuad(blf, brf, trf, tlf, faceUVs?.front ?? uvRect);
    pushQuad(brb, blb, tlb, trb, faceUVs?.back ?? uvRect);
    pushQuad(brf, brb, trb, trf, faceUVs?.right ?? uvRect);
    pushQuad(blb, blf, tlf, tlb, faceUVs?.left ?? uvRect);
    pushQuad(tlf, trf, trb, tlb, faceUVs?.top ?? uvRect);
    pushQuad(blb, brb, brf, blf, faceUVs?.bottom ?? uvRect);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }

  private createHeadGeometry(): THREE.BufferGeometry {
    return this.createTaperedBox(
      {
        y0: -0.135,
        y1: 0.135,
        topW: 0.28,
        topD: 0.275,
        botW: 0.265,
        botD: 0.26,
      },
      {
        front: [0.0, 0.5, 0.5, 1.0],
        right: [0.5, 0.5, 1.0, 1.0],
        left: [0.5, 0.5, 1.0, 1.0],
        back: [0.0, 0.0, 0.5, 0.5],
        top: [0.5, 0.0, 1.0, 0.5],
        bottom: [0.5, 0.0, 1.0, 0.5],
      },
    );
  }

  private createHairCrownGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    parts.push(
      this.createTaperedBox({
        y0: 0.035,
        y1: 0.156,
        topW: 0.304,
        topD: 0.302,
        botW: 0.308,
        botD: 0.304,
        topOz: -0.004,
        botOz: -0.004,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: -0.12,
        y1: 0.04,
        topW: 0.306,
        topD: 0.09,
        botW: 0.296,
        botD: 0.085,
        topOz: -0.11,
        botOz: -0.112,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: 0.032,
        y1: 0.125,
        topW: 0.295,
        topD: 0.032,
        botW: 0.29,
        botD: 0.028,
        topOz: 0.145,
        botOz: 0.148,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: 0.008,
        y1: 0.04,
        topW: 0.085,
        topD: 0.028,
        botW: 0.065,
        botD: 0.024,
        topOx: -0.03,
        botOx: -0.025,
        topOz: 0.148,
        botOz: 0.15,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: 0.014,
        y1: 0.04,
        topW: 0.065,
        topD: 0.028,
        botW: 0.05,
        botD: 0.024,
        topOx: 0.075,
        botOx: 0.08,
        topOz: 0.148,
        botOz: 0.15,
      }),
    );
    return mergeGeometries(parts, false);
  }

  private createSideLocksGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    for (const sx of [-1, 1]) {
      parts.push(
        this.createTaperedBox({
          y0: -0.145,
          y1: 0.08,
          topW: 0.036,
          topD: 0.068,
          botW: 0.028,
          botD: 0.052,
          topOx: sx * 0.146,
          botOx: sx * 0.142,
          topOz: 0.082,
          botOz: 0.095,
        }),
      );
    }
    return mergeGeometries(parts, false);
  }

  private createBackLongHairGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    parts.push(
      this.createTaperedBox({
        y0: -0.26,
        y1: -0.05,
        topW: 0.296,
        topD: 0.065,
        botW: 0.265,
        botD: 0.048,
        topOz: -0.128,
        botOz: -0.138,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: -0.32,
        y1: -0.25,
        topW: 0.24,
        topD: 0.045,
        botW: 0.19,
        botD: 0.032,
        topOz: -0.138,
        botOz: -0.142,
      }),
    );
    return mergeGeometries(parts, false);
  }

  private createAngledPonytailGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    parts.push(
      this.createTaperedBox({
        y0: -0.02,
        y1: 0.025,
        topW: 0.065,
        topD: 0.065,
        botW: 0.065,
        botD: 0.065,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: -0.13,
        y1: -0.015,
        topW: 0.075,
        topD: 0.075,
        botW: 0.105,
        botD: 0.095,
        botOz: -0.02,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: -0.23,
        y1: -0.13,
        topW: 0.1,
        topD: 0.09,
        botW: 0.045,
        botD: 0.045,
        topOz: -0.02,
        botOz: -0.045,
      }),
    );
    return mergeGeometries(parts, false);
  }

  private createCapVisorGeometry(): THREE.BufferGeometry {
    return this.createTaperedBox({
      y0: -0.014,
      y1: 0.012,
      topW: 0.275,
      topD: 0.14,
      botW: 0.295,
      botD: 0.155,
      botOz: 0.012,
    });
  }

  private createHollowGlassesGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    const pushPart = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
    ) => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      parts.push(g.index ? g.toNonIndexed() : g);
    };

    const frontZ = 0.144;
    const t = 0.012;
    const lensW = 0.084;
    const lensH = 0.062;

    for (const cx of [-0.056, 0.056]) {
      pushPart(lensW, t, 0.016, cx, lensH / 2, frontZ);
      pushPart(lensW, t, 0.016, cx, -lensH / 2, frontZ);
      pushPart(t, lensH, 0.016, cx - lensW / 2 + t / 2, 0, frontZ);
      pushPart(t, lensH, 0.016, cx + lensW / 2 - t / 2, 0, frontZ);
    }
    pushPart(0.032, 0.011, 0.016, 0, 0.012, frontZ);
    pushPart(0.011, 0.011, 0.142, -0.142, 0.012, 0.072);
    pushPart(0.011, 0.011, 0.142, 0.142, 0.012, 0.072);

    return mergeGeometries(parts, false);
  }

  private createTorsoGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    parts.push(
      this.createTaperedBox(
        {
          y0: -0.05,
          y1: 0.24,
          topW: 0.35,
          topD: 0.195,
          botW: 0.295,
          botD: 0.165,
        },
        {
          front: [0.0, 0.45, 0.5, 1.0],
          back: [0.5, 0.45, 1.0, 1.0],
          right: [0.0, 0.45, 0.5, 1.0],
          left: [0.0, 0.45, 0.5, 1.0],
          top: [0.0, 0.9, 0.5, 1.0],
          bottom: [0.0, 0.45, 0.5, 0.55],
        },
      ),
    );
    parts.push(
      this.createTaperedBox(
        {
          y0: -0.24,
          y1: -0.05,
          topW: 0.295,
          topD: 0.165,
          botW: 0.335,
          botD: 0.19,
        },
        {
          front: [0.0, 0.0, 0.5, 0.45],
          back: [0.5, 0.0, 1.0, 0.45],
          right: [0.0, 0.0, 0.5, 0.45],
          left: [0.0, 0.0, 0.5, 0.45],
          top: [0.0, 0.4, 0.5, 0.45],
          bottom: [0.0, 0.0, 0.5, 0.1],
        },
      ),
    );
    return mergeGeometries(parts, false);
  }

  private createChestWedgeGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    parts.push(
      this.createTaperedBox(
        {
          y0: -0.015,
          y1: 0.068,
          topW: 0.338,
          topD: 0.04,
          botW: 0.342,
          botD: 0.095,
          topOz: 0.01,
          botOz: 0.036,
        },
        {
          front: [0.0, 0.45, 1.0, 1.0],
          right: [0.0, 0.45, 1.0, 1.0],
          left: [0.0, 0.45, 1.0, 1.0],
          top: [0.0, 0.85, 1.0, 1.0],
          back: [0.0, 0.45, 1.0, 1.0],
          bottom: [0.0, 0.0, 1.0, 0.45],
        },
      ),
    );
    parts.push(
      this.createTaperedBox(
        {
          y0: -0.062,
          y1: -0.015,
          topW: 0.342,
          topD: 0.095,
          botW: 0.312,
          botD: 0.032,
          topOz: 0.036,
          botOz: 0.004,
        },
        {
          front: [0.0, 0.0, 1.0, 0.45],
          right: [0.0, 0.0, 1.0, 0.45],
          left: [0.0, 0.0, 1.0, 0.45],
          bottom: [0.0, 0.0, 1.0, 0.25],
          top: [0.0, 0.45, 1.0, 0.6],
          back: [0.0, 0.0, 1.0, 0.45],
        },
      ),
    );
    return mergeGeometries(parts, false);
  }

  private createSkirtGeometry(): THREE.BufferGeometry {
    // Rok A-line lebih mekar di sisi depan & belakang (botD: 0.335) agar lutut tidak tembus saat berjalan
    return this.createTaperedBox({
      y0: -0.23,
      y1: 0.0,
      topW: 0.315,
      topD: 0.195,
      botW: 0.44,
      botD: 0.335,
    });
  }

  private createBackpackGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    parts.push(
      this.createTaperedBox({
        y0: -0.16,
        y1: 0.15,
        topW: 0.24,
        topD: 0.1,
        botW: 0.26,
        botD: 0.12,
      }),
    );
    parts.push(
      this.createTaperedBox({
        y0: -0.14,
        y1: 0.01,
        topW: 0.19,
        topD: 0.04,
        botW: 0.2,
        botD: 0.045,
        topOz: -0.065,
        botOz: -0.072,
      }),
    );
    return mergeGeometries(parts, false);
  }

  private createTaperedLimbGeometry(
    topW: number,
    topD: number,
    botW: number,
    botD: number,
  ): THREE.BufferGeometry {
    return this.createTaperedBox({
      y0: -0.5,
      y1: 0.5,
      topW,
      topD,
      botW,
      botD,
    });
  }

  private createLayeredShoeGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    parts.push(
      this.createTaperedBox(
        {
          y0: 0.0,
          y1: 0.032,
          topW: 0.132,
          topD: 0.205,
          botW: 0.136,
          botD: 0.212,
          topOz: 0.028,
          botOz: 0.03,
        },
        {
          front: [0, 0, 1, 0.3],
          back: [0, 0, 1, 0.3],
          right: [0, 0, 1, 0.3],
          left: [0, 0, 1, 0.3],
          top: [0, 0, 1, 0.3],
          bottom: [0, 0, 1, 0.3],
        },
      ),
    );
    parts.push(
      this.createTaperedBox(
        {
          y0: 0.032,
          y1: 0.078,
          topW: 0.122,
          topD: 0.155,
          botW: 0.13,
          botD: 0.198,
          topOz: 0.008,
          botOz: 0.026,
        },
        {
          front: [0, 0.3, 1, 0.72],
          back: [0, 0.3, 1, 0.72],
          right: [0, 0.3, 1, 0.72],
          left: [0, 0.3, 1, 0.72],
          top: [0, 0.3, 1, 0.72],
          bottom: [0, 0.3, 1, 0.72],
        },
      ),
    );
    parts.push(
      this.createTaperedBox(
        {
          y0: 0.078,
          y1: 0.108,
          topW: 0.128,
          topD: 0.138,
          botW: 0.128,
          botD: 0.142,
          topOz: 0.0,
          botOz: 0.002,
        },
        {
          front: [0, 0.72, 1, 1.0],
          back: [0, 0.72, 1, 1.0],
          right: [0, 0.72, 1, 1.0],
          left: [0, 0.72, 1, 1.0],
          top: [0, 0.72, 1, 1.0],
          bottom: [0, 0.72, 1, 1.0],
        },
      ),
    );
    return mergeGeometries(parts, false);
  }

  private getAppearance(npc: CustomerNPC): NPCAppearance {
    const cached = this.appearanceCache.get(npc.id);
    if (cached) return cached;

    const rng = this.createRng(npc.id);

    // 55% Cowok, 45% Cewek (seimbang & natural untuk pengunjung warnet)
    const gender: Gender = rng() < 0.55 ? "male" : "female";

    // Distribusi postur tubuh (bocil diperkecil jadi ~10%, cowok rata-rata lebih tinggi)
    const rBuild = rng();
    let build: BodyBuild = "regular";
    let heightScale = 1.0;
    let widthScale = 1.0;
    let depthScale = 1.0;
    let headScale = 1.0;

    if (rBuild < 0.1) {
      build = "kid";
      heightScale = 0.8 + rng() * 0.06;
      widthScale = 0.86 + rng() * 0.05;
      depthScale = 0.88;
      headScale = 0.94;
    } else if (rBuild < 0.44) {
      build = "slim";
      heightScale = 1.06 + rng() * 0.09; // Jangkung 1.06x..1.15x
      widthScale = 0.9 + rng() * 0.05;
      depthScale = 0.9;
      headScale = 1.02;
    } else if (rBuild < 0.68) {
      build = "chubby";
      heightScale = 0.97 + rng() * 0.08;
      widthScale = 1.15 + rng() * 0.11;
      depthScale = 1.18;
      headScale = 1.03;
    } else {
      build = "regular";
      heightScale = 1.0 + rng() * 0.08;
      widthScale = 0.96 + rng() * 0.06;
      depthScale = 0.98;
      headScale = 1.0;
    }

    if (gender === "female") {
      widthScale *= 0.91;
      heightScale *= 0.93; // Cewek rata-rata sedikit lebih pendek dari cowok
    }

    const chestScale =
      gender === "female" && build !== "kid" ? 0.8 + rng() * 0.35 : 0;

    // Gaya rambut benar-benar acak per individu
    const rHair = rng();
    let hairStyle: 0 | 1 | 2 | 3 = 0;
    if (gender === "female") {
      hairStyle = rHair < 0.32 ? 3 : rHair < 0.64 ? 1 : rHair < 0.9 ? 0 : 2;
    } else {
      hairStyle = rHair < 0.42 ? 0 : rHair < 0.72 ? 1 : rHair < 0.94 ? 2 : 3;
    }

    const hairPalette =
      gender === "female" ? FEMALE_HAIR_COLORS : MALE_HAIR_COLORS;
    const hairColor =
      hairStyle === 2
        ? CAP_COLORS[Math.floor(rng() * CAP_COLORS.length)]
        : hairPalette[Math.floor(rng() * hairPalette.length)];

    // Bawahan cewek: 42% celana panjang, 34% rok pendek, 24% rok panjang (independen!)
    let hasSkirt = false;
    let isLongSkirt = false;
    if (gender === "female") {
      const rBottom = rng();
      if (rBottom < 0.34) {
        hasSkirt = true;
        isLongSkirt = false;
      } else if (rBottom < 0.58) {
        hasSkirt = true;
        isLongSkirt = true;
      }
    }

    const isStudentOrCoder =
      npc.screenActivity === "thesis" || npc.screenActivity === "coding";

    // Kacamata & ransel dikocok terpisah supaya tidak menumpuk di satu karakter terus
    const hasGlasses = isStudentOrCoder ? rng() < 0.28 : rng() < 0.1;
    const glassesColor =
      GLASSES_COLORS[Math.floor(rng() * GLASSES_COLORS.length)];

    const hasBackpack = isStudentOrCoder ? rng() < 0.65 : rng() < 0.16;
    const backpackColor =
      BACKPACK_COLORS[Math.floor(rng() * BACKPACK_COLORS.length)];

    const shirtColor =
      gender === "female"
        ? FEMALE_SHIRT_PALETTE[Math.floor(rng() * FEMALE_SHIRT_PALETTE.length)]
        : MALE_SHIRT_PALETTE[Math.floor(rng() * MALE_SHIRT_PALETTE.length)];

    const pantsColor =
      BOTTOM_PALETTE[Math.floor(rng() * BOTTOM_PALETTE.length)];

    const shoeColor = SHOE_PALETTE[Math.floor(rng() * SHOE_PALETTE.length)];

    const appearance: NPCAppearance = {
      gender,
      build,
      heightScale,
      widthScale,
      depthScale,
      headScale,
      chestScale,
      hairStyle,
      hairColor,
      hasGlasses,
      glassesColor,
      hasBackpack,
      backpackColor,
      hasSkirt,
      isLongSkirt,
      shirtColor,
      pantsColor,
      shoeColor,
    };

    this.appearanceCache.set(npc.id, appearance);
    return appearance;
  }

  private createHeadAtlasTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(0, 0, 32, 8);
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(0, 8, 32, 2);

    ctx.fillStyle = "#3f3f46";
    ctx.fillRect(5, 13, 6, 1);
    ctx.fillRect(21, 13, 6, 1);

    ctx.fillStyle = "#09090b";
    ctx.fillRect(5, 15, 7, 2);
    ctx.fillRect(20, 15, 7, 2);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(5, 17, 2, 4);
    ctx.fillRect(25, 17, 2, 4);
    ctx.fillStyle = "#18181b";
    ctx.fillRect(7, 17, 4, 4);
    ctx.fillRect(21, 17, 4, 4);

    ctx.fillStyle = "#52525b";
    ctx.fillRect(7, 20, 4, 1);
    ctx.fillRect(21, 20, 4, 1);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(7, 17, 2, 2);
    ctx.fillRect(21, 17, 2, 2);

    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(4, 22, 3, 1);
    ctx.fillRect(25, 22, 3, 1);
    ctx.fillStyle = "#713f12";
    ctx.fillRect(14, 25, 4, 1);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(32, 0, 32, 10);
    ctx.fillRect(45, 16, 5, 6);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(0, 32, 32, 24);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createHairTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = "#e4e4e7";
    for (let x = 1; x < 32; x += 3) {
      ctx.fillRect(x, 0, 1, 32);
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 4, 32, 3);
    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 27, 32, 5);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createShirtAtlasTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(11, 0, 10, 4);
    ctx.fillStyle = "#a1a1aa";
    ctx.fillRect(13, 0, 6, 2);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(0, 0, 2, 32);
    ctx.fillRect(30, 0, 2, 32);
    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(4, 16, 24, 3);

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 28, 32, 4);
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(15, 5, 2, 22);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(32, 0, 32, 3);
    ctx.fillRect(32, 28, 32, 4);
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(38, 7, 20, 2);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createChestTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 16, 6);
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(0, 6, 16, 3);

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 9, 16, 4);
    ctx.fillStyle = "#a1a1aa";
    ctx.fillRect(0, 13, 16, 3);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createSkirtTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 32, 32);

    ctx.fillStyle = "#a1a1aa";
    ctx.fillRect(0, 0, 32, 4);

    for (let x = 2; x < 32; x += 4) {
      ctx.fillStyle = "#d4d4d8";
      ctx.fillRect(x, 4, 2, 25);
      ctx.fillStyle = "#f4f4f5";
      ctx.fillRect(x + 2, 4, 1, 25);
    }

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 29, 32, 3);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createLegTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 32;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 16, 32);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillRect(3, 14, 10, 3);
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(0, 0, 2, 32);
    ctx.fillRect(14, 0, 2, 32);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createSleeveTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 32;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 16, 32);

    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(2, 15, 12, 2);

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 27, 16, 5);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createShoeTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext("2d")!;

    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 0, 16, 4);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 4, 16, 7);
    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(6, 5, 4, 4);

    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(0, 11, 16, 5);
    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 11, 16, 1);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public sync(customers: CustomerNPC[]) {
    const count = Math.min(customers.length, this.max);

    if (this.appearanceCache.size > 60) {
      const activeIds = new Set(customers.map((c) => c.id));
      for (const id of this.appearanceCache.keys()) {
        if (!activeIds.has(id)) this.appearanceCache.delete(id);
      }
    }

    for (let i = 0; i < count; i++) {
      const npc = customers[i];
      const app = this.getAppearance(npc);
      const hScale = app.heightScale;
      const wScale = app.widthScale;
      const dScale = app.depthScale;
      const hdScale = app.headScale;

      const isSitting = npc.state === "PLAYING";
      const isPaying = npc.state === "PAYING";
      const isWalking = !isSitting && !isPaying;

      const cos = Math.cos(npc.rotY);
      const sin = Math.sin(npc.rotY);

      const placePart = (
        mesh: THREE.InstancedMesh,
        lx: number,
        ly: number,
        lz: number,
        rx = 0,
        rz = 0,
        sx = 1,
        sy = 1,
        sz = 1,
      ) => {
        const wx = npc.x + lx * cos + lz * sin;
        const wz = npc.z - lx * sin + lz * cos;
        this.dummy.position.set(wx, ly, wz);
        this.dummy.rotation.set(rx, npc.rotY, rz);
        this.dummy.scale.set(sx, sy, sz);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      };

      // Limit ROM ayunan kaki khusus karakter ber-rok agar kain rok tidak pernah tertembus lutut
      const strideAmp = app.hasSkirt ? (app.isLongSkirt ? 0.2 : 0.34) : 0.56;
      const stride = isWalking ? Math.sin(npc.walkPhase) * strideAmp : 0;
      const walkBob = isWalking ? Math.abs(Math.sin(npc.walkPhase)) * 0.026 : 0;
      const walkSway = isWalking ? Math.sin(npc.walkPhase) * 0.024 : 0;

      const hipY = isSitting ? npc.y + 0.56 : npc.y + 0.48 * hScale + walkBob;

      let torsoPitch = isWalking ? 0.035 : 0;
      let torsoRoll = walkSway;
      let torsoForwardZ = 0;
      let headPitch = 0;
      let headYaw = 0;
      let isThinking = false;

      if (isSitting) {
        if (
          npc.screenActivity === "game_fps" ||
          npc.screenActivity === "game_race"
        ) {
          torsoPitch = 0.16;
          torsoForwardZ = 0.035;
          torsoRoll = Math.sin(npc.walkPhase * 0.35) * 0.05;
          headPitch = -0.13;
          headYaw = Math.sin(npc.walkPhase * 0.25) * 0.06;
        } else if (
          npc.screenActivity === "thesis" ||
          npc.screenActivity === "coding"
        ) {
          const cycle = (npc.walkPhase * 0.11) % (Math.PI * 2);
          isThinking = cycle > Math.PI * 1.48;
          torsoPitch = isThinking ? -0.04 : 0.06;
          torsoForwardZ = isThinking ? -0.01 : 0.02;
          headPitch = isThinking ? -0.17 : 0.05;
        } else {
          torsoPitch = -0.07;
          torsoForwardZ = -0.02;
          headPitch = -0.04;
        }
      } else if (isPaying) {
        headPitch = 0.08 + Math.sin(npc.timer * 9) * 0.06;
      }

      // 1. TORSO TAPERED, CHEST WEDGE HORIZONTAL, ROK DINAMIS & RANSEL
      const torsoCenterY = hipY + 0.24 * hScale;
      placePart(
        this.torsoMesh,
        0,
        torsoCenterY,
        torsoForwardZ,
        torsoPitch,
        torsoRoll,
        wScale,
        hScale,
        dScale,
      );

      if (app.chestScale > 0) {
        const chestLocalY = 0.325 * hScale;
        const chestLocalZ = 0.086 * dScale;
        const cz =
          torsoForwardZ +
          chestLocalZ * Math.cos(torsoPitch) +
          chestLocalY * Math.sin(torsoPitch);
        const cy =
          hipY +
          chestLocalY * Math.cos(torsoPitch) -
          chestLocalZ * Math.sin(torsoPitch);
        placePart(
          this.chestMesh,
          0,
          cy,
          cz,
          torsoPitch,
          torsoRoll,
          wScale,
          hScale * (0.92 + (app.chestScale - 0.8) * 0.25),
          dScale * app.chestScale,
        );
      } else {
        placePart(this.chestMesh, 0, -10, 0, 0, 0, 0, 0, 0);
      }

      if (app.hasSkirt) {
        const skirtScaleY = (app.isLongSkirt ? 1.72 : 0.96) * hScale;
        if (isSitting) {
          const sitSkirtY = app.isLongSkirt ? 1.25 : 0.85;
          placePart(
            this.skirtMesh,
            0,
            hipY + 0.035,
            0.04,
            -Math.PI / 2.15,
            0,
            wScale * 1.03,
            sitSkirtY,
            dScale * 1.04,
          );
        } else {
          // Rok ikut terdorong halus ke depan mengikuti langkah lutut (rx negatif = maju ke +Z)
          const skirtDynamicPitch = -Math.abs(stride) * 0.28;
          placePart(
            this.skirtMesh,
            0,
            hipY + 0.02 * hScale,
            0.008,
            skirtDynamicPitch,
            torsoRoll * 0.5,
            wScale * 1.02,
            skirtScaleY,
            dScale * 1.05,
          );
        }
      } else {
        placePart(this.skirtMesh, 0, -10, 0, 0, 0, 0, 0, 0);
      }

      if (app.hasBackpack && !isSitting) {
        placePart(
          this.backpackMesh,
          0,
          torsoCenterY + 0.02 * hScale,
          -0.095 * dScale - 0.05,
          torsoPitch,
          torsoRoll,
          wScale * 0.95,
          hScale,
          1,
        );
      } else {
        placePart(this.backpackMesh, 0, -10, 0, 0, 0, 0, 0, 0);
      }

      // 2. KEPALA VOXEL, PONI 3D BERLAPIS, PONYTAIL MIRING & KACAMATA
      const torsoLen = 0.48 * hScale;
      const neckOffset = 0.135 * hdScale;
      const headOffsetZ =
        torsoForwardZ + Math.sin(torsoPitch) * (torsoLen + neckOffset * 0.5);
      const headY = hipY + Math.cos(torsoPitch) * (torsoLen + neckOffset);

      this.dummy.position.set(
        npc.x + headOffsetZ * sin,
        headY,
        npc.z + headOffsetZ * cos,
      );
      this.dummy.rotation.set(headPitch, npc.rotY + headYaw, torsoRoll * 0.5);
      this.dummy.scale.set(hdScale, hdScale, hdScale);
      this.dummy.updateMatrix();
      this.headMesh.setMatrixAt(i, this.dummy.matrix);

      const hCos = Math.cos(npc.rotY + headYaw);
      const hSin = Math.sin(npc.rotY + headYaw);
      const placeHeadAcc = (
        mesh: THREE.InstancedMesh,
        lx: number,
        lyOffset: number,
        lzOffset: number,
        sx = 1,
        sy = 1,
        sz = 1,
        extraRx = 0,
        extraRz = 0,
      ) => {
        const slx = lx * hdScale;
        const sly = lyOffset * hdScale;
        const slz = lzOffset * hdScale;
        const totalZ =
          headOffsetZ + slz * Math.cos(headPitch) + sly * Math.sin(headPitch);
        const totalY =
          headY + sly * Math.cos(headPitch) - slz * Math.sin(headPitch);
        this.dummy.position.set(
          npc.x + slx * hCos + totalZ * hSin,
          totalY,
          npc.z - slx * hSin + totalZ * hCos,
        );
        this.dummy.rotation.set(
          headPitch + extraRx,
          npc.rotY + headYaw,
          torsoRoll * 0.5 + extraRz,
        );
        this.dummy.scale.set(sx * hdScale, sy * hdScale, sz * hdScale);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      };

      const crownScaleY = app.hairStyle === 1 ? 1.08 : 1.0;
      placeHeadAcc(this.hairCrownMesh, 0, 0, 0, 1, crownScaleY, 1);

      if (app.hairStyle === 2) {
        // Topi Cap streetwear
        placeHeadAcc(this.capVisorMesh, 0, 0.088, 0.168, 1, 1, 1, 0.08, 0);
        placeHeadAcc(this.hairSideLocksMesh, 0, -10, 0, 0, 0, 0);
        placeHeadAcc(this.hairBackLongMesh, 0, -10, 0, 0, 0, 0);
        placeHeadAcc(this.ponytailMesh, 0, -10, 0, 0, 0, 0);
      } else if (app.hairStyle === 3) {
        // Rambut panjang tergerai + side locks
        const longScaleY = isSitting ? 0.62 : 1.0;
        placeHeadAcc(this.hairBackLongMesh, 0, 0, 0, 1, longScaleY, 1);
        placeHeadAcc(this.hairSideLocksMesh, 0, 0, 0, 1, 1, 1);
        placeHeadAcc(this.capVisorMesh, 0, -10, 0, 0, 0, 0);
        placeHeadAcc(this.ponytailMesh, 0, -10, 0, 0, 0, 0);
      } else if (app.gender === "female" && app.hairStyle === 1) {
        // Cewek ponytail miring belakang
        const tailSway = isWalking ? Math.sin(npc.walkPhase) * 0.18 : 0.04;
        placeHeadAcc(this.hairSideLocksMesh, 0, 0, 0, 1, 0.85, 1);
        placeHeadAcc(
          this.ponytailMesh,
          -0.055,
          0.025,
          -0.155,
          1,
          1,
          1,
          0.42,
          -0.32 + tailSway,
        );
        placeHeadAcc(this.hairBackLongMesh, 0, -10, 0, 0, 0, 0);
        placeHeadAcc(this.capVisorMesh, 0, -10, 0, 0, 0, 0);
      } else {
        // Rambut bob cewek / pendek berponi cowok
        if (app.gender === "female") {
          placeHeadAcc(this.hairSideLocksMesh, 0, 0, 0, 1, 0.8, 1);
        } else {
          placeHeadAcc(this.hairSideLocksMesh, 0, -10, 0, 0, 0, 0);
        }
        placeHeadAcc(this.hairBackLongMesh, 0, -10, 0, 0, 0, 0);
        placeHeadAcc(this.ponytailMesh, 0, -10, 0, 0, 0, 0);
        placeHeadAcc(this.capVisorMesh, 0, -10, 0, 0, 0, 0);
      }

      if (app.hasGlasses) {
        placeHeadAcc(this.glassesMesh, 0, -0.015, 0, 1, 1, 1);
      } else {
        placeHeadAcc(this.glassesMesh, 0, -10, 0, 0, 0, 0);
      }

      // 3. KAKI TAPERED & SEPATU BERLAPIS
      const legThick = wScale * 0.94;
      const legDepth = dScale * 0.94;
      const legX = 0.084 * wScale;
      const shoeScaleX = legThick;
      const shoeScaleY = hScale;
      const shoeScaleZ = Math.max(0.88, hScale * 0.96);

      if (isSitting) {
        const thighLen = 0.36;
        placePart(
          this.legLMesh,
          -legX,
          hipY + 0.02,
          thighLen * 0.5,
          -Math.PI / 2,
          0,
          legThick,
          thighLen,
          legDepth,
        );
        placePart(
          this.legRMesh,
          legX,
          hipY + 0.02,
          thighLen * 0.5,
          -Math.PI / 2,
          0,
          legThick,
          thighLen,
          legDepth,
        );
        placePart(
          this.shoeLMesh,
          -legX,
          hipY - 0.035,
          thighLen + 0.02,
          -Math.PI / 2,
          0,
          shoeScaleX,
          shoeScaleY,
          shoeScaleZ,
        );
        placePart(
          this.shoeRMesh,
          legX,
          hipY - 0.035,
          thighLen + 0.02,
          -Math.PI / 2,
          0,
          shoeScaleX,
          shoeScaleY,
          shoeScaleZ,
        );
      } else {
        const legLen = 0.38 * hScale;
        const halfLeg = legLen * 0.5;

        placePart(
          this.legLMesh,
          -legX,
          hipY - halfLeg * Math.cos(stride),
          halfLeg * Math.sin(stride),
          -stride,
          0,
          legThick,
          legLen,
          legDepth,
        );
        const ankleLY = hipY - legLen * Math.cos(stride) - 0.1 * hScale;
        const ankleLZ = legLen * Math.sin(stride);
        placePart(
          this.shoeLMesh,
          -legX,
          Math.max(npc.y, ankleLY),
          ankleLZ,
          -stride * 0.35,
          0,
          shoeScaleX,
          shoeScaleY,
          shoeScaleZ,
        );

        placePart(
          this.legRMesh,
          legX,
          hipY - halfLeg * Math.cos(-stride),
          halfLeg * Math.sin(-stride),
          stride,
          0,
          legThick,
          legLen,
          legDepth,
        );
        const ankleRY = hipY - legLen * Math.cos(-stride) - 0.1 * hScale;
        const ankleRZ = legLen * Math.sin(-stride);
        placePart(
          this.shoeRMesh,
          legX,
          Math.max(npc.y, ankleRY),
          ankleRZ,
          stride * 0.35,
          0,
          shoeScaleX,
          shoeScaleY,
          shoeScaleZ,
        );
      }

      // 4. TANGAN (-armX = Tangan Kanan/Mouse, +armX = Tangan Kiri/Keyboard)
      const armThick =
        app.build === "chubby"
          ? 1.12
          : app.build === "slim" || app.gender === "female"
            ? 0.85
            : 0.98;
      const armLen = 0.43 * hScale;
      const halfArm = armLen * 0.5;
      const armX = 0.175 * wScale + 0.056 * armThick;
      const shoulderY = hipY + 0.43 * hScale;

      if (isSitting) {
        if (npc.screenActivity === "browsing") {
          const mouseForward = Math.sin(npc.walkPhase * 0.45) * 0.035;
          const mouseSide = Math.cos(npc.walkPhase * 0.35) * 0.07;
          placePart(
            this.armLMesh,
            -armX,
            shoulderY - 0.12 * hScale,
            0.23 + mouseForward,
            -1.18,
            mouseSide,
            armThick,
            armLen,
            armThick,
          );
          placePart(
            this.armRMesh,
            armX,
            shoulderY - 0.2 * hScale,
            0.06,
            -0.35,
            0,
            armThick,
            armLen,
            armThick,
          );
        } else if (isThinking) {
          placePart(
            this.armLMesh,
            -armX,
            shoulderY - 0.17 * hScale,
            0.14,
            -0.7,
            0,
            armThick,
            armLen,
            armThick,
          );
          placePart(
            this.armRMesh,
            armX * 0.72,
            shoulderY + 0.06 * hScale,
            0.17,
            -2.35,
            -0.25,
            armThick,
            armLen,
            armThick,
          );
        } else if (npc.screenActivity === "game_fps") {
          const aimSweep = Math.sin(npc.walkPhase * 0.65) * 0.08;
          const wasdTap = Math.sin(npc.walkPhase * 1.3) * 0.11;
          placePart(
            this.armLMesh,
            -armX,
            shoulderY - 0.12 * hScale,
            0.23 + torsoForwardZ,
            -1.18,
            aimSweep,
            armThick,
            armLen,
            armThick,
          );
          placePart(
            this.armRMesh,
            armX,
            shoulderY - 0.12 * hScale,
            0.21 + torsoForwardZ,
            -1.15 + wasdTap,
            0,
            armThick,
            armLen,
            armThick,
          );
        } else {
          const typeAnim = Math.sin(npc.walkPhase) * 0.15;
          placePart(
            this.armLMesh,
            -armX,
            shoulderY - 0.12 * hScale,
            0.21 + torsoForwardZ,
            -1.15 + typeAnim,
            0,
            armThick,
            armLen,
            armThick,
          );
          placePart(
            this.armRMesh,
            armX,
            shoulderY - 0.12 * hScale,
            0.21 + torsoForwardZ,
            -1.15 - typeAnim,
            0,
            armThick,
            armLen,
            armThick,
          );
        }
      } else if (isPaying) {
        const payAngle = -0.85;
        placePart(
          this.armLMesh,
          -armX,
          shoulderY - halfArm * Math.cos(payAngle),
          halfArm * Math.sin(-payAngle),
          payAngle,
          0,
          armThick,
          armLen,
          armThick,
        );
        placePart(
          this.armRMesh,
          armX,
          shoulderY - halfArm,
          0,
          0,
          0,
          armThick,
          armLen,
          armThick,
        );
      } else {
        const armSwing = -stride * 0.85;
        placePart(
          this.armLMesh,
          -armX,
          shoulderY - halfArm * Math.cos(armSwing),
          halfArm * Math.sin(armSwing),
          -armSwing,
          0,
          armThick,
          armLen,
          armThick,
        );
        placePart(
          this.armRMesh,
          armX,
          shoulderY - halfArm * Math.cos(-armSwing),
          halfArm * Math.sin(-armSwing),
          armSwing,
          0,
          armThick,
          armLen,
          armThick,
        );
      }

      // 5. PEWARNAAN PER INSTANCE
      this.colorHelper.setHex(npc.skinColor);
      this.headMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(app.hairColor);
      this.hairCrownMesh.setColorAt(i, this.colorHelper);
      this.hairSideLocksMesh.setColorAt(i, this.colorHelper);
      this.hairBackLongMesh.setColorAt(i, this.colorHelper);
      this.ponytailMesh.setColorAt(i, this.colorHelper);
      this.capVisorMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(app.glassesColor);
      this.glassesMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(app.shirtColor);
      this.torsoMesh.setColorAt(i, this.colorHelper);
      this.chestMesh.setColorAt(i, this.colorHelper);
      this.armLMesh.setColorAt(i, this.colorHelper);
      this.armRMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(app.backpackColor);
      this.backpackMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(app.hasSkirt ? npc.skinColor : app.pantsColor);
      this.legLMesh.setColorAt(i, this.colorHelper);
      this.legRMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(app.pantsColor);
      this.skirtMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(app.shoeColor);
      this.shoeLMesh.setColorAt(i, this.colorHelper);
      this.shoeRMesh.setColorAt(i, this.colorHelper);
    }

    this.getAllMeshes().forEach((m) => {
      m.count = count;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
  }
}
