export type ComponentType =
  | "desk"
  | "chair"
  | "pc"
  | "monitor"
  | "keyboard"
  | "mouse"
  | "headset"
  | "fan";

export type ScreenActivityType =
  | "game_fps"
  | "game_race"
  | "thesis"
  | "coding"
  | "browsing";

export interface ActiveSessionInfo {
  npcId: string;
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

export const MANDATORY_ITEMS: ComponentType[] = [
  "desk",
  "chair",
  "pc",
  "monitor",
  "keyboard",
  "mouse",
];

export const SMALL_ITEMS = new Set<ComponentType>([
  "keyboard",
  "mouse",
  "headset",
  "fan",
]);

export const PICKUP_ORDER: ComponentType[] = [
  "fan",
  "headset",
  "mouse",
  "keyboard",
  "monitor",
  "pc",
  "chair",
  "desk",
];

export const ITEM_CATALOG: Record<
  ComponentType,
  { label: string; price: number; optional?: boolean }
> = {
  desk: { label: "Meja Warnet", price: 80 },
  chair: { label: "Kursi Gaming", price: 60 },
  pc: { label: "PC Unit", price: 150 },
  monitor: { label: "Monitor", price: 90 },
  keyboard: { label: "Keyboard", price: 25 },
  mouse: { label: "Mouse", price: 15 },
  headset: { label: "Headset", price: 30, optional: true },
  fan: { label: "Kipas Meja", price: 20, optional: true },
};

export interface StationSlot {
  floor: number; // 0 = Lantai 1, 1 = Lantai 2
  gx: number;
  gz: number;
  rot: number;
  parts: Partial<Record<ComponentType, number>>;
}

export interface ParcelBox {
  id: string;
  item: ComponentType;
  floor: number;
  x: number;
  z: number;
}

export interface GroundItem {
  id: string;
  item: ComponentType;
  floor: number;
  x: number;
  z: number;
  rotY: number;
}

export class GameState {
  // Ukuran Ruko Jakarta-style FPV: Lebar 8m (4 grid) x Panjang 14m (7 grid), 2 Lantai
  public readonly roomWidth = 8;
  public readonly roomDepth = 14;
  public readonly cellSize = 2;
  public readonly gridCols = this.roomWidth / this.cellSize; // 4 (gx: 0..3)
  public readonly gridRows = this.roomDepth / this.cellSize; // 7 (gz: 0..6)
  public readonly floorCount = 2;
  public readonly floorHeight = 3.5;

  public readonly maxInventory = 4;
  private readonly saveKey = "warnet_sim_v8";

  public money = 1500;
  public isShopOpen = false;
  public customersServed = 0;
  public placementRotation = 0;
  public isResetting = false;

  public stations: Map<string, StationSlot> = new Map();
  public occupiedStations: Map<string, ActiveSessionInfo> = new Map();
  public transactions: TransactionLog[] = [];

  public boxes: ParcelBox[] = [];
  public groundItems: GroundItem[] = [];

  public carriedLargeItem: ComponentType | null = null;
  public inventory: ComponentType[] = [];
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

