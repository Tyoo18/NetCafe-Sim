export type SlotCategory =
  | "desk"
  | "chair"
  | "pc"
  | "monitor"
  | "keyboard"
  | "mouse"
  | "headset"
  | "fan"
  | "tv_stand"
  | "tv"
  | "console"
  | "sofa"
  | "arcade";

export type ItemId =
  // PC Modular (Tier 1..3)
  | "desk_t1"
  | "desk_t2"
  | "desk_t3"
  | "chair_t1"
  | "chair_t2"
  | "chair_t3"
  | "pc_t1"
  | "pc_t2"
  | "pc_t3"
  | "monitor_t1"
  | "monitor_t2"
  | "monitor_t3"
  | "keyboard_t1"
  | "keyboard_t2"
  | "keyboard_t3"
  | "mouse_t1"
  | "mouse_t2"
  | "mouse_t3"
  | "headset"
  | "fan"
  // Console Modular
  | "tv_stand"
  | "tv_small"
  | "tv_large"
  | "ps2"
  | "ps3"
  | "ps4"
  | "ps5"
  | "sofa_single"
  | "sofa_double"
  // Arcade Standalone
  | "arcade_classic"
  | "arcade_fighter"
  | "arcade_rhythm";

export type ComponentType = ItemId;
export type StationKind = "pc" | "console" | "arcade";

export type ScreenActivityType =
  | "game_fps"
  | "game_race"
  | "thesis"
  | "coding"
  | "browsing"
  | "console_play"
  | "arcade_play";

export interface FootprintSize {
  w: number; // dalam satuan sub-grid 0.5m (lebar lokal X)
  d: number; // dalam satuan sub-grid 0.5m (kedalaman lokal Z)
}

export interface ActiveSessionInfo {
  npcId: string;
  seatIndex: number;
  isSeated: boolean;
  activity: ScreenActivityType;
  activityLabel: string;
  duration: number;
  remaining: number;
  bill: number;
}

export interface TransactionLog {
  time: string;
  label: string;
  amount: number;
}

export interface ItemCatalogEntry {
  id: ItemId;
  category: SlotCategory;
  stationKind: StationKind;
  label: string;
  price: number;
  tier: number;
  rateBonus: number;
  isSmall: boolean;
  optional?: boolean;
  capacity?: number;
  footprint?: FootprintSize;
}

export const PC_MANDATORY_SLOTS: SlotCategory[] = [
  "desk",
  "chair",
  "pc",
  "monitor",
  "keyboard",
  "mouse",
];

export const CONSOLE_MANDATORY_SLOTS: SlotCategory[] = [
  "tv_stand",
  "tv",
  "console",
  "sofa",
];

export const PICKUP_ORDER: SlotCategory[] = [
  "fan",
  "headset",
  "mouse",
  "keyboard",
  "monitor",
  "pc",
  "chair",
  "desk",
  "console",
  "tv",
  "sofa",
  "tv_stand",
  "arcade",
];

