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
  private readonly navWidth = 28; // x: -14 .. +14
  private readonly navHeight = 19; // z: -7 .. +12
  private readonly offsetX = 14;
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
      // 1. Blokir area belakang & tembok pemisah antar ruko di indoor (z < 7 -> nz < 14)
      for (let nz = 0; nz < 14; nz++) {
        // Dinding luar kiri (x < -12 -> nx < 2) & kanan (x >= 12 -> nx >= 26)
        for (let nx = 0; nx < 2; nx++) setBlock(nx, nz);
        for (let nx = 26; nx < this.navWidth; nx++) setBlock(nx, nz);
        // Dinding pembatas antar ruko (x = -4 -> nx = 9..10, x = +4 -> nx = 17..18)
        setBlock(10, nz);
        setBlock(17, nz);
      }

      // Bagian belakang Coffee Shop & Fast Food (z <= 0.6 -> nz <= 7)
      for (let nz = 0; nz <= 7; nz++) {
        for (let nx = 2; nx <= 9; nx++) setBlock(nx, nz);
        for (let nx = 18; nx <= 25; nx++) setBlock(nx, nz);
      }

      // Bar Coffee Shop (x: -11.2..-7.2, z: 2.3..3.0 -> nx: 3..6, nz: 9)
      for (let nx = 3; nx <= 6; nx++) setBlock(nx, 9);
      // Meja indoor Coffee Shop
      setBlock(3, 11);
      setBlock(6, 12);

      // Counter Fast Food (x: 6.8..11.2, z: 2.1..2.9 -> nx: 21..24, nz: 9)
      for (let nx = 21; nx <= 24; nx++) setBlock(nx, 9);
      // Meja indoor Fast Food
      setBlock(23, 11);
      setBlock(21, 12);

      // 2. Blokir dinding depan 3 ruko (z = 7 -> nz = 14) kecuali 3 celah pintu masuk:
      // Coffee Shop (x: -7..-5 -> nx: 7..8), NetCafe (x: 0..2 -> nx: 14..15), Fast Food (x: 5..7 -> nx: 19..20)
      for (let nx = 2; nx < 26; nx++) {
        if (
          nx === 7 ||
          nx === 8 ||
          nx === 14 ||
          nx === 15 ||
          nx === 19 ||
          nx === 20
        ) {
          continue;
        }
        setBlock(nx, 14);
      }

      // 3. Blokir jalan aspal raya (z >= 11.8 -> nz >= 18)
      for (let nz = 18; nz < this.navHeight; nz++) {
        for (let nx = 0; nx < this.navWidth; nx++) setBlock(nx, nz);
      }

      // 4. Blokir pilar teras & meja bistro teras (trotoar nz = 16..17 tetap plong 100%)
      setBlock(2, 15);
      setBlock(4, 15); // Meja teras Coffee Shop (-9.6, 8.05)
      setBlock(10, 15);
      setBlock(17, 15);
      setBlock(25, 15);

      // 5. Blokir badan tangga & dinding pembatas tangga di Lantai 1 TYOS.NET
      for (let nz = 0; nz <= 5; nz++) {
        setBlock(10, nz);
        setBlock(11, nz);
      }

      // 6. Blokir penuh Meja OP Bentuk L di TYOS.NET
      for (let nz = 11; nz <= 13; nz++) {
        for (let nx = 10; nx <= 12; nx++) {
          setBlock(nx, nz);
        }
      }
    } else {
      // Lantai 2: Hanya area indoor ruko utama TYOS.NET (x: -4..+4 -> nx: 10..17)
      for (let nz = 0; nz < this.navHeight; nz++) {
        for (let nx = 0; nx < this.navWidth; nx++) {
          if (nx < 10 || nx >= 18 || nz >= 14) setBlock(nx, nz);
        }
      }

      // Blokir lubang tangga & pagar pengaman
      for (let nz = 2; nz <= 6; nz++) {
        setBlock(10, nz);
        setBlock(11, nz);
      }
    }

    // 7. Blokir setup PC, Console & Mesin Arcade sesuai footprint sub-grid 0.5m
    state.stations.forEach((st, key) => {
      if ((st.floor ?? 0) !== floor) return;
      const hasSolid =
        st.parts.desk ||
        st.parts.chair ||
        st.parts.tv_stand ||
        st.parts.sofa ||
        st.parts.arcade;
      if (!hasSolid) return;

      const fp = st.footprint ?? { w: 3, d: 4 };
      const halfW = (fp.w * state.cellSize) / 2;
      const halfD = (fp.d * state.cellSize) / 2;

      let minLz = -halfD + 0.2;
      let maxLz = halfD - 0.2;

      if (key === ignoreStationKey) {
        if (!st.parts.desk && !st.parts.tv_stand && !st.parts.arcade) return;
        maxLz =
          st.kind === "arcade" ? 0.05 : st.kind === "console" ? -0.35 : -0.15;
      } else if (st.kind === "arcade") {
        maxLz = 0.12;
      }

      const marginX = 0.22;
      for (
        let lx = -halfW + marginX;
        lx <= halfW - marginX + 0.01;
        lx += 0.45
      ) {
        for (let lz = minLz; lz <= maxLz + 0.01; lz += 0.45) {
          const wp = state.localToStationWorld(st, lx, lz);
          const { nx, nz } = this.worldToNav(wp.x, wp.z);
          setBlock(nx, nz);
        }
      }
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

      // Cek tabrakan terhadap daun pintu terbuka pada 3 ruko
      if (pz > 6.88 && pz < 8.42) {
        if (px > -5.56 - clearance && px < -5.04 + clearance) return false;
        if (px > 1.56 - clearance && px < 2.02 + clearance) return false;
        if (px > 6.44 - clearance && px < 6.96 + clearance) return false;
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
        const jitterX = (Math.random() - 0.5) * 0.22;
        const jitterZ = (Math.random() - 0.5) * 0.22;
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
    if (floor === 0) {
      const startInside = start.z < 7.0;
      const goalInside = goal.z < 7.0;
      if (startInside !== goalInside) {
        const indoorX = startInside ? start.x : goal.x;
        let doorX = 1.01; // Pintu TYOS.NET
        if (indoorX < -4.0)
          doorX = -6.0; // Pintu Coffee Shop
        else if (indoorX > 4.0) doorX = 6.0; // Pintu Fast Food

        const doorCenter: Vec2Point = {
          x: doorX,
          z: startInside ? 6.5 : 7.6,
        };
        const doorExit: Vec2Point = {
          x: doorX,
          z: startInside ? 7.6 : 6.5,
        };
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