  // Area non-PC:
  // - Tangga & lubang tangga di pojok belakang kiri (gx = 0, gz = 0..2) pada Lantai 1 & 2
  // - Meja OP Bentuk L + Pintu Masuk di depan Lantai 1 (gz = 6, gx = 0..2 & gz = 5, gx = 0)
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
    if (this.occupiedStations.has(key)) {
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

  public getActiveHandItem(): ComponentType | null {
    if (this.carriedLargeItem) return this.carriedLargeItem;
    if (this.activeSlot === null) return null;
    return this.inventory[this.activeSlot] ?? null;
  }

  public setActiveSlot(slot: number) {
    if (slot < 0 || slot >= this.maxInventory) return;
    this.activeSlot = this.activeSlot === slot ? null : slot;
    this.notify();
  }

  public isOperational(station: StationSlot): boolean {
    return MANDATORY_ITEMS.every((item) => (station.parts[item] ?? 0) > 0);
  }

  public getMissingItems(station: StationSlot): ComponentType[] {
    return MANDATORY_ITEMS.filter((item) => !station.parts[item]);
  }

  public findAvailableStation(): StationSlot | null {
    const available: StationSlot[] = [];
    this.stations.forEach((st, key) => {
      if (this.isOperational(st) && !this.occupiedStations.has(key)) {
        available.push(st);
      }
    });
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
  }

  public getStationBonus(stationKey: string): number {
    const st = this.stations.get(stationKey);
    if (!st) return 0;
    let bonus = 0;
    if (st.parts.headset) bonus += 5;
    if (st.parts.fan) bonus += 5;
    return bonus;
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

  public buyBox(item: ComponentType): { ok: boolean; reason?: string } {
    const price = ITEM_CATALOG[item].price;
    if (this.money < price) return { ok: false, reason: "Saldo tidak cukup" };

    const spot = this.findDropSpot();
    if (!spot)
      return { ok: false, reason: "Area drop paket di teras depan penuh!" };

    this.money -= price;
    this.addTransaction(`Beli ${ITEM_CATALOG[item].label}`, -price);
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
    // Teras depan ruko (z: 7.55 .. 8.85)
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
  ): { ok: boolean; reason?: string } {
    const item = this.getActiveHandItem();
    if (!item) return { ok: false, reason: "Tangan kosong" };
    if (!this.isValidCell(floor, gx, gz)) return { ok: false };
    if (this.isReservedCell(floor, gx, gz)) {
      return {
        ok: false,
        reason: "Area Tangga, Meja OP & Pintu tidak bisa dipasang PC",
      };
    }

    const key = this.getKey(floor, gx, gz);
    if (this.occupiedStations.has(key)) {
      return { ok: false, reason: "Sedang dibooking/dipakai pelanggan!" };
    }

    const station = this.stations.get(key);
    if (item === "desk") {
      if (station?.parts.desk)
        return { ok: false, reason: "Slot sudah ada meja" };
      return { ok: true };
    }

    if (!station || !station.parts.desk) {
      return { ok: false, reason: "Pasang Meja Warnet dulu di slot ini" };
    }
    if (station.parts[item]) {
      return {
        ok: false,
        reason: `${ITEM_CATALOG[item].label} sudah terpasang`,
      };
    }

    return { ok: true };
  }

  public placeActiveItem(floor: number, gx: number, gz: number): boolean {
    const item = this.getActiveHandItem();
    if (!item) return false;
    const check = this.canPlaceActiveItem(floor, gx, gz);
    if (!check.ok) return false;

    const key = this.getKey(floor, gx, gz);
    let station = this.stations.get(key);
    if (!station) {
      station = { floor, gx, gz, rot: this.placementRotation, parts: {} };
      this.stations.set(key, station);
    }

    station.parts[item] = 1;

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

    this.saveToStorage();
    this.notify();
    return true;
  }

  public pickupFromStation(
    floor: number,
    gx: number,
    gz: number,
    fallbackDropX: number,
    fallbackDropZ: number,
  ): { ok: boolean; msg: string } {
    const key = this.getKey(floor, gx, gz);
    if (this.occupiedStations.has(key)) {
      return {
        ok: false,
        msg: "Tidak bisa bongkar PC saat sedang dibooking/dimainkan pelanggan!",
      };
    }

    const station = this.stations.get(key);
    if (!station) return { ok: false, msg: "Tidak ada barang di sini" };

    const targetPart = PICKUP_ORDER.find((p) => (station.parts[p] ?? 0) > 0);
    if (!targetPart) return { ok: false, msg: "Slot kosong" };

    delete station.parts[targetPart];
    if (Object.keys(station.parts).length === 0) {
      this.stations.delete(key);
    }

    const isSmall = SMALL_ITEMS.has(targetPart);
    let droppedToFloor = false;

    if (isSmall) {
      if (this.inventory.length < this.maxInventory) {
        this.inventory.push(targetPart);
        if (!this.carriedLargeItem) {
          this.activeSlot = this.inventory.length - 1;
        }
      } else {
        droppedToFloor = true;
      }
    } else {
      if (!this.carriedLargeItem) {
        this.carriedLargeItem = targetPart;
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
        item: targetPart,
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
        ? `Melepas ${ITEM_CATALOG[targetPart].label} ke lantai (tas/tangan penuh)`
        : `Melepas & mengambil ${ITEM_CATALOG[targetPart].label}`,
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
      this.money = parsed.money ?? 1500;
      this.isShopOpen = parsed.isShopOpen ?? false;
      this.customersServed = parsed.customersServed ?? 0;
      this.transactions = parsed.transactions ?? [];
      this.boxes = (parsed.boxes ?? []).map((b: ParcelBox) => ({
        ...b,
        floor: b.floor ?? 0,
      }));
      this.groundItems = (parsed.groundItems ?? []).map((g: GroundItem) => ({
        ...g,
        floor: g.floor ?? 0,
      }));
      this.carriedLargeItem = parsed.carriedLargeItem ?? null;
      this.inventory = parsed.inventory ?? [];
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
            parts: st.parts ?? {},
          });
        }
      }
    } catch {
      console.warn("Save data korup, reset ke default");
    }
  }

  public forceSpawnSetups(count: number, incompleteMouse = false) {
    this.stations.clear();
    this.occupiedStations.clear();
    let placed = 0;
    for (let f = 0; f < this.floorCount; f++) {
      for (let gz = 0; gz < this.gridRows; gz++) {
        for (let gx = 0; gx < this.gridCols; gx++) {
          if (this.isReservedCell(f, gx, gz)) continue;
          if (placed >= count) break;
          this.stations.set(this.getKey(f, gx, gz), {
            floor: f,
            gx,
            gz,
            rot: 0,
            parts: {
              desk: 1,
              chair: 1,
              pc: 1,
              monitor: 1,
              keyboard: 1,
              mouse: incompleteMouse ? undefined : 1,
              headset: 1,
              fan: 1,
            },
          });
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