export const ITEM_CATALOG: Record<ItemId, ItemCatalogEntry> = {
  // --- MEJA PC (3 TIER) ---
  desk_t1: {
    id: "desk_t1",
    category: "desk",
    stationKind: "pc",
    label: "Meja Kayu Jadul (T1)",
    price: 60,
    tier: 1,
    rateBonus: 1,
    isSmall: false,
    footprint: { w: 3, d: 4 },
  },
  desk_t2: {
    id: "desk_t2",
    category: "desk",
    stationKind: "pc",
    label: "Meja Bilik Pro (T2)",
    price: 130,
    tier: 2,
    rateBonus: 3,
    isSmall: false,
    footprint: { w: 3, d: 4 },
  },
  desk_t3: {
    id: "desk_t3",
    category: "desk",
    stationKind: "pc",
    label: "Meja Gaming RGB (T3)",
    price: 250,
    tier: 3,
    rateBonus: 6,
    isSmall: false,
    footprint: { w: 4, d: 4 },
  },

  // --- KURSI PC (3 TIER) ---
  chair_t1: {
    id: "chair_t1",
    category: "chair",
    stationKind: "pc",
    label: "Kursi Plastik Biasa (T1)",
    price: 35,
    tier: 1,
    rateBonus: 1,
    isSmall: false,
  },
  chair_t2: {
    id: "chair_t2",
    category: "chair",
    stationKind: "pc",
    label: "Kursi Office Jaring (T2)",
    price: 95,
    tier: 2,
    rateBonus: 3,
    isSmall: false,
  },
  chair_t3: {
    id: "chair_t3",
    category: "chair",
    stationKind: "pc",
    label: "Kursi Gaming Racing (T3)",
    price: 190,
    tier: 3,
    rateBonus: 6,
    isSmall: false,
  },

  // --- PC UNIT (3 TIER) ---
  pc_t1: {
    id: "pc_t1",
    category: "pc",
    stationKind: "pc",
    label: "PC Kentang Office (T1)",
    price: 120,
    tier: 1,
    rateBonus: 2,
    isSmall: false,
  },
  pc_t2: {
    id: "pc_t2",
    category: "pc",
    stationKind: "pc",
    label: "PC Proper LED (T2)",
    price: 260,
    tier: 2,
    rateBonus: 6,
    isSmall: false,
  },
  pc_t3: {
    id: "pc_t3",
    category: "pc",
    stationKind: "pc",
    label: "PC Sultan RGB AIO (T3)",
    price: 520,
    tier: 3,
    rateBonus: 13,
    isSmall: false,
  },

  // --- MONITOR (3 TIER) ---
  monitor_t1: {
    id: "monitor_t1",
    category: "monitor",
    stationKind: "pc",
    label: "Monitor Kotak 4:3 (T1)",
    price: 70,
    tier: 1,
    rateBonus: 1,
    isSmall: false,
  },
  monitor_t2: {
    id: "monitor_t2",
    category: "monitor",
    stationKind: "pc",
    label: 'Monitor 24" 1080p (T2)',
    price: 150,
    tier: 2,
    rateBonus: 4,
    isSmall: false,
  },
  monitor_t3: {
    id: "monitor_t3",
    category: "monitor",
    stationKind: "pc",
    label: 'Monitor Ultrawide 34" (T3)',
    price: 320,
    tier: 3,
    rateBonus: 8,
    isSmall: false,
  },

  // --- KEYBOARD (3 TIER) ---
  keyboard_t1: {
    id: "keyboard_t1",
    category: "keyboard",
    stationKind: "pc",
    label: "Keyboard Membran (T1)",
    price: 15,
    tier: 1,
    rateBonus: 0,
    isSmall: true,
  },
  keyboard_t2: {
    id: "keyboard_t2",
    category: "keyboard",
    stationKind: "pc",
    label: "Keyboard Mechanical (T2)",
    price: 45,
    tier: 2,
    rateBonus: 2,
    isSmall: true,
  },
  keyboard_t3: {
    id: "keyboard_t3",
    category: "keyboard",
    stationKind: "pc",
    label: "Keyboard Custom RGB (T3)",
    price: 95,
    tier: 3,
    rateBonus: 4,
    isSmall: true,
  },

  // --- MOUSE (3 TIER) ---
  mouse_t1: {
    id: "mouse_t1",
    category: "mouse",
    stationKind: "pc",
    label: "Mouse Optik Biasa (T1)",
    price: 10,
    tier: 1,
    rateBonus: 0,
    isSmall: true,
  },
  mouse_t2: {
    id: "mouse_t2",
    category: "mouse",
    stationKind: "pc",
    label: "Mouse Gaming LED (T2)",
    price: 35,
    tier: 2,
    rateBonus: 2,
    isSmall: true,
  },
  mouse_t3: {
    id: "mouse_t3",
    category: "mouse",
    stationKind: "pc",
    label: "Mouse Wireless Pro (T3)",
    price: 75,
    tier: 3,
    rateBonus: 3,
    isSmall: true,
  },

  // --- AKSESORIS OPSIONAL PC ---
  headset: {
    id: "headset",
    category: "headset",
    stationKind: "pc",
    label: "Headset Gaming",
    price: 35,
    tier: 2,
    rateBonus: 4,
    isSmall: true,
    optional: true,
  },
  fan: {
    id: "fan",
    category: "fan",
    stationKind: "pc",
    label: "Kipas Meja",
    price: 25,
    tier: 1,
    rateBonus: 3,
    isSmall: true,
    optional: true,
  },

  // --- SETUP CONSOLE MODULAR ---
  tv_stand: {
    id: "tv_stand",
    category: "tv_stand",
    stationKind: "console",
    label: "Meja TV Console",
    price: 90,
    tier: 1,
    rateBonus: 2,
    isSmall: false,
    footprint: { w: 3, d: 4 },
  },
  tv_small: {
    id: "tv_small",
    category: "tv",
    stationKind: "console",
    label: 'TV LED 32" Standar',
    price: 140,
    tier: 1,
    rateBonus: 3,
    isSmall: false,
  },
  tv_large: {
    id: "tv_large",
    category: "tv",
    stationKind: "console",
    label: 'Smart TV 55" 4K',
    price: 310,
    tier: 2,
    rateBonus: 8,
    isSmall: false,
  },
  ps2: {
    id: "ps2",
    category: "console",
    stationKind: "console",
    label: "PlayStation 2",
    price: 110,
    tier: 1,
    rateBonus: 5,
    isSmall: true,
  },
  ps3: {
    id: "ps3",
    category: "console",
    stationKind: "console",
    label: "PlayStation 3",
    price: 185,
    tier: 2,
    rateBonus: 8,
    isSmall: true,
  },
  ps4: {
    id: "ps4",
    category: "console",
    stationKind: "console",
    label: "PlayStation 4",
    price: 290,
    tier: 3,
    rateBonus: 13,
    isSmall: true,
  },
  ps5: {
    id: "ps5",
    category: "console",
    stationKind: "console",
    label: "PlayStation 5",
    price: 490,
    tier: 4,
    rateBonus: 20,
    isSmall: true,
  },
  sofa_single: {
    id: "sofa_single",
    category: "sofa",
    stationKind: "console",
    label: "Sofa Single (1P)",
    price: 85,
    tier: 1,
    rateBonus: 2,
    isSmall: false,
    capacity: 1,
    footprint: { w: 3, d: 4 },
  },
  sofa_double: {
    id: "sofa_double",
    category: "sofa",
    stationKind: "console",
    label: "Sofa Panjang Co-op (2P)",
    price: 175,
    tier: 2,
    rateBonus: 4,
    isSmall: false,
    capacity: 2,
    footprint: { w: 4, d: 4 },
  },

  // --- MESIN ARCADE SATUAN ---
  arcade_classic: {
    id: "arcade_classic",
    category: "arcade",
    stationKind: "arcade",
    label: "Arcade Klasik Retro",
    price: 220,
    tier: 1,
    rateBonus: 7,
    isSmall: false,
    capacity: 1,
    footprint: { w: 2, d: 3 },
  },
  arcade_fighter: {
    id: "arcade_fighter",
    category: "arcade",
    stationKind: "arcade",
    label: "Arcade Fighting Pro",
    price: 350,
    tier: 2,
    rateBonus: 11,
    isSmall: false,
    capacity: 1,
    footprint: { w: 2, d: 3 },
  },
  arcade_rhythm: {
    id: "arcade_rhythm",
    category: "arcade",
    stationKind: "arcade",
    label: "Arcade Rhythm Neon",
    price: 480,
    tier: 3,
    rateBonus: 16,
    isSmall: false,
    capacity: 1,
    footprint: { w: 2, d: 3 },
  },
};

export const ALL_ITEM_IDS = Object.keys(ITEM_CATALOG) as ItemId[];

export const SMALL_ITEMS = new Set<ItemId>(
  ALL_ITEM_IDS.filter((id) => ITEM_CATALOG[id].isSmall),
);

export interface StationSlot {
  floor: number;
  gx: number; // anchor top-left sub-grid X (0..15)
  gz: number; // anchor top-left sub-grid Z (0..27)
  rot: number;
  kind: StationKind;
  footprint: FootprintSize;
  parts: Partial<Record<SlotCategory, ItemId>>;
}

