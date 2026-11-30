import {
  GameState,
  type ScreenActivityType,
  type StationKind,
} from "./GameState";
import { Pathfinder, type Vec2Point, type Vec3Waypoint } from "./Pathfinder";

export type NPCActivity =
  | "WALKING_TO_PC"
  | "PLAYING"
  | "STANDING_PLAY"
  | "WALKING_TO_CASHIER"
  | "PAYING"
  | "LEAVING";

export type NPCVenue = "netcafe" | "coffee" | "fastfood" | "street";

export interface CustomerNPC {
  id: string;
  floor: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  state: NPCActivity;
  venue: NPCVenue;
  isStaticStaff?: boolean;
  neighborSeatIdx?: number;
  screenActivity: ScreenActivityType;
  activityLabel: string;
  targetStationKey: string | null;
  targetSeatIndex: number;
  duration: number;
  timer: number;
  billAmount: number;
  walkPhase: number;
  path: Vec3Waypoint[];
}

interface ActivityPreset {
  type: ScreenActivityType;
  label: string;
  minDur: number;
  maxDur: number;
  baseRate: number;
}

interface NeighborSpot {
  venue: "coffee" | "fastfood";
  orderPos: Vec2Point;
  orderRotY: number;
  seatPos: Vec2Point;
  seatY: number;
  seatRotY: number;
}

// Khusus pengunjung bertas (pelajar/mahasiswa/coder) — strictly pakai PC & non-gaming
const STUDENT_PC_PRESETS: ActivityPreset[] = [
  {
    type: "thesis",
    label: "Ngetik Skripsi",
    minDur: 24,
    maxDur: 38,
    baseRate: 8,
  },
  {
    type: "coding",
    label: "Ngoding Project",
    minDur: 22,
    maxDur: 35,
    baseRate: 9,
  },
];

// Khusus pengunjung reguler / gamer
const CASUAL_PC_PRESETS: ActivityPreset[] = [
  {
    type: "game_fps",
    label: "Main Game FPS",
    minDur: 15,
    maxDur: 26,
    baseRate: 7,
  },
  {
    type: "game_race",
    label: "Main Game Balap",
    minDur: 14,
    maxDur: 23,
    baseRate: 7,
  },
  {
    type: "browsing",
    label: "Browsing Santai",
    minDur: 8,
    maxDur: 14,
    baseRate: 5,
  },
];

// Sudah sinkron 1:1 dengan posisi kursi di RoomBuilder.ts
const NEIGHBOR_SPOTS: NeighborSpot[] = [
  {
    venue: "coffee",
    orderPos: { x: -8.6, z: 3.65 },
    orderRotY: Math.PI,
    seatPos: { x: -10.3, z: 4.15 },
    seatY: 0,
    seatRotY: 0,
  },
  {
    venue: "coffee",
    orderPos: { x: -9.8, z: 3.65 },
    orderRotY: Math.PI,
    seatPos: { x: -8.0, z: 4.35 },
    seatY: 0,
    seatRotY: 0,
  },
  {
    venue: "coffee",
    orderPos: { x: -8.6, z: 3.65 },
    orderRotY: Math.PI,
    seatPos: { x: -10.35, z: 8.05 },
    seatY: 0.04,
    seatRotY: Math.PI / 2,
  },
  {
    venue: "fastfood",
    orderPos: { x: 8.6, z: 3.55 },
    orderRotY: Math.PI,
    seatPos: { x: 9.8, z: 4.15 },
    seatY: 0,
    seatRotY: 0,
  },
  {
    venue: "fastfood",
    orderPos: { x: 9.8, z: 3.55 },
    orderRotY: Math.PI,
    seatPos: { x: 7.8, z: 4.35 },
    seatY: 0,
    seatRotY: 0,
  },
];

const SHIRT_PALETTE = [
  0xd97706, 0x0284c7, 0x16a34a, 0xdc2626, 0x7c3aed, 0xe4e4e7, 0x0d9488,
];
const PANTS_PALETTE = [0x1e293b, 0x27272a, 0x3f3f46, 0x1e3a8a];
const SKIN_PALETTE = [0xf1c27d, 0xe0ac69, 0xc68642, 0xffdbac];

export interface PaymentEvent {
  amount: number;
  activityLabel: string;
  durationSec: number;
}

