import { DAY_BUILDINGS, GRID_SIZE, NIGHT_OVERLAYS } from './definitions';
import { getOrthogonalNeighbors } from './grid';
import type { DailyForecast, TileData, TileEvaluation } from './types';

export function evaluateBoard(grid: TileData[][]): DailyForecast {
  const tiles: TileEvaluation[][] = [];
  let totalZeni = 0;
  let totalYoka = 0;
  let totalPeaceDelta = 0;

  for (let z = 0; z < GRID_SIZE; z++) {
    const row: TileEvaluation[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const evalTile = evaluateTile(grid, grid[z][x]);
      row.push(evalTile);
      totalZeni += evalTile.zeniGain;
      totalYoka += evalTile.yokaGain;
      totalPeaceDelta += evalTile.peaceDelta;
    }
    tiles.push(row);
  }

  return {
    totalZeni,
    totalYoka,
    totalPeaceDelta,
    tiles,
  };
}

function evaluateTile(grid: TileData[][], tile: TileData): TileEvaluation {
  const neighbors = getOrthogonalNeighbors(grid, tile.x, tile.z);
  const notes: string[] = [];

  // 賑わい計算（旅籠：自身+2 / 隣接+1、茶屋：自身+1）
  let bustle = 0;
  if (tile.dayBuilding === 'hatago') bustle += 2;
  if (tile.dayBuilding === 'chaya') bustle += 1;
  for (const n of neighbors) {
    if (n.dayBuilding === 'hatago') bustle += 1;
  }

  // 結界・蔵・化け狸の隣接数
  let wardCount = 0;
  let kuraCount = 0;
  let tanukiCount = 0;
  let adjacentHatago = 0;
  let adjacentRoad = false;
  let adjacentNightCount = 0;

  for (const n of neighbors) {
    if (n.dayBuilding === 'yashiro') wardCount++;
    if (n.dayBuilding === 'kura') kuraCount++;
    if (n.dayBuilding === 'hatago') adjacentHatago++;
    if (n.isRoad) adjacentRoad = true;
    if (n.nightOverlay !== null) adjacentNightCount++;
    if (n.nightOverlay === 'tanuki') tanukiCount++;
  }

  const isWarded = wardCount > 0;
  let zeniGain = 0;
  let yokaGain = 0;
  let peaceDelta = 0;

  // 昼の建物評価
  if (tile.dayBuilding) {
    const def = DAY_BUILDINGS[tile.dayBuilding];
    let zeni = def.baseZeni;

    if (tile.dayBuilding === 'hatago' && adjacentRoad) {
      zeni += 6;
      notes.push('街道沿いボーナス（銭+6）');
    }

    if (tile.dayBuilding === 'chaya') {
      if (adjacentHatago > 0) {
        const bonus = adjacentHatago * 5;
        zeni += bonus;
        notes.push(`隣接する旅籠×${adjacentHatago}（銭+${bonus}）`);
      }
      if (adjacentRoad) {
        zeni += 3;
        notes.push('街道沿いボーナス（銭+3）');
      }
    }

    // 狐の甘味処 × 茶屋の表裏シナジー
    if (tile.dayBuilding === 'chaya' && tile.nightOverlay === 'kitsune') {
      zeni += 10;
      notes.push('狐の甘味処シナジー（翌朝 銭+10）');
    }

    // 蔵による昼収益増幅（+30% / 蔵）
    if (kuraCount > 0 && zeni > 0) {
      const boosted = Math.round(zeni * (1 + 0.3 * kuraCount));
      notes.push(`隣接の蔵×${kuraCount}（銭+${boosted - zeni}）`);
      zeni = boosted;
    }

    zeniGain += zeni;

    if (def.basePeace > 0) {
      peaceDelta += def.basePeace;
      notes.push(`社の加護（平穏+${def.basePeace}）`);
    }
  }

  // 夜の裏営業評価
  if (tile.nightOverlay) {
    const oDef = NIGHT_OVERLAYS[tile.nightOverlay];
    let yoka = oDef.baseYoka;

    if (tile.nightOverlay === 'sakaba' && bustle > 0) {
      const bonus = bustle * 5;
      yoka += bonus;
      notes.push(`賑わい(${bustle})による集客（妖貨+${bonus}）`);
    }

    if (tile.nightOverlay === 'onibi' && adjacentNightCount > 0) {
      const bonus = adjacentNightCount * 10;
      yoka += bonus;
      notes.push(`裏営業連鎖×${adjacentNightCount}（妖貨+${bonus}）`);
    }

    // 旅籠を器にした場合のボーナス
    if (tile.dayBuilding === 'hatago') {
      const hatagoBonus = Math.max(3, Math.round(yoka * 0.2));
      yoka += hatagoBonus;
      notes.push(`旅籠の器ボーナス（妖貨+${hatagoBonus}）`);
    }

    // 蔵による裏収益増幅（+25% / 蔵）
    if (kuraCount > 0 && yoka > 0) {
      const boosted = Math.round(yoka * (1 + 0.25 * kuraCount));
      notes.push(`隣接の蔵×${kuraCount}（妖貨+${boosted - yoka}）`);
      yoka = boosted;
    }

    // 平穏度低下と結界／化け狸の影響
    let penalty = oDef.peacePenalty;

    if (isWarded) {
      yoka = Math.floor(yoka * 0.5);
      penalty = 0;
      notes.push('結界の抑圧（妖貨半減・平穏低下無効）');
    } else if (tanukiCount > 0 && penalty > 0) {
      const reductionRate = Math.min(0.75, 0.5 * tanukiCount);
      const reduced = Math.max(1, Math.round(penalty * (1 - reductionRate)));
      notes.push(`化け狸の隠れ蓑（平穏低下 -${penalty} → -${reduced}）`);
      penalty = reduced;
    }

    yokaGain += yoka;
    peaceDelta -= penalty;
  }

  return {
    x: tile.x,
    z: tile.z,
    bustle,
    isWarded,
    wardCount,
    kuraCount,
    tanukiCount,
    zeniGain,
    yokaGain,
    peaceDelta,
    notes,
  };
}