export interface ParcelBox {
  id: string;
  item: ItemId;
  floor: number;
  x: number;
  z: number;
}

export interface GroundItem {
  id: string;
  item: ItemId;
  floor: number;
  x: number;
  z: number;
  rotY: number;
}

export class GameState {
  public readonly roomWidth = 8;
  public readonly roomDepth = 14;
  public readonly cellSize = 0.5; // Sub-grid halus 0.5m x 0.5m
  public readonly gridCols = this.roomWidth / this.cellSize; // 16 (gx: 0..15)
  public readonly gridRows = this.roomDepth / this.cellSize; // 28 (gz: 0..27)
  public readonly floorCount = 2;
  public readonly floorHeight = 3.5;

  public readonly maxInventory = 4;
  private readonly saveKey = "warnet_sim_v10_subgrid";
  private readonly legacySaveKey = "warnet_sim_v9_modular";

  public money = 2200;
  public isShopOpen = false;
  public customersServed = 0;
  public placementRotation = 0;
  public isResetting = false;

  public stations: Map<string, StationSlot> = new Map();
  public occupiedStations: Map<string, ActiveSessionInfo[]> = new Map();
  public transactions: TransactionLog[] = [];

  public boxes: ParcelBox[] = [];
  public groundItems: GroundItem[] = [];

  public carriedLargeItem: ItemId | null = null;
  public inventory: ItemId[] = [];
  public activeSlot: number | null = 0;

  private listeners: Array<() => void> = [];

  constructor() {
    this.loadFromStorage();
  }

  public subscribe(fn: () => void) {
    this.listeners.push(fn);
  }

  public notify() {
    this.listeners.forEach((fn) => fn());
  }

  public getKey(floor: number, gx: number, gz: number): string {
    return `${floor}:${gx},${gz}`;
  }

  public getItemFootprint(item: ItemId): FootprintSize {
    const entry = ITEM_CATALOG[item];
    if (entry?.footprint) return { ...entry.footprint };
    if (entry?.stationKind === "arcade") return { w: 2, d: 3 };
    return { w: 3, d: 4 };
  }

  public getRotatedSpan(footprint: FootprintSize, rot: number): FootprintSize {
    return rot % 2 === 1
      ? { w: footprint.d, d: footprint.w }
      : { w: footprint.w, d: footprint.d };
  }

  public getStationSpan(station: StationSlot): FootprintSize {
    const fp = station.footprint ?? { w: 3, d: 4 };
    return this.getRotatedSpan(fp, station.rot ?? 0);
  }

  public isValidCell(floor: number, gx: number, gz: number): boolean {
    return (
      floor >= 0 &&
      floor < this.floorCount &&
      gx >= 0 &&
      gx < this.gridCols &&
      gz >= 0 &&
      gz < this.gridRows
    );
  }

  public isReservedCell(floor: number, gx: number, gz: number): boolean {
    // 1. Area Tangga & Bordes (x: -4.0 .. -2.5 -> gx: 0..2, z: -7.0 .. -0.5 -> gz: 0..12)
    if (gx >= 0 && gx <= 2 && gz >= 0 && gz <= 12) return true;

    if (floor === 0) {
      // 2. Booth Meja OP Bentuk L + Antrian Kasir (x: -4.0 .. -0.5 -> gx: 0..6, z: 4.0 .. 7.0 -> gz: 22..27)
      if (gx >= 0 && gx <= 6 && gz >= 22 && gz <= 27) return true;
      // 3. Area Pintu Masuk Depan (x: 0.0 .. +2.0 -> gx: 8..11, z: 4.5 .. 7.0 -> gz: 23..27)
      if (gx >= 8 && gx <= 11 && gz >= 23 && gz <= 27) return true;
    }
    return false;
  }

  public getMaxStations(): number {
    // Estimasi kapasitas standar berdasarkan jumlah sub-grid kosong dibagi rata-rata footprint (12 sel)
    let freeCells = 0;
    for (let f = 0; f < this.floorCount; f++) {
      for (let gz = 0; gz < this.gridRows; gz++) {
        for (let gx = 0; gx < this.gridCols; gx++) {
          if (!this.isReservedCell(f, gx, gz)) freeCells++;
        }
      }
    }
    return Math.floor(freeCells / 12);
  }

  public worldToGrid(x: number, z: number): { gx: number; gz: number } {
    return {
      gx: Math.floor((x + this.roomWidth / 2) / this.cellSize),
      gz: Math.floor((z + this.roomDepth / 2) / this.cellSize),
    };
  }

  public gridToWorld(gx: number, gz: number): { x: number; z: number } {
    return {
      x: -this.roomWidth / 2 + gx * this.cellSize + this.cellSize / 2,
      z: -this.roomDepth / 2 + gz * this.cellSize + this.cellSize / 2,
    };
  }

  public getFootprintWorldCenter(
    gx: number,
    gz: number,
    footprint: FootprintSize,
    rot: number,
  ): { x: number; z: number } {
    const span = this.getRotatedSpan(footprint, rot);
    return {
      x: -this.roomWidth / 2 + (gx + span.w / 2) * this.cellSize,
      z: -this.roomDepth / 2 + (gz + span.d / 2) * this.cellSize,
    };
  }

  public getStationWorldCenter(station: StationSlot): { x: number; z: number } {
    return this.getFootprintWorldCenter(
      station.gx,
      station.gz,
      station.footprint ?? { w: 3, d: 4 },
      station.rot ?? 0,
    );
  }

  public localToStationWorld(
gx: number, gz: number, rot: number, p0: number, p1: number, station: StationSlot, lx: number, lz: number,
  ): { x: number; z: number } {
    const center = this.getStationWorldCenter(station);
    const theta = (station.rot ?? 0) * (Math.PI / 2);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    return {
      x: center.x + lx * cos + lz * sin,
      z: center.z - lx * sin + lz * cos,
    };
  }

