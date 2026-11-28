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

  private buildBlockedMap(
    floor: number,
    state: GameState,
    ignoreStationKey?: string,
  ): Uint8Array {
    const blocked = new Uint8Array(this.navWidth * this.navHeight);

    const setBlock = (nx: number, nz: number) => {
      if (nx >= 0 && nx < this.navWidth && nz >= 0 && nz < this.navHeight) {
        blocked[nz * this.navWidth + nx] = 1;
      }
    };

    if (floor === 0) {
      // 1. Blokir ruko tetangga kiri & kanan untuk area indoor (z < 7 -> nz < 14)
      for (let nz = 0; nz < 14; nz++) {
        for (let nx = 0; nx < 6; nx++) setBlock(nx, nz);
        for (let nx = 14; nx < 20; nx++) setBlock(nx, nz);
      }

      // 2. Blokir dinding depan warnet (z = 7 -> nz = 14) kecuali celah pintu bersih (nx = 10..11)
      for (let nx = 6; nx < 14; nx++) {
        if (nx === 10 || nx === 11) continue;
        setBlock(nx, 14);
      }

      // 3. Blokir jalan aspal raya (z >= 11.8 -> nz >= 18)
      for (let nz = 18; nz < this.navHeight; nz++) {
        for (let nx = 0; nx < this.navWidth; nx++) setBlock(nx, nz);
      }

      // 4. Blokir pilar teras & properti trotoar
      setBlock(6, 15);
      setBlock(14, 15);
      setBlock(12, 16); // Tong sampah dekat pintu
      for (const nx of [2, 3, 6, 7, 8, 12, 13, 16, 17]) {
        setBlock(nx, 17);
      }

      // 5. Blokir badan tangga & dinding pembatas tangga di Lantai 1
      for (let nz = 0; nz <= 5; nz++) {
        setBlock(6, nz);
        setBlock(7, nz);
      }

      // 6. Blokir penuh Meja OP Bentuk L
      for (let nz = 11; nz <= 13; nz++) {
        for (let nx = 6; nx <= 8; nx++) {
          setBlock(nx, nz);
        }
      }
    } else {
      // Lantai 2: Hanya area indoor ruko utama
      for (let nz = 0; nz < this.navHeight; nz++) {
        for (let nx = 0; nx < this.navWidth; nx++) {
          if (nx < 6 || nx >= 14 || nz >= 14) setBlock(nx, nz);
        }
      }

      // Blokir lubang tangga & pagar pengaman
      for (let nz = 2; nz <= 6; nz++) {
        setBlock(6, nz);
        setBlock(7, nz);
      }
    }

    // 7. Blokir setup PC (meja + kursi) agar NPC tidak menerobos kursi pelanggan lain
    state.stations.forEach((st, key) => {
      if ((st.floor ?? 0) !== floor) return;
      if (!st.parts.desk && !st.parts.chair) return;

      const baseX = 6 + st.gx * 2;
      const baseZ = st.gz * 2;
      const rot = st.rot ?? 0;

      // Untuk station tujuan NPC saat ini, blokir mejanya saja agar kursinya bisa diduduki
      if (key === ignoreStationKey) {
        if (!st.parts.desk) return;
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
        return;
      }

      // Untuk station lain, blokir penuh 2x2 sub-sel (meja + kursi)
      setBlock(baseX, baseZ);
      setBlock(baseX + 1, baseZ);
      setBlock(baseX, baseZ + 1);
      setBlock(baseX + 1, baseZ + 1);
    });

    return blocked;
  }

  private hasLineOfSight(
    a: Vec2Point,
    b: Vec2Point,
    blocked: Uint8Array,
  ): boolean {
    const dist = Math.hypot(b.x - a.x, b.z - a.z);
    if (dist < 0.2) return true;

    const steps = Math.ceil(dist / 0.2);
    const clearance = 0.26;

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = a.x + (b.x - a.x) * t;
      const pz = a.z + (b.z - a.z) * t;

      if (
        Math.hypot(px - a.x, pz - a.z) < 0.42 ||
        Math.hypot(px - b.x, pz - b.z) < 0.42
      ) {
        continue;
      }

      // Cek tabrakan garis lurus terhadap daun pintu yang terbuka (x: 1.56..2.02, z: 6.88..8.36)
      if (
        px > 1.56 - clearance &&
        px < 2.02 + clearance &&
        pz > 6.88 &&
        pz < 8.36
      ) {
        return false;
      }

      for (const ox of [-clearance, 0, clearance]) {
        for (const oz of [-clearance, 0, clearance]) {
          const { nx, nz } = this.worldToNav(px + ox, pz + oz);
          if (blocked[nz * this.navWidth + nx] === 1) {
            return false;
          }
        }
      }
    }
    return true;
  }

  private smoothPath(
    start: Vec2Point,
    rawPoints: Vec2Point[],
    blocked: Uint8Array,
  ): Vec2Point[] {
    if (rawPoints.length <= 1) return rawPoints;

    const smoothed: Vec2Point[] = [];
    let anchor: Vec2Point = start;
    let idx = 0;

    while (idx < rawPoints.length) {
      let furthest = idx;
      for (let j = rawPoints.length - 1; j > idx; j--) {
        if (this.hasLineOfSight(anchor, rawPoints[j], blocked)) {
          furthest = j;
          break;
        }
      }

      const chosen = { ...rawPoints[furthest] };
      if (furthest < rawPoints.length - 1) {
        const jitterX = (Math.random() - 0.5) * 0.24;
        const jitterZ = (Math.random() - 0.5) * 0.24;
        const candidate = { x: chosen.x + jitterX, z: chosen.z + jitterZ };
        const { nx, nz } = this.worldToNav(candidate.x, candidate.z);
        if (
          blocked[nz * this.navWidth + nx] === 0 &&
          this.hasLineOfSight(anchor, candidate, blocked)
        ) {
          chosen.x = candidate.x;
          chosen.z = candidate.z;
        }
      }

      smoothed.push(chosen);
      anchor = chosen;
      idx = furthest + 1;
    }

    return smoothed;
  }

  private runAStarSingleSegment(
    floor: number,
    start: Vec2Point,
    goal: Vec2Point,
    state: GameState,
    ignoreStationKey?: string,
  ): Vec3Waypoint[] {
    const blocked = this.buildBlockedMap(floor, state, ignoreStationKey);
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
      [1, 1, Math.SQRT2],
      [1, -1, Math.SQRT2],
      [-1, 1, Math.SQRT2],
      [-1, -1, Math.SQRT2],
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
        const rawPoints: Vec2Point[] = [];
        let curr: NodeRecord | null = current;
        while (curr && curr.parent) {
          rawPoints.push(this.navToWorld(curr.nx, curr.nz));
          curr = curr.parent;
        }
        rawPoints.reverse();
        if (rawPoints.length > 0) {
          rawPoints[rawPoints.length - 1] = { x: goal.x, z: goal.z };
        } else {
          rawPoints.push({ x: goal.x, z: goal.z });
        }

        const cleanPoints = this.smoothPath(start, rawPoints, blocked);
        return cleanPoints.map((pt) => ({ x: pt.x, y: floorY, z: pt.z }));
      }

      for (const [dx, dz, cost] of dirs) {
        const nx = current.nx + dx;
        const nz = current.nz + dz;
        if (nx < 0 || nx >= this.navWidth || nz < 0 || nz >= this.navHeight)
          continue;

        const nIdx = nz * this.navWidth + nx;
        if (closed[nIdx] || blocked[nIdx]) continue;

        if (dx !== 0 && dz !== 0) {
          const side1 = blocked[current.nz * this.navWidth + (current.nx + dx)];
          const side2 = blocked[(current.nz + dz) * this.navWidth + current.nx];
          if (side1 === 1 || side2 === 1) continue;
        }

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

  public findFloorPath(
    floor: number,
    start: Vec2Point,
    goal: Vec2Point,
    state: GameState,
    ignoreStationKey?: string,
  ): Vec3Waypoint[] {
    // Jika melintasi batas pintu Lantai 1 (z = 7.0), wajib lewat titik tengah celah bersih (x = 1.01)
    if (floor === 0) {
      const startInside = start.z < 7.0;
      const goalInside = goal.z < 7.0;
      if (startInside !== goalInside) {
        const doorCenter: Vec2Point = { x: 1.01, z: startInside ? 6.55 : 7.55 };
        const doorExit: Vec2Point = { x: 1.01, z: startInside ? 7.55 : 6.55 };
        const part1 = this.runAStarSingleSegment(
          0,
          start,
          doorCenter,
          state,
          ignoreStationKey,
        );
        const part2 = this.runAStarSingleSegment(
          0,
          doorExit,
          goal,
          state,
          ignoreStationKey,
        );
        return [...part1, { x: doorExit.x, y: 0, z: doorExit.z }, ...part2];
      }
    }

    return this.runAStarSingleSegment(
      floor,
      start,
      goal,
      state,
      ignoreStationKey,
    );
  }

  public findMultiFloorPath(
    start: { floor: number; x: number; z: number },
    goal: { floor: number; x: number; z: number },
    state: GameState,
    ignoreStationKey?: string,
  ): Vec3Waypoint[] {
    if (start.floor === goal.floor) {
      return this.findFloorPath(
        start.floor,
        { x: start.x, z: start.z },
        { x: goal.x, z: goal.z },
        state,
        ignoreStationKey,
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
      const leg2 = this.findFloorPath(
        1,
        topEntry,
        goal,
        state,
        ignoreStationKey,
      );
      return [...leg1, ...stairClimb, ...leg2];
    } else {
      const leg1 = this.findFloorPath(
        1,
        start,
        topEntry,
        state,
        ignoreStationKey,
      );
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