export class NPCManager {
  public readonly maxCustomers = 35;
  public customers: CustomerNPC[] = [];

  private pathfinder = new Pathfinder();
  private spawnCooldown = 2.0;
  private neighborSpawnCooldown = 1.5;

  private readonly streetEndpoints: Vec2Point[] = [
    { x: -12.2, z: 10.2 },
    { x: 12.2, z: 10.2 },
  ];

  private readonly cashierSlots: Vec2Point[] = [
    { x: -0.95, z: 5.35 },
    { x: -0.95, z: 4.55 },
    { x: -0.95, z: 6.15 },
    { x: -0.35, z: 5.0 },
  ];

  constructor() {
    this.ensureNeighborStaff();
  }

  public clearAll(state: GameState) {
    this.customers = [];
    state.occupiedStations.clear();
    this.ensureNeighborStaff();
  }

  private ensureNeighborStaff() {
    if (!this.customers.some((c) => c.id === "staff-coffee-barista")) {
      this.customers.push({
        id: "staff-coffee-barista",
        floor: 0,
        x: -9.5,
        y: 0,
        z: 2.55,
        rotY: 0,
        shirtColor: 0x78350f,
        pantsColor: 0x18181b,
        skinColor: 0xe0ac69,
        state: "PAYING",
        venue: "coffee",
        isStaticStaff: true,
        screenActivity: "browsing",
        activityLabel: "Barista Kopi Akar",
        targetStationKey: null,
        targetSeatIndex: 0,
        duration: 999,
        timer: 0,
        billAmount: 0,
        walkPhase: 0,
        path: [],
      });
    }

    if (!this.customers.some((c) => c.id === "staff-fastfood-cashier")) {
      this.customers.push({
        id: "staff-fastfood-cashier",
        floor: 0,
        x: 9.4,
        y: 0,
        z: 2.35,
        rotY: 0,
        shirtColor: 0xdc2626,
        pantsColor: 0x18181b,
        skinColor: 0xf1c27d,
        state: "PAYING",
        venue: "fastfood",
        isStaticStaff: true,
        screenActivity: "browsing",
        activityLabel: "Kasir Fast Food",
        targetStationKey: null,
        targetSeatIndex: 0,
        duration: 999,
        timer: 1.5,
        billAmount: 0,
        walkPhase: 0,
        path: [],
      });
    }
  }

  private pickStreetPoint(): Vec2Point {
    const base =
      this.streetEndpoints[
        Math.floor(Math.random() * this.streetEndpoints.length)
      ];
    return {
      x: base.x,
      z: base.z + (Math.random() - 0.5) * 0.7,
    };
  }

  private pickCashierSpot(state: GameState): Vec2Point {
    for (const slot of this.cashierSlots) {
      const nav = this.pathfinder.worldToNav(slot.x, slot.z);
      if (this.pathfinder.isCellBlocked(0, nav.nx, nav.nz, state)) continue;

      const occupied = this.customers.some(
        (c) =>
          c.venue === "netcafe" &&
          c.floor === 0 &&
          (c.state === "WALKING_TO_CASHIER" || c.state === "PAYING") &&
          Math.hypot(c.x - slot.x, c.z - slot.z) < 0.55,
      );
      if (!occupied) return slot;
    }
    return { x: -0.95, z: 5.35 };
  }

  private getStationSeatOffsets(
    kind: StationKind,
    capacity: number,
    seatIndex: number,
  ): { approach: Vec2Point; play: Vec2Point } {
    if (kind === "arcade") {
      // Mundur 18cm dari kabinet agar badan & tangan tidak menembus panel kontrol
      return {
        approach: { x: 0, z: 0.88 },
        play: { x: 0, z: 0.64 },
      };
    }
    if (kind === "console") {
      const lx = capacity >= 2 ? (seatIndex === 0 ? -0.36 : 0.36) : 0;
      return {
        approach: { x: lx, z: 0.85 },
        play: { x: lx, z: 0.44 },
      };
    }
    return {
      approach: { x: -0.1, z: 0.85 },
      play: { x: -0.1, z: 0.38 },
    };
  }