  public getStationAtCell(
    floor: number,
    gx: number,
    gz: number,
  ): { key: string; station: StationSlot } | null {
    for (const [key, st] of this.stations.entries()) {
      if ((st.floor ?? 0) !== floor) continue;
      const span = this.getStationSpan(st);
      if (
        gx >= st.gx &&
        gx < st.gx + span.w &&
        gz >= st.gz &&
        gz < st.gz + span.d
      ) {
        return { key, station: st };
      }
    }
    return null;
  }

  public isAreaFree(
    floor: number,
    gx: number,
    gz: number,
    spanW: number,
    spanD: number,
    ignoreKey?: string,
  ): { ok: boolean; reason?: string } {
    if (
      gx < 0 ||
      gz < 0 ||
      gx + spanW > this.gridCols ||
      gz + spanD > this.gridRows
    ) {
      return { ok: false, reason: "Melewati batas dinding ruangan" };
    }

    for (let dz = 0; dz < spanD; dz++) {
      for (let dx = 0; dx < spanW; dx++) {
        const cx = gx + dx;
        const cz = gz + dz;
        if (this.isReservedCell(floor, cx, cz)) {
          return {
            ok: false,
            reason: "Terhalang area Tangga, Meja OP, atau Pintu",
          };
        }
        const hit = this.getStationAtCell(floor, cx, cz);
        if (hit && hit.key !== ignoreKey) {
          return {
            ok: false,
            reason: "Menabrak unit lain (beri jarak sub-grid)",
          };
        }
      }
    }
    return { ok: true };
  }

  public getPlacementPreview(
    floor: number,
    worldX: number,
    worldZ: number,
  ): {
    anchorGx: number;
    anchorGz: number;
    centerX: number;
    centerZ: number;
    footprint: FootprintSize;
    rot: number;
    targetStationKey: string | null;
  } | null {
    const cursorCell = this.worldToGrid(worldX, worldZ);
    if (!this.isValidCell(floor, cursorCell.gx, cursorCell.gz)) return null;

    const held = this.getActiveHandItem();
    const existingHit = this.getStationAtCell(
      floor,
      cursorCell.gx,
      cursorCell.gz,
    );

    // Jika mengarah ke station yang sudah ada (untuk pasang komponen / upgrade / inspect)
    if (existingHit) {
      const st = existingHit.station;
      let targetFp = st.footprint ?? { w: 3, d: 4 };
      if (held) {
        const info = ITEM_CATALOG[held];
        if (
          (st.kind === "pc" && info.category === "desk" && info.footprint) ||
          (st.kind === "console" && info.category === "sofa" && info.footprint)
        ) {
          targetFp = { ...info.footprint };
        }
      }
      const center = this.getFootprintWorldCenter(
        st.gx,
        st.gz,
        targetFp,
        st.rot ?? 0,
      );
      return {
        anchorGx: st.gx,
        anchorGz: st.gz,
        centerX: center.x,
        centerZ: center.z,
        footprint: targetFp,
        rot: st.rot ?? 0,
        targetStationKey: existingHit.key,
      };
    }

    // Jika mengarah ke lantai kosong: snap pusat footprint ke posisi kursor
    const baseFp = held ? this.getItemFootprint(held) : { w: 2, d: 2 };
    const rot = this.placementRotation;
    const span = this.getRotatedSpan(baseFp, rot);

    const rawGx = Math.round(
      (worldX + this.roomWidth / 2) / this.cellSize - span.w / 2,
    );
    const rawGz = Math.round(
      (worldZ + this.roomDepth / 2) / this.cellSize - span.d / 2,
    );
    const anchorGx = Math.max(0, Math.min(this.gridCols - span.w, rawGx));
    const anchorGz = Math.max(0, Math.min(this.gridRows - span.d, rawGz));
    const center = this.getFootprintWorldCenter(
      anchorGx,
      anchorGz,
      baseFp,
      rot,
    );

    return {
      anchorGx,
      anchorGz,
      centerX: center.x,
      centerZ: center.z,
      footprint: baseFp,
      rot,
      targetStationKey: null,
    };
  }

  public rotatePlacement(): number {
    this.placementRotation = (this.placementRotation + 1) % 4;
    this.notify();
    return this.placementRotation * 90;
  }

  public rotateExistingStation(
    floor: number,
    gx: number,
    gz: number,
  ): { ok: boolean; msg: string } {
    const hit = this.getStationAtCell(floor, gx, gz);
    if (!hit) return { ok: false, msg: "Tidak ada setup di sini" };

    const { key, station: st } = hit;
    if ((this.occupiedStations.get(key)?.length ?? 0) > 0) {
      return {
        ok: false,
        msg: "Tidak bisa memutar setup saat sedang dipakai pelanggan!",
      };
    }

    const oldCenter = this.getStationWorldCenter(st);
    const nextRot = ((st.rot ?? 0) + 1) % 4;
    const fp = st.footprint ?? { w: 3, d: 4 };
    const nextSpan = this.getRotatedSpan(fp, nextRot);

    const nextGx = Math.max(
      0,
      Math.min(
        this.gridCols - nextSpan.w,
        Math.round(
          (oldCenter.x + this.roomWidth / 2) / this.cellSize - nextSpan.w / 2,
        ),
      ),
    );
    const nextGz = Math.max(
      0,
      Math.min(
        this.gridRows - nextSpan.d,
        Math.round(
          (oldCenter.z + this.roomDepth / 2) / this.cellSize - nextSpan.d / 2,
        ),
      ),
    );

    const areaCheck = this.isAreaFree(
      floor,
      nextGx,
      nextGz,
      nextSpan.w,
      nextSpan.d,
      key,
    );
    if (!areaCheck.ok) {
      return {
        ok: false,
        msg: `Tidak cukup ruang untuk memutar (${areaCheck.reason})`,
      };
    }

    this.stations.delete(key);
    st.gx = nextGx;
    st.gz = nextGz;
    st.rot = nextRot;
    const newKey = this.getKey(floor, nextGx, nextGz);
    this.stations.set(newKey, st);

    this.saveToStorage();
    this.notify();
    return { ok: true, msg: `Memutar setup ke ${st.rot * 90}°` };
  }

