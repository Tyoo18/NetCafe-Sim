import { GameState, type ScreenActivityType } from "./GameState";
import { Pathfinder, type Vec2Point } from "./Pathfinder";

export type NPCActivity =
  | "WALKING_TO_PC"
  | "PLAYING"
  | "WALKING_TO_CASHIER"
  | "PAYING"
  | "LEAVING";

export interface CustomerNPC {
  id: string;
  x: number;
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
  path: Vec2Point[];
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
  public readonly maxCustomers = 35;
  public customers: CustomerNPC[] = [];

  private pathfinder = new Pathfinder();
  private spawnCooldown = 2.0;

  // Ujung kiri & kanan trotoar deretan ruko sebagai titik masuk/keluar jalanan
  private readonly streetEndpoints: Vec2Point[] = [
    { x: -17.5, z: 13.8 },
    { x: 17.5, z: 13.8 },
  ];

  // Titik berhenti bayar tepat di sisi luar Sayap L Kasir (x = -1.40)
  private readonly cashierSlots: Vec2Point[] = [
    { x: -0.82, z: 9.25 },
    { x: -0.82, z: 8.45 },
    { x: -0.82, z: 7.65 },
    { x: -0.15, z: 8.85 },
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
      if (this.pathfinder.isCellBlocked(nav.nx, nav.nz, state)) continue;

      const occupied = this.customers.some(
        (c) =>
          (c.state === "WALKING_TO_CASHIER" || c.state === "PAYING") &&
          Math.hypot(c.x - slot.x, c.z - slot.z) < 0.55,
      );
      if (!occupied) return slot;
    }
    return { x: -0.82, z: 9.25 };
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

    const stationKey = state.getKey(freeStation.gx, freeStation.gz);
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
    const seatTarget = state.localToStationWorld(
      freeStation.gx,
      freeStation.gz,
      freeStation.rot ?? 0,
      -0.1,
      0.38,
    );
    const path = this.pathfinder.findPath(spawnPos, seatTarget, state);

    this.customers.push({
      id,
      x: spawnPos.x,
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
            npc.path = this.pathfinder.findPath(
              { x: npc.x, z: npc.z },
              this.pickStreetPoint(),
              state,
            );
            break;
          }

          const arrived = this.followPath(npc, delta, 2.35);
          if (arrived) {
            const rot = st.rot ?? 0;
            const seat = state.localToStationWorld(
              st.gx,
              st.gz,
              rot,
              -0.1,
              0.38,
            );
            npc.x = seat.x;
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
            if (npc.targetStationKey) {
              state.occupiedStations.delete(npc.targetStationKey);
              npc.targetStationKey = null;
              state.notify();
            }
            npc.state = "WALKING_TO_CASHIER";
            const spot = this.pickCashierSpot(state);
            npc.path = this.pathfinder.findPath(
              { x: npc.x, z: npc.z },
              spot,
              state,
            );
          }
          break;
        }

        case "WALKING_TO_CASHIER": {
          const arrived = this.followPath(npc, delta, 2.35);
          if (arrived) {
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
            npc.path = this.pathfinder.findPath(
              { x: npc.x, z: npc.z },
              this.pickStreetPoint(),
              state,
            );
          }
          break;
        }

        case "LEAVING": {
          const arrived = this.followPath(npc, delta, 2.45);
          if (arrived) {
            this.customers.splice(i, 1);
            state.notify();
          }
          break;
        }
      }
    }
  }

  private followPath(npc: CustomerNPC, delta: number, speed: number): boolean {
    if (npc.path.length === 0) return true;

    const target = npc.path[0];
    const dx = target.x - npc.x;
    const dz = target.z - npc.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.08) {
      npc.x = target.x;
      npc.z = target.z;
      npc.path.shift();
      return npc.path.length === 0;
    }

    const step = Math.min(dist, speed * delta);
    npc.x += (dx / dist) * step;
    npc.z += (dz / dist) * step;
    npc.rotY = Math.atan2(dx, dz);
    npc.walkPhase += delta * 9;
    return false;
  }
}
