import { GameState } from "./GameState";

export interface Vec2Point {
  x: number;
  z: number;
}

export interface Vec3Waypoint {
  x: number;
  y: number;
  z: number;
}

interface NodeRecord {
  nx: number;
  nz: number;
  g: number;
  f: number;
  parent: NodeRecord | null;
}

export class Pathfinder {
  // Coverage dunia: x = -10 .. +10 (20 sel), z = -7 .. +12 (19 sel), masing-masing 1x1 meter
  private readonly navWidth = 20;
  private readonly navHeight = 19;
  private readonly offsetX = 10;
  private readonly offsetZ = 7;

  public worldToNav(x: number, z: number): { nx: number; nz: number } {
    const nx = Math.max(
      0,
      Math.min(this.navWidth - 1, Math.floor(x + this.offsetX)),
    );
    const nz = Math.max(
      0,
      Math.min(this.navHeight - 1, Math.floor(z + this.offsetZ)),
    );
    return { nx, nz };
  }

  public navToWorld(nx: number, nz: number): Vec2Point {
    return {
      x: -this.offsetX + 0.5 + nx,
      z: -this.offsetZ + 0.5 + nz,
    };
  }

  public isCellBlocked(
    floor: number,
    nx: number,
    nz: number,
    state: GameState,
  ): boolean {
    if (nx < 0 || nx >= this.navWidth || nz < 0 || nz >= this.navHeight)
      return true;
    const blocked = this.buildBlockedMap(floor, state);
    return blocked[nz * this.navWidth + nx] === 1;
  }

  private buildBlockedMap(floor: number, state: GameState): Uint8Array {
    const blocked = new Uint8Array(this.navWidth * this.navHeight);

    const setBlock = (nx: number, nz: number) => {
      if (nx >= 0 && nx < this.navWidth && nz >= 0 && nz < this.navHeight) {
        blocked[nz * this.navWidth + nx] = 1;
      }
    };

    if (floor === 0) {
      // 1. Blokir bangunan ruko tetangga kiri (x < -4 -> nx < 6) & kanan (x >= 4 -> nx >= 14) untuk z < 7 (nz < 14)
      for (let nz = 0; nz < 14; nz++) {
        for (let nx = 0; nx < 6; nx++) setBlock(nx, nz);
        for (let nx = 14; nx < 20; nx++) setBlock(nx, nz);
      }

      // 2. Blokir dinding depan warnet (z = 7 -> nz = 14) kecuali pintu masuk (x: +0.4..+2.0 -> nx: 10..11)
      for (let nx = 6; nx < 14; nx++) {
        if (nx === 10 || nx === 11) continue;
        setBlock(nx, 14);
      }

      // 3. Blokir jalan aspal raya (z >= 11.8 -> nz >= 18) agar NPC tetap di trotoar & teras
      for (let nz = 18; nz < this.navHeight; nz++) {
        for (let nx = 0; nx < this.navWidth; nx++) setBlock(nx, nz);
      }

      // 4. Blokir pilar teras & properti trotoar
      setBlock(6, 15);
      setBlock(14, 15);
      setBlock(12, 16); // Tong sampah dekat pintu (x = 2.4, z = 9.0)
      for (const nx of [2, 3, 6, 7, 8, 12, 13, 16, 17]) {
        setBlock(nx, 17);
      }

      // 5. Blokir badan tangga & dinding pembatas tangga di Lantai 1 (x: -4..-2.45, z: -7..-1 -> nx 6..7, nz 0..5)
      for (let nz = 0; nz <= 5; nz++) {
        setBlock(6, nz);
        setBlock(7, nz);
      }

      // 6. Blokir penuh Meja OP Bentuk L (x: -3.70..-1.50, z: 4.85..6.65 -> nx 6..8, nz 11..13)
      for (let nz = 11; nz <= 13; nz++) {
        for (let nx = 6; nx <= 8; nx++) {
          setBlock(nx, nz);
        }
      }
    } else {
      // Lantai 2: Hanya area indoor ruko utama (x: -4..+4 -> nx 6..13, z: -7..+7 -> nz 0..13)
      for (let nz = 0; nz < this.navHeight; nz++) {
        for (let nx = 0; nx < this.navWidth; nx++) {
          if (nx < 6 || nx >= 14 || nz >= 14) setBlock(nx, nz);
        }
      }

      // Blokir lubang tangga & pagar pengaman (x: -4..-2.45, z: -5.2..-0.8 -> nx 6..7, nz 2..6)
      for (let nz = 2; nz <= 6; nz++) {
        setBlock(6, nz);
        setBlock(7, nz);
      }
    }

    // 7. Blokir 2 sub-sel meja PC di lantai bersangkutan (offset indoor x = +6)
    state.stations.forEach((st) => {
      if ((st.floor ?? 0) !== floor || !st.parts.desk) return;
      const baseX = 6 + st.gx * 2;
      const baseZ = st.gz * 2;
      const rot = st.rot ?? 0;

      if (rot === 0) {
        setBlock(baseX, baseZ);
        setBlock(baseX + 1, baseZ);
      } else if (rot === 1) {
        setBlock(baseX, baseZ);
        setBlock(baseX, baseZ + 1);
      } else if (rot === 2) {
        setBlock(baseX, baseZ + 1);
        setBlock(baseX + 1, baseZ + 1);
      } else {
        setBlock(baseX + 1, baseZ);
        setBlock(baseX + 1, baseZ + 1);
      }
    });

    return blocked;
  }

