import { GameState } from "./GameState";

export interface Vec2Point {
  x: number;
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
  // Coverage dunia: x = -20 .. +20 (40 sel), z = -10 .. +20 (30 sel), masing-masing 1x1 meter
  private readonly navWidth = 40;
  private readonly navHeight = 30;
  private readonly offsetX = 20;
  private readonly offsetZ = 10;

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

  public isCellBlocked(nx: number, nz: number, state: GameState): boolean {
    if (nx < 0 || nx >= this.navWidth || nz < 0 || nz >= this.navHeight)
      return true;
    const blocked = this.buildBlockedMap(state);
    return blocked[nz * this.navWidth + nx] === 1;
  }

  private buildBlockedMap(state: GameState): Uint8Array {
    const blocked = new Uint8Array(this.navWidth * this.navHeight);

    const setBlock = (nx: number, nz: number) => {
      if (nx >= 0 && nx < this.navWidth && nz >= 0 && nz < this.navHeight) {
        blocked[nz * this.navWidth + nx] = 1;
      }
    };

    // 1. Blokir bangunan ruko tetangga kiri (x < -10) dan kanan (x >= 10) untuk z < 11
    for (let nz = 0; nz <= 20; nz++) {
      for (let nx = 0; nx < 10; nx++) setBlock(nx, nz);
      for (let nx = 30; nx < 40; nx++) setBlock(nx, nz);
    }

    // 2. Blokir dinding depan warnet (z = 10 -> nz = 20) KECUALI lubang pintu masuk (x: 0..2 -> nx: 20..21)
    for (let nx = 10; nx < 30; nx++) {
      if (nx === 20 || nx === 21) continue;
      setBlock(nx, 20);
    }

    // 3. Blokir jalan aspal raya (z >= 15 -> nz >= 25) supaya NPC tetap di trotoar & teras
    for (let nz = 25; nz < this.navHeight; nz++) {
      for (let nx = 0; nx < this.navWidth; nx++) setBlock(nx, nz);
    }

    // 4. Blokir pilar teras ruko & properti outdoor (bangku, tong sampah, pot, bollard)
    setBlock(10, 22);
    setBlock(30, 22);
    setBlock(22, 22); // Tong sampah dekat pintu masuk (x = 2.15, z = 12.62)

    // Properti di sepanjang pinggir trotoar (z = 14.55 .. 14.95 -> nz = 24)
    const sidewalkBlockedNx = [
      6,
      7, // Bangku ruko kiri
      10, // Pot pohon kiri
      12, // Tong sampah kiri
      13,
      14,
      15, // Bangku depan warnet kiri
      18, // Bollard kiri pintu
      22, // Bollard kanan pintu
      24,
      25,
      26, // Bangku depan warnet kanan
      28, // Tong sampah kanan
      29, // Pot pohon kanan
      33,
      34, // Bangku ruko kanan
    ];
    for (const nx of sidewalkBlockedNx) {
      setBlock(nx, 24);
    }

    // 5. Blokir 2 sub-sel bagian meja tiap station PC di dalam warnet (offset indoor x = +10)
    state.stations.forEach((st) => {
      if (!st.parts.desk) return;
      const baseX = 10 + st.gx * 2;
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

    // 6. Blokir penuh Meja OP Bentuk L Booth (x: -3.70..-1.40, z: 8.10..9.92) -> nx 16..18, nz 18..19
    for (let nz = 18; nz <= 19; nz++) {
      for (let nx = 16; nx <= 18; nx++) {
        setBlock(nx, nz);
      }
    }

    return blocked;
  }

  public findPath(
    start: Vec2Point,
    goal: Vec2Point,
    state: GameState,
  ): Vec2Point[] {
    const blocked = this.buildBlockedMap(state);
    const s = this.worldToNav(start.x, start.z);
    const g = this.worldToNav(goal.x, goal.z);

    blocked[s.nz * this.navWidth + s.nx] = 0;
    blocked[g.nz * this.navWidth + g.nx] = 0;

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
        const waypoints: Vec2Point[] = [];
        let curr: NodeRecord | null = current;
        while (curr && curr.parent) {
          waypoints.push(this.navToWorld(curr.nx, curr.nz));
          curr = curr.parent;
        }
        waypoints.reverse();
        if (waypoints.length > 0) {
          waypoints[waypoints.length - 1] = { x: goal.x, z: goal.z };
        } else {
          waypoints.push({ x: goal.x, z: goal.z });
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

    return [{ x: goal.x, z: goal.z }];
  }
}
