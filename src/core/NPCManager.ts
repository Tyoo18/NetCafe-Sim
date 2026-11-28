import { GameState, type ScreenActivityType } from "./GameState";
import { Pathfinder, type Vec2Point, type Vec3Waypoint } from "./Pathfinder";

export type NPCActivity =
  | "WALKING_TO_PC"
  | "PLAYING"
  | "WALKING_TO_CASHIER"
  | "PAYING"
  | "LEAVING";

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
  screenActivity: ScreenActivityType;
  activityLabel: string;
  targetStationKey: string | null;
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

const ACTIVITY_PRESETS: ActivityPreset[] = [
  {
    type: "game_fps",
    label: "Main Game FPS",
    minDur: 15,
    maxDur: 26,
    baseRate: 8,
  },
  {
    type: "game_race",
    label: "Main Game Balap",
    minDur: 14,
    maxDur: 23,
    baseRate: 8,
  },
  {
    type: "thesis",
    label: "Ngetik Skripsi",
    minDur: 26,
    maxDur: 40,
    baseRate: 10,
  },
  {
    type: "coding",
    label: "Ngoding Project",
    minDur: 22,
    maxDur: 35,
    baseRate: 10,
  },
  {
    type: "browsing",
    label: "Browsing Santai",
    minDur: 8,
    maxDur: 14,
    baseRate: 6,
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
  public readonly maxCustomers = 30;
  public customers: CustomerNPC[] = [];

  private pathfinder = new Pathfinder();
  private spawnCooldown = 2.0;

  // Ujung kiri & kanan trotoar depan deretan ruko 20m
  private readonly streetEndpoints: Vec2Point[] = [
    { x: -9.2, z: 10.4 },
    { x: 9.2, z: 10.4 },
  ];

  // Titik berhenti bayar di sisi luar Sayap L Kasir Lantai 1 (x = -1.50)
  private readonly cashierSlots: Vec2Point[] = [
    { x: -0.95, z: 5.35 },
    { x: -0.95, z: 4.55 },
    { x: -0.95, z: 6.15 },
    { x: -0.35, z: 5.0 },
  ];

  public clearAll(state: GameState) {
    this.customers = [];
    state.occupiedStations.clear();
  }

  private pickStreetPoint(): Vec2Point {
    return this.streetEndpoints[
      Math.floor(Math.random() * this.streetEndpoints.length)
    ];
  }

  private pickCashierSpot(state: GameState): Vec2Point {
    for (const slot of this.cashierSlots) {
      const nav = this.pathfinder.worldToNav(slot.x, slot.z);
      if (this.pathfinder.isCellBlocked(0, nav.nx, nav.nz, state)) continue;

      const occupied = this.customers.some(
        (c) =>
          c.floor === 0 &&
          (c.state === "WALKING_TO_CASHIER" || c.state === "PAYING") &&
          Math.hypot(c.x - slot.x, c.z - slot.z) < 0.55,
      );
      if (!occupied) return slot;
    }
    return { x: -0.95, z: 5.35 };
  }

  public spawnCustomer(state: GameState): boolean {
    if (this.customers.length >= this.maxCustomers) return false;
    const freeStation = state.findAvailableStation();
    if (!freeStation) return false;

    const preset =
      ACTIVITY_PRESETS[Math.floor(Math.random() * ACTIVITY_PRESETS.length)];
    const duration = Math.round(
      preset.minDur + Math.random() * (preset.maxDur - preset.minDur),
    );

    const stFloor = freeStation.floor ?? 0;
    const stationKey = state.getKey(stFloor, freeStation.gx, freeStation.gz);
    const bonus = state.getStationBonus(stationKey);
    const billAmount = preset.baseRate + Math.round(duration * 0.75) + bonus;

    const id = crypto.randomUUID();
    state.occupiedStations.set(stationKey, {
      npcId: id,
      isSeated: false,
      activity: preset.type,
      activityLabel: preset.label,
      duration,
      remaining: duration,
      bill: billAmount,
    });

    const spawnPos = this.pickStreetPoint();
    const rot = freeStation.rot ?? 0;
    const approachSpot = state.localToStationWorld(
      freeStation.gx,
      freeStation.gz,
      rot,
      -0.1,
      0.85,
    );
    const seatTarget = state.localToStationWorld(
      freeStation.gx,
      freeStation.gz,
      rot,
      -0.1,
      0.38,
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
      screenActivity: preset.type,
      activityLabel: preset.label,
      targetStationKey: stationKey,
      duration,
      timer: duration,
      billAmount,
      walkPhase: Math.random() * Math.PI * 2,
      path,
    });

    state.notify();
    return true;
  }

  public update(
    delta: number,
    state: GameState,
    onPayment?: (ev: PaymentEvent) => void,
  ) {
    if (state.isShopOpen) {
      this.spawnCooldown -= delta;
      if (this.spawnCooldown <= 0) {
        this.spawnCustomer(state);
        this.spawnCooldown = 3.5 + Math.random() * 2.5;
      }
    }

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const npc = this.customers[i];

      switch (npc.state) {
        case "WALKING_TO_PC": {
          const st = npc.targetStationKey
            ? state.stations.get(npc.targetStationKey)
            : null;
          if (!st || !state.isOperational(st)) {
            if (npc.targetStationKey)
              state.occupiedStations.delete(npc.targetStationKey);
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
            const seat = state.localToStationWorld(
              st.gx,
              st.gz,
              rot,
              -0.1,
              0.38,
            );
            npc.floor = st.floor ?? 0;
            npc.x = seat.x;
            npc.y = npc.floor * state.floorHeight;
            npc.z = seat.z;
            npc.rotY = Math.PI + rot * (Math.PI / 2);
            npc.state = "PLAYING";

            if (npc.targetStationKey) {
              const session = state.occupiedStations.get(npc.targetStationKey);
              if (session) session.isSeated = true;
            }
            state.notify();
          }
          break;
        }

        case "PLAYING": {
          const animSpeed =
            npc.screenActivity === "thesis" || npc.screenActivity === "coding"
              ? 16
              : 9;
          npc.walkPhase += delta * animSpeed;
          npc.timer -= delta;

          if (npc.targetStationKey) {
            const session = state.occupiedStations.get(npc.targetStationKey);
            if (session) session.remaining = Math.max(0, Math.ceil(npc.timer));
          }

          if (npc.timer <= 0) {
            const finishedStationKey = npc.targetStationKey ?? undefined;
            if (npc.targetStationKey) {
              state.occupiedStations.delete(npc.targetStationKey);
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
        other.state === "PLAYING"
      )
        continue;
      const ox = npc.x - other.x;
      const oz = npc.z - other.z;
      const d = Math.hypot(ox, oz);
      if (d > 0.001 && d < 0.56) {
        const push = ((0.56 - d) / 0.56) * 1.15 * delta;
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