  public toggleShopOpen(): boolean {
    this.isShopOpen = !this.isShopOpen;
    this.saveToStorage();
    this.notify();
    return this.isShopOpen;
  }

  public getActiveHandItem(): ItemId | null {
    if (this.carriedLargeItem) return this.carriedLargeItem;
    if (this.activeSlot === null) return null;
    return this.inventory[this.activeSlot] ?? null;
  }

  public setActiveSlot(slot: number) {
    if (slot < 0 || slot >= this.maxInventory) return;
    this.activeSlot = this.activeSlot === slot ? null : slot;
    this.notify();
  }

  public getStationCapacity(station: StationSlot): number {
    if (station.kind === "console") {
      const sofaId = station.parts.sofa;
      if (!sofaId) return 1;
      return ITEM_CATALOG[sofaId]?.capacity ?? 1;
    }
    return 1;
  }

  public isOperational(station: StationSlot): boolean {
    if (station.kind === "arcade") {
      return Boolean(station.parts.arcade);
    }
    if (station.kind === "console") {
      return CONSOLE_MANDATORY_SLOTS.every((cat) =>
        Boolean(station.parts[cat]),
      );
    }
    return PC_MANDATORY_SLOTS.every((cat) => Boolean(station.parts[cat]));
  }

  public getMissingItems(station: StationSlot): string[] {
    const labels: Record<SlotCategory, string> = {
      desk: "Meja PC",
      chair: "Kursi",
      pc: "PC Unit",
      monitor: "Monitor",
      keyboard: "Keyboard",
      mouse: "Mouse",
      headset: "Headset",
      fan: "Kipas",
      tv_stand: "Meja TV",
      tv: "TV",
      console: "Konsol PS",
      sofa: "Sofa",
      arcade: "Mesin Arcade",
    };

    if (station.kind === "arcade") {
      return station.parts.arcade ? [] : [labels.arcade];
    }
    const list =
      station.kind === "console" ? CONSOLE_MANDATORY_SLOTS : PC_MANDATORY_SLOTS;
    return list.filter((cat) => !station.parts[cat]).map((cat) => labels[cat]);
  }

  public getStationTier(station: StationSlot): number {
    if (station.kind === "arcade") {
      return station.parts.arcade ? ITEM_CATALOG[station.parts.arcade].tier : 1;
    }
    if (station.kind === "console") {
      return station.parts.console
        ? ITEM_CATALOG[station.parts.console].tier
        : 1;
    }
    const tiers = PC_MANDATORY_SLOTS.map((cat) => {
      const id = station.parts[cat];
      return id ? ITEM_CATALOG[id].tier : 1;
    });
    const avg = tiers.reduce((a, b) => a + b, 0) / tiers.length;
    const minTier = Math.min(...tiers);
    return Math.min(3, Math.min(minTier + 1, Math.round(avg)));
  }

  public getStationSummaryLabel(station: StationSlot): string {
    if (station.kind === "arcade") {
      return station.parts.arcade
        ? ITEM_CATALOG[station.parts.arcade].label
        : "Arcade";
    }
    if (station.kind === "console") {
      const ps = station.parts.console
        ? ITEM_CATALOG[station.parts.console].label
        : "No PS";
      const cap = this.getStationCapacity(station);
      return `${ps} (${cap}P)`;
    }
    const tier = this.getStationTier(station);
    const names = ["", "Kentang", "Proper", "Sultan"];
    return `PC Tier ${tier} (${names[tier]})`;
  }

  public getStationBonus(stationKey: string): number {
    const st = this.stations.get(stationKey);
    if (!st || !this.isOperational(st)) return 0;

    if (st.kind === "arcade") {
      const arc = st.parts.arcade ? ITEM_CATALOG[st.parts.arcade] : null;
      return arc ? arc.rateBonus : 5;
    }

    if (st.kind === "console") {
      let total = 0;
      for (const cat of CONSOLE_MANDATORY_SLOTS) {
        const id = st.parts[cat];
        if (id) total += ITEM_CATALOG[id].rateBonus;
      }
      const psId = st.parts.console;
      const tvId = st.parts.tv;
      if ((psId === "ps4" || psId === "ps5") && tvId === "tv_small") {
        total = Math.round(total * 0.75);
      } else if ((psId === "ps4" || psId === "ps5") && tvId === "tv_large") {
        total += 6;
      }
      return total;
    }

    let total = 0;
    const tiers: number[] = [];
    for (const cat of PC_MANDATORY_SLOTS) {
      const id = st.parts[cat];
      if (id) {
        total += ITEM_CATALOG[id].rateBonus;
        tiers.push(ITEM_CATALOG[id].tier);
      }
    }
    if (st.parts.headset) total += ITEM_CATALOG[st.parts.headset].rateBonus;
    if (st.parts.fan) total += ITEM_CATALOG[st.parts.fan].rateBonus;

    if (tiers.length > 0) {
      const gap = Math.max(...tiers) - Math.min(...tiers);
      if (gap >= 2) {
        total = Math.round(total * 0.75);
      }
    }
    return total;
  }

