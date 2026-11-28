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

// Alias kompatibilitas untuk modul lama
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

export interface ActiveSessionInfo {
  npcId: string;
  seatIndex: number; // 0 untuk single/PC/arcade, 0 atau 1 untuk sofa_double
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
  },
};

export const ALL_ITEM_IDS = Object.keys(ITEM_CATALOG) as ItemId[];

export const SMALL_ITEMS = new Set<ItemId>(
  ALL_ITEM_IDS.filter((id) => ITEM_CATALOG[id].isSmall),
);

export interface StationSlot {
  floor: number;
  gx: number;
  gz: number;
  rot: number;
  kind: StationKind;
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
  public readonly cellSize = 2;
  public readonly gridCols = this.roomWidth / this.cellSize; // 4 (gx: 0..3)
  public readonly gridRows = this.roomDepth / this.cellSize; // 7 (gz: 0..6)
  public readonly floorCount = 2;
  public readonly floorHeight = 3.5;

  public readonly maxInventory = 4;
  private readonly saveKey = "warnet_sim_v9_modular";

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
    if (gx === 0 && gz >= 0 && gz <= 2) return true;
    if (floor === 0) {
      if (gz === 6 && (gx === 0 || gx === 1 || gx === 2)) return true;
      if (gz === 5 && gx === 0) return true;
    }
    return false;
  }

  public getMaxStations(): number {
    let total = 0;
    for (let f = 0; f < this.floorCount; f++) {
      for (let gz = 0; gz < this.gridRows; gz++) {
        for (let gx = 0; gx < this.gridCols; gx++) {
          if (!this.isReservedCell(f, gx, gz)) total++;
        }
      }
    }
    return total;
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

  public localToStationWorld(
    gx: number,
    gz: number,
    rot: number,
    lx: number,
    lz: number,
  ): { x: number; z: number } {
    const center = this.gridToWorld(gx, gz);
    const theta = rot * (Math.PI / 2);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    return {
      x: center.x + lx * cos + lz * sin,
      z: center.z - lx * sin + lz * cos,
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
    const key = this.getKey(floor, gx, gz);
    if ((this.occupiedStations.get(key)?.length ?? 0) > 0) {
      return {
        ok: false,
        msg: "Tidak bisa memutar setup saat sedang dibooking/dipakai pelanggan!",
      };
    }
    const st = this.stations.get(key);
    if (!st) return { ok: false, msg: "Tidak ada setup di sini" };

    st.rot = ((st.rot ?? 0) + 1) % 4;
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
      // Sinergi PS4/PS5 dengan TV 55" 4K vs penalti TV 32" kecil
      const psId = st.parts.console;
      const tvId = st.parts.tv;
      if ((psId === "ps4" || psId === "ps5") && tvId === "tv_small") {
        total = Math.round(total * 0.75);
      } else if ((psId === "ps4" || psId === "ps5") && tvId === "tv_large") {
        total += 6;
      }
      return total;
    }

    // PC Station: akumulasi rateBonus + cek bottleneck antar tier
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
    gx: number,
    gz: number,
  ): { ok: boolean; reason?: string; isSwap?: boolean } {
    const item = this.getActiveHandItem();
    if (!item) return { ok: false, reason: "Tangan kosong" };
    if (!this.isValidCell(floor, gx, gz)) return { ok: false };
    if (this.isReservedCell(floor, gx, gz)) {
      return {
        ok: false,
        reason: "Area Tangga, Meja OP & Pintu tidak bisa dipasang perangkat",
      };
    }

    const key = this.getKey(floor, gx, gz);
    if ((this.occupiedStations.get(key)?.length ?? 0) > 0) {
      return { ok: false, reason: "Sedang dibooking/dipakai pelanggan!" };
    }

    const info = ITEM_CATALOG[item];
    const station = this.stations.get(key);

    // 1. Arcade Standalone
    if (info.stationKind === "arcade") {
      if (station) {
        return {
          ok: false,
          reason: "Slot sudah terisi setup lain (lepaskan dulu)",
        };
      }
      return { ok: true };
    }

    // 2. Setup Console (Meja TV + TV + PS + Sofa)
    if (info.stationKind === "console") {
      if (station && station.kind !== "console") {
        return { ok: false, reason: "Slot ini khusus setup PC / Arcade" };
      }
      if (info.category === "tv_stand") {
        if (station?.parts.tv_stand) {
          return { ok: false, reason: "Meja TV sudah terpasang" };
        }
        return { ok: true };
      }
      if (!station || !station.parts.tv_stand) {
        return { ok: false, reason: "Pasang Meja TV Console dulu di slot ini" };
      }
      const existing = station.parts[info.category];
      if (existing === item) {
        return { ok: false, reason: `${info.label} sudah terpasang` };
      }
      if (existing) {
        return { ok: true, isSwap: true };
      }
      return { ok: true };
    }

    // 3. Setup PC Modular (Meja + Kursi + PC + Monitor + Peripheral)
    if (station && station.kind !== "pc") {
      return { ok: false, reason: "Slot ini khusus Console / Arcade" };
    }
    if (info.category === "desk") {
      if (!station || !station.parts.desk) return { ok: true };
      if (station.parts.desk === item) {
        return { ok: false, reason: `${info.label} sudah terpasang` };
      }
      return { ok: true, isSwap: true };
    }

    if (!station || !station.parts.desk) {
      return { ok: false, reason: "Pasang Meja PC dulu di slot ini" };
    }

    const existing = station.parts[info.category];
    if (existing === item) {
      return { ok: false, reason: `${info.label} sudah terpasang` };
    }
    if (existing) {
      return { ok: true, isSwap: true };
    }

    return { ok: true };
  }

  public placeActiveItem(
    floor: number,
    gx: number,
    gz: number,
    fallbackDropX?: number,
    fallbackDropZ?: number,
  ): { ok: boolean; swappedItem?: ItemId } {
    const item = this.getActiveHandItem();
    if (!item) return { ok: false };
    const check = this.canPlaceActiveItem(floor, gx, gz);
    if (!check.ok) return { ok: false };

    const info = ITEM_CATALOG[item];
    const key = this.getKey(floor, gx, gz);
    let station = this.stations.get(key);
    if (!station) {
      station = {
        floor,
        gx,
        gz,
        rot: this.placementRotation,
        kind: info.stationKind,
        parts: {},
      };
      this.stations.set(key, station);
    }

    const previousItem = station.parts[info.category];
    station.parts[info.category] = item;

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

    // Jika menukar/upgrade komponen lama, kembalikan item lama ke tangan/tas atau lantai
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
        const center = this.gridToWorld(gx, gz);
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
    const key = this.getKey(floor, gx, gz);
    if ((this.occupiedStations.get(key)?.length ?? 0) > 0) {
      return {
        ok: false,
        msg: "Tidak bisa bongkar perangkat saat sedang dipakai pelanggan!",
      };
    }

    const station = this.stations.get(key);
    if (!station) return { ok: false, msg: "Tidak ada barang di sini" };

    const targetCat = PICKUP_ORDER.find((cat) => Boolean(station.parts[cat]));
    if (!targetCat) return { ok: false, msg: "Slot kosong" };

    const targetItem = station.parts[targetCat]!;
    delete station.parts[targetCat];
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
  }

  public loadFromStorage() {
    const raw = localStorage.getItem(this.saveKey);
    if (!raw) return;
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
        if (
          this.isValidCell(floor, st.gx, st.gz) &&
          !this.isReservedCell(floor, st.gx, st.gz)
        ) {
          this.stations.set(this.getKey(floor, st.gx, st.gz), {
            floor,
            gx: st.gx,
            gz: st.gz,
            rot: st.rot ?? 0,
            kind: st.kind ?? "pc",
            parts: st.parts ?? {},
          });
        }
      }
    } catch {
      console.warn("Save data korup, reset ke default");
    }
  }

  // Untuk DebugPanel: spawn campuran PC Tier 1-3, Console Co-op, dan Arcade
  public forceSpawnSetups(count: number, incompleteMouse = false) {
    this.stations.clear();
    this.occupiedStations.clear();
    let placed = 0;

    for (let f = 0; f < this.floorCount; f++) {
      for (let gz = 0; gz < this.gridRows; gz++) {
        for (let gx = 0; gx < this.gridCols; gx++) {
          if (this.isReservedCell(f, gx, gz)) continue;
          if (placed >= count) break;

          const key = this.getKey(f, gx, gz);
          if (f === 0 && placed === 0) {
            this.stations.set(key, {
              floor: f,
              gx,
              gz,
              rot: 0,
              kind: "arcade",
              parts: { arcade: "arcade_fighter" },
            });
          } else if (f === 0 && placed === 1) {
            this.stations.set(key, {
              floor: f,
              gx,
              gz,
              rot: 0,
              kind: "console",
              parts: {
                tv_stand: "tv_stand",
                tv: "tv_large",
                console: "ps5",
                sofa: "sofa_double",
              },
            });
          } else {
            const tier = ((placed % 3) + 1) as 1 | 2 | 3;
            this.stations.set(key, {
              floor: f,
              gx,
              gz,
              rot: 0,
              kind: "pc",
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
          }
          placed++;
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
