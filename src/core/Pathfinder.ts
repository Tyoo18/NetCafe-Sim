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
  private readonly subGridSize = 20;

  public worldToNav(x: number, z: number): { nx: number; nz: number } {
    const nx = Math.max(0, Math.min(this.subGridSize - 1, Math.floor(x + 10)));
    const nz = Math.max(0, Math.min(this.subGridSize - 1, Math.floor(z + 10)));
    return { nx, nz };
  }

  public navToWorld(nx: number, nz: number): Vec2Point {
    return {
      x: -9.5 + nx,
      z: -9.5 + nz,
    };
  }

  public isCellBlocked(nx: number, nz: number, state: GameState): boolean {
    if (nx < 0 || nx >= this.subGridSize || nz < 0 || nz >= this.subGridSize)
      return true;
    const blocked = this.buildBlockedMap(state);
    return blocked[nz * this.subGridSize + nx] === 1;
  }

  private buildBlockedMap(state: GameState): Uint8Array {
    const blocked = new Uint8Array(this.subGridSize * this.subGridSize);

    // 1. Blokir 2 sub-sel bagian meja tiap station sesuai arah rotasi
    state.stations.forEach((st) => {
      if (!st.parts.desk) return;
      const baseX = st.gx * 2;
      const baseZ = st.gz * 2;
      const rot = st.rot ?? 0;

      if (rot === 0) {
        blocked[baseZ * this.subGridSize + baseX] = 1;
        blocked[baseZ * this.subGridSize + (baseX + 1)] = 1;
      } else if (rot === 1) {
        blocked[baseZ * this.subGridSize + baseX] = 1;
        blocked[(baseZ + 1) * this.subGridSize + baseX] = 1;
      } else if (rot === 2) {
        blocked[(baseZ + 1) * this.subGridSize + baseX] = 1;
        blocked[(baseZ + 1) * this.subGridSize + (baseX + 1)] = 1;
      } else {
        blocked[baseZ * this.subGridSize + (baseX + 1)] = 1;
        blocked[(baseZ + 1) * this.subGridSize + (baseX + 1)] = 1;
      }
    });

    // 2. Blokir penuh Meja OP Bentuk L Booth (x: -3.70..-1.40, z: 8.10..9.92) -> nx 6..8, nz 18..19
    for (let nz = 18; nz <= 19; nz++) {
      for (let nx = 6; nx <= 8; nx++) {
        blocked[nz * this.subGridSize + nx] = 1;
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

    blocked[s.nz * this.subGridSize + s.nx] = 0;
    blocked[g.nz * this.subGridSize + g.nx] = 0;

    const open: NodeRecord[] = [
      {
        nx: s.nx,
        nz: s.nz,
        g: 0,
        f: Math.hypot(g.nx - s.nx, g.nz - s.nz),
        parent: null,
      },
    ];
    const closed = new Uint8Array(this.subGridSize * this.subGridSize);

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
      const flatIdx = current.nz * this.subGridSize + current.nx;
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
        if (
          nx < 0 ||
          nx >= this.subGridSize ||
          nz < 0 ||
          nz >= this.subGridSize
        )
          continue;

        const nIdx = nz * this.subGridSize + nx;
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