  public findAvailableStation(
    preferredKind?: StationKind,
  ): { station: StationSlot; seatIndex: number } | null {
    const candidates: Array<{ station: StationSlot; seatIndex: number }> = [];

    this.stations.forEach((st, key) => {
      if (!this.isOperational(st)) return;
      if (preferredKind && st.kind !== preferredKind) return;

      const cap = this.getStationCapacity(st);
      const sessions = this.occupiedStations.get(key) ?? [];
      if (sessions.length >= cap) return;

      const usedSeats = new Set(sessions.map((s) => s.seatIndex));
      for (let sIdx = 0; sIdx < cap; sIdx++) {
        if (!usedSeats.has(sIdx)) {
          candidates.push({ station: st, seatIndex: sIdx });
          break;
        }
      }
    });

    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private addTransaction(label: string, amount: number) {
    const time = new Date().toTimeString().slice(0, 5);
    this.transactions.unshift({ time, label, amount });
    if (this.transactions.length > 30) {
      this.transactions.length = 30;
    }
  }

  public receiveCustomerPayment(amount: number, activityLabel: string) {
    this.money += amount;
    this.customersServed += 1;
    this.addTransaction(`Sesi Pelanggan (${activityLabel})`, amount);
    this.saveToStorage();
    this.notify();
  }

  public buyBox(item: ItemId): { ok: boolean; reason?: string } {
    const info = ITEM_CATALOG[item];
    if (!info) return { ok: false, reason: "Item tidak valid" };
    if (this.money < info.price)
      return { ok: false, reason: "Saldo tidak cukup" };

    const spot = this.findDropSpot();
    if (!spot)
      return { ok: false, reason: "Area drop paket di teras depan penuh!" };

    this.money -= info.price;
    this.addTransaction(`Beli ${info.label}`, -info.price);
    this.boxes.push({
      id: crypto.randomUUID(),
      item,
      floor: 0,
      x: spot.x,
      z: spot.z,
    });

    this.saveToStorage();
    this.notify();
    return { ok: true };
  }

  private findDropSpot(): { x: number; z: number } | null {
    const candidates: Array<{ x: number; z: number }> = [];
    for (const z of [7.6, 8.25, 8.85]) {
      for (const x of [2.3, 3.0, 3.7, -0.6, -1.3, -2.0, -2.7, -3.4]) {
        candidates.push({ x, z });
      }
    }

    for (const c of candidates) {
      const hasBox = this.boxes.some(
        (b) => b.floor === 0 && Math.hypot(b.x - c.x, b.z - c.z) < 0.55,
      );
      const hasItem = this.groundItems.some(
        (g) => g.floor === 0 && Math.hypot(g.x - c.x, g.z - c.z) < 0.55,
      );
      if (!hasBox && !hasItem) return c;
    }
    return null;
  }

  public openBox(boxId: string): { ok: boolean; msg: string } {
    const idx = this.boxes.findIndex((b) => b.id === boxId);
    if (idx === -1) return { ok: false, msg: "Paket tidak ditemukan" };

    const box = this.boxes[idx];
    this.boxes.splice(idx, 1);

    this.groundItems.push({
      id: crypto.randomUUID(),
      item: box.item,
      floor: box.floor,
      x: box.x,
      z: box.z,
      rotY: (Math.random() - 0.5) * 0.5,
    });

    this.saveToStorage();
    this.notify();
    return {
      ok: true,
      msg: `Membuka dus ${ITEM_CATALOG[box.item].label} — Tekan [E] pada barang untuk mengambil`,
    };
  }

  public pickupGroundItem(groundId: string): { ok: boolean; msg: string } {
    const idx = this.groundItems.findIndex((g) => g.id === groundId);
    if (idx === -1) return { ok: false, msg: "Barang tidak ditemukan" };

    const gItem = this.groundItems[idx];
    const isSmall = SMALL_ITEMS.has(gItem.item);

    if (isSmall) {
      if (this.inventory.length >= this.maxInventory) {
        return {
          ok: false,
          msg: "Tas penuh (4/4)! Tekan [G] untuk menjatuhkan item dulu",
        };
      }
      this.groundItems.splice(idx, 1);
      this.inventory.push(gItem.item);
      if (!this.carriedLargeItem) {
        this.activeSlot = this.inventory.length - 1;
      }
    } else {
      if (this.carriedLargeItem) {
        return {
          ok: false,
          msg: `Tangan penuh (${ITEM_CATALOG[this.carriedLargeItem].label})! Tekan [G] untuk drop`,
        };
      }
      this.groundItems.splice(idx, 1);
      this.carriedLargeItem = gItem.item;
    }

    this.saveToStorage();
    this.notify();
    return { ok: true, msg: `Mengambil ${ITEM_CATALOG[gItem.item].label}` };
  }

  public dropHeldItem(
    floor: number,
    dropX: number,
    dropZ: number,
  ): { ok: boolean; msg: string } {
    const item = this.getActiveHandItem();
    if (!item) return { ok: false, msg: "Tangan kosong" };

    if (this.carriedLargeItem === item) {
      this.carriedLargeItem = null;
    } else if (this.activeSlot !== null) {
      this.inventory.splice(this.activeSlot, 1);
      if (this.inventory.length === 0) {
        this.activeSlot = 0;
      } else if (this.activeSlot >= this.inventory.length) {
        this.activeSlot = this.inventory.length - 1;
      }
    }

    const clampX = Math.max(-3.5, Math.min(3.5, dropX));
    const maxZ = floor === 1 ? 6.5 : 11.4;
    const clampZ = Math.max(-6.5, Math.min(maxZ, dropZ));

    this.groundItems.push({
      id: crypto.randomUUID(),
      item,
      floor,
      x: clampX,
      z: clampZ,
      rotY: (Math.random() - 0.5) * 0.6,
    });

    this.saveToStorage();
    this.notify();
    return { ok: true, msg: `Menaruh ${ITEM_CATALOG[item].label} ke lantai` };
  }

  public canPlaceActiveItem(
    floor: number,
    anchorGx: number,
    anchorGz: number,
    targetStationKey?: string | null,
  ): { ok: boolean; reason?: string; isSwap?: boolean } {
    const item = this.getActiveHandItem();
    if (!item) return { ok: false, reason: "Tangan kosong" };

    const info = ITEM_CATALOG[item];
    const station = targetStationKey
      ? this.stations.get(targetStationKey)
      : this.stations.get(this.getKey(floor, anchorGx, anchorGz));

    if (station && targetStationKey) {
      if ((this.occupiedStations.get(targetStationKey)?.length ?? 0) > 0) {
        return { ok: false, reason: "Sedang dibooking/dipakai pelanggan!" };
      }

      if (info.stationKind !== station.kind) {
        return {
          ok: false,
          reason: `Komponen ini khusus setup ${info.stationKind.toUpperCase()}`,
        };
      }

      if (station.kind === "arcade") {
        return { ok: false, reason: "Slot sudah terisi mesin arcade" };
      }

      const existing = station.parts[info.category];
      if (existing === item) {
        return { ok: false, reason: `${info.label} sudah terpasang` };
      }

      // Cek apakah upgrade meja T3 atau sofa_double butuh ruang sub-grid tambahan
      if (info.footprint) {
        const nextSpan = this.getRotatedSpan(info.footprint, station.rot ?? 0);
        const areaCheck = this.isAreaFree(
          floor,
          station.gx,
          station.gz,
          nextSpan.w,
          nextSpan.d,
          targetStationKey,
        );
        if (!areaCheck.ok) {
          return {
            ok: false,
            reason: `Ruang tidak cukup untuk ${info.label} (${areaCheck.reason})`,
          };
        }
      }

      return { ok: true, isSwap: Boolean(existing) };
    }

    // Penempatan baru di lantai kosong (hanya item induk: desk, tv_stand, atau arcade)
    if (
      info.category !== "desk" &&
      info.category !== "tv_stand" &&
      info.category !== "arcade"
    ) {
      return {
        ok: false,
        reason:
          info.stationKind === "console"
            ? "Pasang Meja TV Console dulu!"
            : "Pasang Meja PC dulu!",
      };
    }

    const fp = this.getItemFootprint(item);
    const span = this.getRotatedSpan(fp, this.placementRotation);
    const areaCheck = this.isAreaFree(
      floor,
      anchorGx,
      anchorGz,
      span.w,
      span.d,
    );
    if (!areaCheck.ok) {
      return { ok: false, reason: areaCheck.reason };
    }

    return { ok: true };
  }

  public placeActiveItem(
    floor: number,
    anchorGx: number,
    anchorGz: number,
    targetStationKey?: string | null,
    fallbackDropX?: number,
    fallbackDropZ?: number,
  ): { ok: boolean; swappedItem?: ItemId } {
    const item = this.getActiveHandItem();
    if (!item) return { ok: false };

    const check = this.canPlaceActiveItem(
      floor,
      anchorGx,
      anchorGz,
      targetStationKey,
    );
    if (!check.ok) return { ok: false };

    const info = ITEM_CATALOG[item];
    const key = targetStationKey ?? this.getKey(floor, anchorGx, anchorGz);
    let station = this.stations.get(key);

    if (!station) {
      station = {
        floor,
        gx: anchorGx,
        gz: anchorGz,
        rot: this.placementRotation,
        kind: info.stationKind,
        footprint: this.getItemFootprint(item),
        parts: {},
      };
      this.stations.set(key, station);
    }

    const previousItem = station.parts[info.category];
    station.parts[info.category] = item;

    if (info.footprint) {
      station.footprint = { ...info.footprint };
    }

    // Lepas item yang barusan dipasang dari tangan/tas
    if (this.carriedLargeItem === item) {
      this.carriedLargeItem = null;
    } else if (this.activeSlot !== null) {
      this.inventory.splice(this.activeSlot, 1);
      if (this.inventory.length === 0) {
        this.activeSlot = 0;
      } else if (this.activeSlot >= this.inventory.length) {
        this.activeSlot = this.inventory.length - 1;
      }
    }

    // Kembalikan item lama ke tangan/tas atau lantai jika swap/upgrade
    if (previousItem) {
      const prevSmall = SMALL_ITEMS.has(previousItem);
      if (prevSmall && this.inventory.length < this.maxInventory) {
        this.inventory.push(previousItem);
        if (!this.carriedLargeItem) {
          this.activeSlot = this.inventory.length - 1;
        }
      } else if (!prevSmall && !this.carriedLargeItem) {
        this.carriedLargeItem = previousItem;
      } else {
        const center = this.getStationWorldCenter(station);
        this.groundItems.push({
          id: crypto.randomUUID(),
          item: previousItem,
          floor,
          x: fallbackDropX ?? center.x,
          z: fallbackDropZ ?? center.z,
          rotY: (Math.random() - 0.5) * 0.5,
        });
      }
    }

    this.saveToStorage();
    this.notify();
    return { ok: true, swappedItem: previousItem };
  }

  public pickupFromStation(
    floor: number,
    gx: number,
    gz: number,
    fallbackDropX: number,
    fallbackDropZ: number,
  ): { ok: boolean; msg: string } {
    const hit = this.getStationAtCell(floor, gx, gz);
    if (!hit) return { ok: false, msg: "Tidak ada barang di sini" };

    const { key, station } = hit;
    if ((this.occupiedStations.get(key)?.length ?? 0) > 0) {
      return {
        ok: false,
        msg: "Tidak bisa bongkar perangkat saat sedang dipakai pelanggan!",
      };
    }

    const targetCat = PICKUP_ORDER.find((cat) => Boolean(station.parts[cat]));
    if (!targetCat) return { ok: false, msg: "Slot kosong" };

    const targetItem = station.parts[targetCat]!;
    delete station.parts[targetCat];

    // Jika sofa_double dilepas, kembalikan footprint console ke standar 3x4
    if (station.kind === "console" && targetCat === "sofa") {
      station.footprint = { w: 3, d: 4 };
    }

    if (Object.keys(station.parts).length === 0) {
      this.stations.delete(key);
    }

    const isSmall = SMALL_ITEMS.has(targetItem);
    let droppedToFloor = false;

    if (isSmall) {
      if (this.inventory.length < this.maxInventory) {
        this.inventory.push(targetItem);
        if (!this.carriedLargeItem) {
          this.activeSlot = this.inventory.length - 1;
        }
      } else {
        droppedToFloor = true;
      }
    } else {
      if (!this.carriedLargeItem) {
        this.carriedLargeItem = targetItem;
      } else {
        droppedToFloor = true;
      }
    }

    if (droppedToFloor) {
      const clampX = Math.max(-3.5, Math.min(3.5, fallbackDropX));
      const maxZ = floor === 1 ? 6.5 : 11.4;
      const clampZ = Math.max(-6.5, Math.min(maxZ, fallbackDropZ));
      this.groundItems.push({
        id: crypto.randomUUID(),
        item: targetItem,
        floor,
        x: clampX,
        z: clampZ,
        rotY: (Math.random() - 0.5) * 0.5,
      });
    }

    this.saveToStorage();
    this.notify();
    return {
      ok: true,
      msg: droppedToFloor
        ? `Melepas ${ITEM_CATALOG[targetItem].label} ke lantai (tas/tangan penuh)`
        : `Melepas & mengambil ${ITEM_CATALOG[targetItem].label}`,
    };
  }

  public getOperationalCount(): number {
    let count = 0;
    this.stations.forEach((st) => {
      if (this.isOperational(st)) count++;
    });
    return count;
  }

  public saveToStorage() {
    if (this.isResetting) return;
    const payload = {
      money: this.money,
      isShopOpen: this.isShopOpen,
      customersServed: this.customersServed,
      transactions: this.transactions,
      stations: Array.from(this.stations.values()),
      boxes: this.boxes,
      groundItems: this.groundItems,
      carriedLargeItem: this.carriedLargeItem,
      inventory: this.inventory,
      activeSlot: this.activeSlot,
    };
    localStorage.setItem(this.saveKey, JSON.stringify(payload));
  }

  public resetAllData() {
    this.isResetting = true;
    localStorage.removeItem(this.saveKey);
    localStorage.removeItem(this.legacySaveKey);
  }

  public loadFromStorage() {
    const raw =
      localStorage.getItem(this.saveKey) ??
      localStorage.getItem(this.legacySaveKey);
    if (!raw) return;
    const isLegacy = !localStorage.getItem(this.saveKey);

    try {
      const parsed = JSON.parse(raw);
      this.money = parsed.money ?? 2200;
      this.isShopOpen = parsed.isShopOpen ?? false;
      this.customersServed = parsed.customersServed ?? 0;
      this.transactions = parsed.transactions ?? [];
      this.boxes = (parsed.boxes ?? []).filter((b: ParcelBox) =>
        Boolean(ITEM_CATALOG[b.item]),
      );
      this.groundItems = (parsed.groundItems ?? []).filter((g: GroundItem) =>
        Boolean(ITEM_CATALOG[g.item]),
      );
      this.carriedLargeItem =
        parsed.carriedLargeItem &&
        ITEM_CATALOG[parsed.carriedLargeItem as ItemId]
          ? parsed.carriedLargeItem
          : null;
      this.inventory = (parsed.inventory ?? []).filter((id: ItemId) =>
        Boolean(ITEM_CATALOG[id]),
      );
      this.activeSlot = parsed.activeSlot ?? 0;
      this.stations.clear();

      for (const st of parsed.stations ?? []) {
        const floor = st.floor ?? 0;
        const gx = isLegacy ? st.gx * 4 : st.gx;
        const gz = isLegacy ? st.gz * 4 : st.gz;
        const rot = st.rot ?? 0;
        const kind: StationKind = st.kind ?? "pc";
        const fp: FootprintSize = st.footprint
          ? st.footprint
          : kind === "arcade"
            ? { w: 2, d: 3 }
            : st.parts?.desk === "desk_t3" || st.parts?.sofa === "sofa_double"
              ? { w: 4, d: 4 }
              : { w: 3, d: 4 };
        const span = this.getRotatedSpan(fp, rot);

        if (
          this.isValidCell(floor, gx, gz) &&
          this.isAreaFree(floor, gx, gz, span.w, span.d).ok
        ) {
          this.stations.set(this.getKey(floor, gx, gz), {
            floor,
            gx,
            gz,
            rot,
            kind,
            footprint: fp,
            parts: st.parts ?? {},
          });
        }
      }
    } catch {
      console.warn("Save data korup, reset ke default");
    }
  }

  // Untuk DebugPanel: spawn rapat mengikuti sub-grid 0.5m
  public forceSpawnSetups(count: number, incompleteMouse = false) {
    this.stations.clear();
    this.occupiedStations.clear();
    let placed = 0;

    for (let f = 0; f < this.floorCount; f++) {
      for (let gz = 0; gz < this.gridRows; gz++) {
        for (let gx = 0; gx < this.gridCols; gx++) {
          if (placed >= count) break;

          if (f === 0 && placed < 4) {
            const fp = { w: 2, d: 3 };
            if (this.isAreaFree(f, gx, gz, fp.w, fp.d).ok) {
              this.stations.set(this.getKey(f, gx, gz), {
                floor: f,
                gx,
                gz,
                rot: 0,
                kind: "arcade",
                footprint: fp,
                parts: {
                  arcade: placed % 2 === 0 ? "arcade_fighter" : "arcade_rhythm",
                },
              });
              placed++;
            }
          } else if (f === 0 && placed === 4) {
            const fp = { w: 4, d: 4 };
            if (this.isAreaFree(f, gx, gz, fp.w, fp.d).ok) {
              this.stations.set(this.getKey(f, gx, gz), {
                floor: f,
                gx,
                gz,
                rot: 0,
                kind: "console",
                footprint: fp,
                parts: {
                  tv_stand: "tv_stand",
                  tv: "tv_large",
                  console: "ps5",
                  sofa: "sofa_double",
                },
              });
              placed++;
            }
          } else {
            const tier = ((placed % 3) + 1) as 1 | 2 | 3;
            const fp = tier === 3 ? { w: 4, d: 4 } : { w: 3, d: 4 };
            if (this.isAreaFree(f, gx, gz, fp.w, fp.d).ok) {
              this.stations.set(this.getKey(f, gx, gz), {
                floor: f,
                gx,
                gz,
                rot: 0,
                kind: "pc",
                footprint: fp,
                parts: {
                  desk: `desk_t${tier}`,
                  chair: `chair_t${tier}`,
                  pc: `pc_t${tier}`,
                  monitor: `monitor_t${tier}`,
                  keyboard: `keyboard_t${tier}`,
                  mouse: incompleteMouse ? undefined : `mouse_t${tier}`,
                  headset: tier >= 2 ? "headset" : undefined,
                  fan: tier === 1 ? "fan" : undefined,
                },
              });
              placed++;
            }
          }
        }
      }
    }
    this.saveToStorage();
    this.notify();
  }

  public clearAll() {
    this.stations.clear();
    this.occupiedStations.clear();
    this.boxes = [];
    this.groundItems = [];
    this.carriedLargeItem = null;
    this.inventory = [];
    this.activeSlot = 0;
    this.saveToStorage();
    this.notify();
  }
}
