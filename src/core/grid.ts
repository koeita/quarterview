import { GRID_SIZE, ROAD_ROW_Z } from './definitions';
import type { TileData } from './types';

export function createInitialGrid(): TileData[][] {
  const grid: TileData[][] = [];
  for (let z = 0; z < GRID_SIZE; z++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({
        x,
        z,
        isRoad: z === ROAD_ROW_Z,
        dayBuilding: null,
        nightOverlay: null,
      });
    }
    grid.push(row);
  }
  return grid;
}

export function isInBounds(x: number, z: number): boolean {
  return x >= 0 && x < GRID_SIZE && z >= 0 && z < GRID_SIZE;
}

const ORTHOGONAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export function getOrthogonalNeighbors(grid: TileData[][], x: number, z: number): TileData[] {
  const result: TileData[] = [];
  for (const [dx, dz] of ORTHOGONAL_DIRS) {
    const nx = x + dx;
    const nz = z + dz;
    if (isInBounds(nx, nz)) {
      result.push(grid[nz][nx]);
    }
  }
  return result;
}

export function getOrthogonalCoords(x: number, z: number): Array<{ x: number; z: number }> {
  const result: Array<{ x: number; z: number }> = [];
  for (const [dx, dz] of ORTHOGONAL_DIRS) {
    const nx = x + dx;
    const nz = z + dz;
    if (isInBounds(nx, nz)) {
      result.push({ x: nx, z: nz });
    }
  }
  return result;
}