  public spawnCustomer(state: GameState): boolean {
    if (this.customers.length >= this.maxCustomers) return false;

    // 35% pelanggan warnet adalah tipe mahasiswa/coder bertas yang khusus cari unit PC untuk skripsi/coding
    const isStudyVisitor = Math.random() < 0.35;
    const found = isStudyVisitor
      ? state.findAvailableStation("pc")
      : state.findAvailableStation();
    if (!found) return false;

    const { station: st, seatIndex } = found;
    const stFloor = st.floor ?? 0;
    const stationKey = state.getKey(stFloor, st.gx, st.gz);
    const bonus = state.getStationBonus(stationKey);

    let actType: ScreenActivityType;
    let actLabel: string;
    let duration: number;
    let billAmount: number;

    if (st.kind === "arcade") {
      if (st.parts.arcade === "arcade_rhythm") {
        actType = "arcade_rhythm";
        actLabel = "Main Arcade Rhythm";
      } else if (st.parts.arcade === "arcade_fighter") {
        actType = "arcade_fighter";
        actLabel = "Main Arcade Fighting";
      } else {
        actType = "arcade_classic";
        actLabel = "Main Arcade Klasik";
      }
      duration = Math.round(7 + Math.random() * 6);
      billAmount = 5 + bonus + Math.round(duration * 0.5);
    } else if (st.kind === "console") {
      const consolePool: Array<{ type: ScreenActivityType; genre: string }> = [
        { type: "console_soccer", genre: "Bola" },
        { type: "console_fight", genre: "Fighting" },
        { type: "console_race", genre: "Balap" },
      ];
      const picked =
        consolePool[Math.floor(Math.random() * consolePool.length)];
      actType = picked.type;
      const psName = st.parts.console?.toUpperCase() ?? "PS";
      actLabel =
        seatIndex === 1
          ? `Mabar ${picked.genre} ${psName}`
          : `Main ${picked.genre} ${psName}`;
      duration = Math.round(14 + Math.random() * 12);
      billAmount = 6 + bonus + Math.round(duration * 0.65);
    } else {
      const pool = isStudyVisitor ? STUDENT_PC_PRESETS : CASUAL_PC_PRESETS;
      const preset = pool[Math.floor(Math.random() * pool.length)];
      actType = preset.type;
      actLabel = preset.label;
      duration = Math.round(
        preset.minDur + Math.random() * (preset.maxDur - preset.minDur),
      );
      billAmount = preset.baseRate + Math.round(duration * 0.7) + bonus;
    }

    const id = crypto.randomUUID();
    const list = state.occupiedStations.get(stationKey) ?? [];
    list.push({
      npcId: id,
      seatIndex,
      isSeated: false,
      activity: actType,
      activityLabel: actLabel,
      duration,
      remaining: duration,
      bill: billAmount,
    });
    state.occupiedStations.set(stationKey, list);

    const spawnPos = this.pickStreetPoint();
    const cap = state.getStationCapacity(st);
    const offsets = this.getStationSeatOffsets(st.kind, cap, seatIndex);

    const approachSpot = state.localToStationWorld(
      st,
      offsets.approach.x,
      offsets.approach.z,
    );
    const seatTarget = state.localToStationWorld(
      st,
      offsets.play.x,
      offsets.play.z,
    );

    const path = this.pathfinder.findMultiFloorPath(
      { floor: 0, x: spawnPos.x, z: spawnPos.z },
      { floor: stFloor, x: approachSpot.x, z: approachSpot.z },
      state,
      stationKey,
    );
    path.push({
      x: seatTarget.x,
      y: stFloor * state.floorHeight,
      z: seatTarget.z,
    });

    this.customers.push({
      id,
      floor: 0,
      x: spawnPos.x,
      y: 0.12,
      z: spawnPos.z,
      rotY: spawnPos.x < 0 ? Math.PI / 2 : -Math.PI / 2,
      shirtColor:
        SHIRT_PALETTE[Math.floor(Math.random() * SHIRT_PALETTE.length)],
      pantsColor:
        PANTS_PALETTE[Math.floor(Math.random() * PANTS_PALETTE.length)],
      skinColor: SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)],
      state: "WALKING_TO_PC",
      venue: "netcafe",
      screenActivity: actType,
      activityLabel: actLabel,
      targetStationKey: stationKey,
      targetSeatIndex: seatIndex,
      duration,
      timer: duration,
      billAmount,
      walkPhase: Math.random() * Math.PI * 2,
      path,
    });

    state.notify();
    return true;
  }

  private removeNpcSession(
    state: GameState,
    stationKey: string,
    npcId: string,
  ) {
    const list = state.occupiedStations.get(stationKey);
    if (!list) return;
    const next = list.filter((s) => s.npcId !== npcId);
    if (next.length === 0) {
      state.occupiedStations.delete(stationKey);
    } else {
      state.occupiedStations.set(stationKey, next);
    }
  }

  private spawnNeighborOrPasserby(state: GameState) {
    if (this.customers.length >= this.maxCustomers - 8) return;

    const ambientCount = this.customers.filter(
      (c) => c.venue !== "netcafe" && !c.isStaticStaff,
    ).length;
    if (ambientCount >= 7) return;

    const spawnPos = this.pickStreetPoint();
    const id = crypto.randomUUID();

    const freeSpotIndices: number[] = [];
    for (let idx = 0; idx < NEIGHBOR_SPOTS.length; idx++) {
      if (!this.customers.some((c) => c.neighborSeatIdx === idx)) {
        freeSpotIndices.push(idx);
      }
    }

    if (freeSpotIndices.length > 0 && Math.random() < 0.7) {
      const seatIdx =
        freeSpotIndices[Math.floor(Math.random() * freeSpotIndices.length)];
      const spot = NEIGHBOR_SPOTS[seatIdx];
      const stayDur = 14 + Math.random() * 14;
      const path = this.pathfinder.findFloorPath(
        0,
        spawnPos,
        spot.orderPos,
        state,
      );

      this.customers.push({
        id,
        floor: 0,
        x: spawnPos.x,
        y: 0.12,
        z: spawnPos.z,
        rotY: spawnPos.x < 0 ? Math.PI / 2 : -Math.PI / 2,
        shirtColor:
          SHIRT_PALETTE[Math.floor(Math.random() * SHIRT_PALETTE.length)],
        pantsColor:
          PANTS_PALETTE[Math.floor(Math.random() * PANTS_PALETTE.length)],
        skinColor:
          SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)],
        state: "WALKING_TO_CASHIER",
        venue: spot.venue,
        neighborSeatIdx: seatIdx,
        screenActivity: "browsing",
        activityLabel:
          spot.venue === "coffee" ? "Ngopi di Sebelah" : "Makan Fast Food",
        targetStationKey: null,
        targetSeatIndex: 0,
        duration: stayDur,
        timer: stayDur,
        billAmount: 0,
        walkPhase: Math.random() * Math.PI * 2,
        path,
      });
    } else {
      const exitPos: Vec2Point = {
        x: spawnPos.x < 0 ? 12.2 : -12.2,
        z: 10.1 + (Math.random() - 0.5) * 0.8,
      };
      const path = this.pathfinder.findFloorPath(0, spawnPos, exitPos, state);
      this.customers.push({
        id,
        floor: 0,
        x: spawnPos.x,
        y: 0.12,
        z: spawnPos.z,
        rotY: spawnPos.x < 0 ? Math.PI / 2 : -Math.PI / 2,
        shirtColor:
          SHIRT_PALETTE[Math.floor(Math.random() * SHIRT_PALETTE.length)],
        pantsColor:
          PANTS_PALETTE[Math.floor(Math.random() * PANTS_PALETTE.length)],
        skinColor:
          SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)],
        state: "LEAVING",
        venue: "street",
        screenActivity: "browsing",
        activityLabel: "Pejalan Kaki",
        targetStationKey: null,
        targetSeatIndex: 0,
        duration: 0,
        timer: 0,
        billAmount: 0,
        walkPhase: Math.random() * Math.PI * 2,
        path,
      });
    }
  }

  public update(
    delta: number,
    state: GameState,
    onPayment?: (ev: PaymentEvent) => void,
  ) {
    this.ensureNeighborStaff();

    if (state.isShopOpen) {
      this.spawnCooldown -= delta;
      if (this.spawnCooldown <= 0) {
        this.spawnCustomer(state);
        this.spawnCooldown = 3.2 + Math.random() * 2.3;
      }
    }

    this.neighborSpawnCooldown -= delta;
    if (this.neighborSpawnCooldown <= 0) {
      this.spawnNeighborOrPasserby(state);
      this.neighborSpawnCooldown = 4.5 + Math.random() * 4.0;
    }

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const npc = this.customers[i];

      if (npc.isStaticStaff) {
        npc.timer += delta;
        continue;
      }

      if (npc.venue === "coffee" || npc.venue === "fastfood") {
        this.updateNeighborVisitor(npc, i, delta, state);
        continue;
      }

      switch (npc.state) {
        case "WALKING_TO_PC": {
          const st = npc.targetStationKey
            ? state.stations.get(npc.targetStationKey)
            : null;
          if (!st || !state.isOperational(st)) {
            if (npc.targetStationKey) {
              this.removeNpcSession(state, npc.targetStationKey, npc.id);
            }
            npc.targetStationKey = null;
            npc.state = "LEAVING";
            const street = this.pickStreetPoint();
            npc.path = this.pathfinder.findMultiFloorPath(
              { floor: npc.floor, x: npc.x, z: npc.z },
              { floor: 0, x: street.x, z: street.z },
              state,
            );
            break;
          }

          const arrived = this.followPath(npc, delta, 2.35, state);
          if (arrived) {
            const rot = st.rot ?? 0;
            const cap = state.getStationCapacity(st);
            const offsets = this.getStationSeatOffsets(
              st.kind,
              cap,
              npc.targetSeatIndex,
            );
            const seat = state.localToStationWorld(
              st,
              offsets.play.x,
              offsets.play.z,
            );
            npc.floor = st.floor ?? 0;
            npc.x = seat.x;
            npc.y = npc.floor * state.floorHeight;
            npc.z = seat.z;
            npc.rotY = Math.PI + rot * (Math.PI / 2);
            npc.state = st.kind === "arcade" ? "STANDING_PLAY" : "PLAYING";

            if (npc.targetStationKey) {
              const list = state.occupiedStations.get(npc.targetStationKey);
              const session = list?.find((s) => s.npcId === npc.id);
              if (session) session.isSeated = true;
            }
            state.notify();
          }
          break;
        }

        case "PLAYING":
        case "STANDING_PLAY": {
          const animSpeed =
            npc.screenActivity === "thesis" || npc.screenActivity === "coding"
              ? 16
              : npc.state === "STANDING_PLAY"
                ? 13
                : 9;
          npc.walkPhase += delta * animSpeed;
          npc.timer -= delta;

          if (npc.targetStationKey) {
            const list = state.occupiedStations.get(npc.targetStationKey);
            const session = list?.find((s) => s.npcId === npc.id);
            if (session) session.remaining = Math.max(0, Math.ceil(npc.timer));
          }

          if (npc.timer <= 0) {
            const finishedStationKey = npc.targetStationKey ?? undefined;
            if (npc.targetStationKey) {
              this.removeNpcSession(state, npc.targetStationKey, npc.id);
              npc.targetStationKey = null;
              state.notify();
            }
            npc.state = "WALKING_TO_CASHIER";
            const spot = this.pickCashierSpot(state);
            npc.path = this.pathfinder.findMultiFloorPath(
              { floor: npc.floor, x: npc.x, z: npc.z },
              { floor: 0, x: spot.x, z: spot.z },
              state,
              finishedStationKey,
            );
          }
          break;
        }

        case "WALKING_TO_CASHIER": {
          const arrived = this.followPath(npc, delta, 2.35, state);
          if (arrived) {
            npc.floor = 0;
            npc.y = 0;
            npc.rotY = -Math.PI / 2;
            npc.state = "PAYING";
            npc.walkPhase = 0;
            npc.timer = 0.85;
          }
          break;
        }

        case "PAYING": {
          npc.timer -= delta;
          if (npc.timer <= 0) {
            state.receiveCustomerPayment(npc.billAmount, npc.activityLabel);
            onPayment?.({
              amount: npc.billAmount,
              activityLabel: npc.activityLabel,
              durationSec: npc.duration,
            });
            npc.state = "LEAVING";
            const street = this.pickStreetPoint();
            npc.path = this.pathfinder.findMultiFloorPath(
              { floor: 0, x: npc.x, z: npc.z },
              { floor: 0, x: street.x, z: street.z },
              state,
            );
          }
          break;
        }

        case "LEAVING": {
          const arrived = this.followPath(npc, delta, 2.45, state);
          if (arrived) {
            this.customers.splice(i, 1);
            state.notify();
          }
          break;
        }
      }
    }
  }

  private updateNeighborVisitor(
    npc: CustomerNPC,
    index: number,
    delta: number,
    state: GameState,
  ) {
    const spot =
      npc.neighborSeatIdx !== undefined
        ? NEIGHBOR_SPOTS[npc.neighborSeatIdx]
        : null;

    switch (npc.state) {
      case "WALKING_TO_CASHIER": {
        const arrived = this.followPath(npc, delta, 2.1, state);
        if (arrived) {
          npc.rotY = spot?.orderRotY ?? Math.PI;
          npc.state = "PAYING";
          npc.timer = 2.2;
        }
        break;
      }

      case "PAYING": {
        npc.timer -= delta;
        if (npc.timer <= 0) {
          if (spot) {
            npc.state = "WALKING_TO_PC";
            npc.path = this.pathfinder.findFloorPath(
              0,
              { x: npc.x, z: npc.z },
              spot.seatPos,
              state,
            );
          } else {
            npc.state = "LEAVING";
            const street = this.pickStreetPoint();
            npc.path = this.pathfinder.findFloorPath(
              0,
              { x: npc.x, z: npc.z },
              street,
              state,
            );
          }
        }
        break;
      }

      case "WALKING_TO_PC": {
        const arrived = this.followPath(npc, delta, 2.0, state);
        if (arrived && spot) {
          npc.x = spot.seatPos.x;
          npc.y = spot.seatY;
          npc.z = spot.seatPos.z;
          npc.rotY = spot.seatRotY;
          npc.state = "PLAYING";
          npc.timer = npc.duration;
        }
        break;
      }

      case "PLAYING": {
        npc.walkPhase += delta * 5;
        npc.timer -= delta;
        if (npc.timer <= 0) {
          npc.neighborSeatIdx = undefined;
          npc.state = "LEAVING";
          const street = this.pickStreetPoint();
          npc.path = this.pathfinder.findFloorPath(
            0,
            { x: npc.x, z: npc.z },
            street,
            state,
          );
        }
        break;
      }

      case "LEAVING": {
        const arrived = this.followPath(npc, delta, 2.2, state);
        if (arrived) {
          this.customers.splice(index, 1);
        }
        break;
      }
    }
  }

  private followPath(
    npc: CustomerNPC,
    delta: number,
    speed: number,
    state: GameState,
  ): boolean {
    if (npc.path.length === 0) return true;

    const target = npc.path[0];
    const dx = target.x - npc.x;
    const dz = target.z - npc.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.08) {
      npc.x = target.x;
      npc.y = target.y;
      npc.z = target.z;
      npc.floor = npc.y >= state.floorHeight * 0.6 ? 1 : 0;
      npc.path.shift();
      return npc.path.length === 0;
    }

    const step = Math.min(dist, speed * delta);
    const ratio = step / dist;

    let sepX = 0;
    let sepZ = 0;
    for (const other of this.customers) {
      if (
        other === npc ||
        other.floor !== npc.floor ||
        other.state === "PLAYING" ||
        other.state === "STANDING_PLAY" ||
        other.isStaticStaff
      )
        continue;
      const ox = npc.x - other.x;
      const oz = npc.z - other.z;
      const d = Math.hypot(ox, oz);
      if (d > 0.001 && d < 0.52) {
        const push = ((0.52 - d) / 0.52) * 1.15 * delta;
        sepX += (ox / d) * push;
        sepZ += (oz / d) * push;
      }
    }
    npc.x += sepX;
    npc.z += sepZ;

    npc.x += dx * ratio;
    npc.y += (target.y - npc.y) * ratio;
    npc.z += dz * ratio;
    npc.floor = npc.y >= state.floorHeight * 0.6 ? 1 : 0;

    const targetRot = Math.atan2(dx, dz);
    let angleDiff = targetRot - npc.rotY;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    npc.rotY += angleDiff * Math.min(1, delta * 10);

    npc.walkPhase += delta * 9;
    return false;
  }
}