  public findFloorPath(
    floor: number,
    start: Vec2Point,
    goal: Vec2Point,
    state: GameState,
  ): Vec3Waypoint[] {
    const blocked = this.buildBlockedMap(floor, state);
    const s = this.worldToNav(start.x, start.z);
    const g = this.worldToNav(goal.x, goal.z);

    blocked[s.nz * this.navWidth + s.nx] = 0;
    blocked[g.nz * this.navWidth + g.nx] = 0;

    const floorY = floor * state.floorHeight;
    const open: NodeRecord[] = [
      {
        nx: s.nx,
        nz: s.nz,
        g: 0,
        f: Math.hypot(g.nx - s.nx, g.nz - s.nz),
        parent: null,
      },
    ];
    const closed = new Uint8Array(this.navWidth * this.navHeight);

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
    ];

    while (open.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }

      const current = open.splice(bestIdx, 1)[0];
      const flatIdx = current.nz * this.navWidth + current.nx;
      if (closed[flatIdx]) continue;
      closed[flatIdx] = 1;

      if (current.nx === g.nx && current.nz === g.nz) {
        const waypoints: Vec3Waypoint[] = [];
        let curr: NodeRecord | null = current;
        while (curr && curr.parent) {
          const p = this.navToWorld(curr.nx, curr.nz);
          waypoints.push({ x: p.x, y: floorY, z: p.z });
          curr = curr.parent;
        }
        waypoints.reverse();
        if (waypoints.length > 0) {
          waypoints[waypoints.length - 1] = {
            x: goal.x,
            y: floorY,
            z: goal.z,
          };
        } else {
          waypoints.push({ x: goal.x, y: floorY, z: goal.z });
        }
        return waypoints;
      }

      for (const [dx, dz, cost] of dirs) {
        const nx = current.nx + dx;
        const nz = current.nz + dz;
        if (nx < 0 || nx >= this.navWidth || nz < 0 || nz >= this.navHeight)
          continue;

        const nIdx = nz * this.navWidth + nx;
        if (closed[nIdx] || blocked[nIdx]) continue;

        const ng = current.g + cost;
        const h = Math.hypot(g.nx - nx, g.nz - nz);
        open.push({
          nx,
          nz,
          g: ng,
          f: ng + h,
          parent: current,
        });
      }
    }

    return [{ x: goal.x, y: floorY, z: goal.z }];
  }

  public findMultiFloorPath(
    start: { floor: number; x: number; z: number },
    goal: { floor: number; x: number; z: number },
    state: GameState,
  ): Vec3Waypoint[] {
    if (start.floor === goal.floor) {
      return this.findFloorPath(
        start.floor,
        { x: start.x, z: start.z },
        { x: goal.x, z: goal.z },
        state,
      );
    }

    const h = state.floorHeight;
    const stairFoot = { x: -3.2, z: -0.45 };
    const topEntry = { x: -1.75, z: -5.9 };

    if (start.floor === 0 && goal.floor === 1) {
      const leg1 = this.findFloorPath(0, start, stairFoot, state);
      const stairClimb: Vec3Waypoint[] = [
        { x: -3.2, y: 0, z: -1.0 },
        { x: -3.2, y: h * 0.5, z: -3.1 },
        { x: -3.2, y: h, z: -5.2 },
        { x: -3.2, y: h, z: -5.9 },
        { x: topEntry.x, y: h, z: topEntry.z },
      ];
      const leg2 = this.findFloorPath(1, topEntry, goal, state);
      return [...leg1, ...stairClimb, ...leg2];
    } else {
      const leg1 = this.findFloorPath(1, start, topEntry, state);
      const stairDescend: Vec3Waypoint[] = [
        { x: -3.2, y: h, z: -5.9 },
        { x: -3.2, y: h, z: -5.2 },
        { x: -3.2, y: h * 0.5, z: -3.1 },
        { x: -3.2, y: 0, z: -1.0 },
        { x: stairFoot.x, y: 0, z: stairFoot.z },
      ];
      const leg2 = this.findFloorPath(0, stairFoot, goal, state);
      return [...leg1, ...stairDescend, ...leg2];
    }
  }
}
