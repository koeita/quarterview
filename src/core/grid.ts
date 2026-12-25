import { GRID_SIZE, ROAD_ROW_Z } from './definitions';
import type { NaturePropType, TileData } from './types';

function pickInitialNatureProp(x: number, z: number): NaturePropType {
  if (z === ROAD_ROW_Z) return 'none';
  const distX = Math.abs(x - 3);
  const distZ = Math.abs(z - 3);
  if (distX <= 1 && distZ <= 1) return 'none';

  const symX = Math.min(x, GRID_SIZE - 1 - x);
  const symZ = Math.min(z, GRID_SIZE - 1 - z);

  if (symX === 0 && symZ === 0) return 'pine';
  if (symX === 1 && symZ === 0) return 'bamboo';
  if (symX === 0 && symZ === 1) return 'rock';
  if (symX === 2 && symZ === 0) return 'pine';
  return 'none';
}

export function createInitialGrid(): TileData[][] {
  const grid: TileData[][] = [];
  for (let z = 0; z < GRID_SIZE; z++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({
        x,
        z,
        isRoad: z === ROAD_ROW_Z,
        natureProp: pickInitialNatureProp(x, z),
        decor: null,
        dayBuilding: null,
        level: 1,
        nightOverlay: null,
      });
    }
    grid.push(row);
  }
  return grid;
}

export function isPathLike(tile: TileData): boolean {
  return tile.isRoad || tile.decor === 'path';
}

export function cloneGrid(grid: TileData[][]): TileData[][] {
  return grid.map((row) => row.map((tile) => ({ ...tile })));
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

const SURROUNDING_8_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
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

export function getSurrounding8Neighbors(grid: TileData[][], x: number, z: number): TileData[] {
  const result: TileData[] = [];
  for (const [dx, dz] of SURROUNDING_8_DIRS) {
    const nx = x + dx;
    const nz = z + dz;
    if (isInBounds(nx, nz)) {
      result.push(grid[nz][nx]);
    }
  }
  return result;
}

export function getSurrounding8Coords(x: number, z: number): Array<{ x: number; z: number }> {
  const result: Array<{ x: number; z: number }> = [];
  for (const [dx, dz] of SURROUNDING_8_DIRS) {
    const nx = x + dx;
    const nz = z + dz;
    if (isInBounds(nx, nz)) {
      result.push({ x: nx, z: nz });
    }
  }
  return result;
}
