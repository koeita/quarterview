import {
  DAY_BUILDINGS,
  GRID_SIZE,
  NIGHT_OVERLAYS,
  getCalendarEventForDay,
} from './definitions';
import { cloneGrid, getOrthogonalNeighbors } from './grid';
import type {
  CalendarEventDef,
  DailyForecast,
  GameState,
  TileData,
  TileEvaluation,
  ToolPreviewDelta,
} from './types';

export function evaluateBoard(grid: TileData[][], day: number): DailyForecast {
  const event = getCalendarEventForDay(day);
  const tiles: TileEvaluation[][] = [];
  let totalZeni = 0;
  let totalYoka = 0;
  let totalPeaceDelta = 0;
  let totalBustle = 0;

  for (let z = 0; z < GRID_SIZE; z++) {
    const row: TileEvaluation[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const evalTile = evaluateTile(grid, grid[z][x], event);
      row.push(evalTile);
      totalZeni += evalTile.zeniGain;
      totalYoka += evalTile.yokaGain;
      totalPeaceDelta += evalTile.peaceDelta;
      totalBustle += evalTile.bustle;
    }
    tiles.push(row);
  }

  return {
    totalZeni,
    totalYoka,
    totalPeaceDelta,
    totalBustle,
    event,
    tiles,
  };
}

function evaluateTile(grid: TileData[][], tile: TileData, event: CalendarEventDef): TileEvaluation {
  const neighbors = getOrthogonalNeighbors(grid, tile.x, tile.z);
  const notes: string[] = [];

  // 賑わい計算（旅籠Lv1:自身+2/周囲+1、大旅籠Lv2:自身+3/周囲+2、茶屋:自身+1）
  let bustle = 0;
  if (tile.dayBuilding === 'hatago') bustle += tile.level === 2 ? 3 : 2;
  if (tile.dayBuilding === 'chaya') bustle += tile.level === 2 ? 2 : 1;
  for (const n of neighbors) {
    if (n.dayBuilding === 'hatago') bustle += n.level === 2 ? 2 : 1;
  }

  let wardCount = 0;
  let hasStrongWard = false;
  let kuraBonusDay = 0;
  let kuraBonusNight = 0;
  let tanukiCount = 0;
  let adjacentHatago = 0;
  let adjacentRoad = false;
  let adjacentNightCount = 0;

  for (const n of neighbors) {
    if (n.dayBuilding === 'yashiro') {
      wardCount++;
      if (n.level === 2) hasStrongWard = true;
    }
    if (n.dayBuilding === 'kura') {
      kuraBonusDay += n.level === 2 ? 0.45 : 0.3;
      kuraBonusNight += n.level === 2 ? 0.4 : 0.25;
    }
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
    const isLv2 = tile.level === 2;
    let zeni = isLv2 ? def.lv2BaseZeni : def.baseZeni;

    if (tile.dayBuilding === 'hatago' && adjacentRoad) {
      const roadBonus = isLv2 ? 10 : 6;
      zeni += roadBonus;
      notes.push(`街道沿い（銭+${roadBonus}）`);
    }

    if (tile.dayBuilding === 'chaya') {
      if (adjacentHatago > 0) {
        const perHatago = isLv2 ? 8 : 5;
        const bonus = adjacentHatago * perHatago;
        zeni += bonus;
        notes.push(`隣接の旅籠×${adjacentHatago}（銭+${bonus}）`);
      }
      if (adjacentRoad) {
        const roadBonus = isLv2 ? 5 : 3;
        zeni += roadBonus;
        notes.push(`街道沿い（銭+${roadBonus}）`);
      }
    }

    if (tile.dayBuilding === 'chaya' && tile.nightOverlay === 'kitsune') {
      const synergy = isLv2 ? 14 : 10;
      zeni += synergy;
      notes.push(`狐の甘味処連携（翌朝 銭+${synergy}）`);
    }

    if (kuraBonusDay > 0 && zeni > 0) {
      const boosted = Math.round(zeni * (1 + kuraBonusDay));
      notes.push(`隣接の蔵増幅（銭+${boosted - zeni}）`);
      zeni = boosted;
    }

    if (event.dayZeniMultiplier !== 1 && zeni > 0) {
      const evZeni = Math.round(zeni * event.dayZeniMultiplier);
      notes.push(`${event.shortLabel}（×${event.dayZeniMultiplier}）`);
      zeni = evZeni;
    }

    zeniGain += zeni;

    const peaceBase = isLv2 ? def.lv2BasePeace : def.basePeace;
    if (peaceBase > 0) {
      peaceDelta += peaceBase;
      notes.push(`${isLv2 ? '大社' : '社'}の加護（平穏+${peaceBase}）`);
    }
  }

  // 夜の裏営業評価
  if (tile.nightOverlay) {
    const oDef = NIGHT_OVERLAYS[tile.nightOverlay];
    let yoka = oDef.baseYoka;

    if (tile.nightOverlay === 'sakaba' && bustle > 0) {
      const bonus = bustle * 5;
      yoka += bonus;
      notes.push(`賑わい(${bustle})の集客（妖貨+${bonus}）`);
    }

    if (tile.nightOverlay === 'onibi' && adjacentNightCount > 0) {
      const bonus = adjacentNightCount * 10;
      yoka += bonus;
      notes.push(`裏営業連鎖×${adjacentNightCount}（妖貨+${bonus}）`);
    }

    if (tile.dayBuilding === 'hatago') {
      const rate = tile.level === 2 ? 0.35 : 0.2;
      const hatagoBonus = Math.max(3, Math.round(yoka * rate));
      yoka += hatagoBonus;
      notes.push(`${tile.level === 2 ? '大旅籠' : '旅籠'}の器（妖貨+${hatagoBonus}）`);
    }

    if (kuraBonusNight > 0 && yoka > 0) {
      const boosted = Math.round(yoka * (1 + kuraBonusNight));
      notes.push(`隣接の蔵増幅（妖貨+${boosted - yoka}）`);
      yoka = boosted;
    }

    if (event.nightYokaMultiplier !== 1 && yoka > 0) {
      const evYoka = Math.round(yoka * event.nightYokaMultiplier);
      notes.push(`${event.shortLabel}（×${event.nightYokaMultiplier}）`);
      yoka = evYoka;
    }

    let penalty = Math.round(oDef.peacePenalty * event.peacePenaltyMultiplier);

    if (isWarded) {
      const retainRate = hasStrongWard ? 0.75 : 0.5;
      yoka = Math.floor(yoka * retainRate);
      penalty = 0;
      notes.push(
        hasStrongWard
          ? '大社の結界（妖貨75%維持・平穏低下無効）'
          : '結界の抑圧（妖貨半減・平穏低下無効）'
      );
    } else if (tanukiCount > 0 && penalty > 0) {
      const reductionRate = Math.min(0.75, 0.5 * tanukiCount);
      const reduced = Math.max(1, Math.round(penalty * (1 - reductionRate)));
      notes.push(`化け狸の隠れ蓑（平穏低下 -${penalty}→-${reduced}）`);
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
    hasStrongWard,
    wardCount,
    kuraBonusDay,
    kuraBonusNight,
    tanukiCount,
    zeniGain,
    yokaGain,
    peaceDelta,
    notes,
  };
}

/**
 * 現在のツールを (x, z) に適用した場合の「盤面全体の予想収支差分」を計算する
 */
export function simulateToolPreview(
  state: GameState,
  currentForecast: DailyForecast,
  x: number,
  z: number
): ToolPreviewDelta {
  const tile = state.grid[z][x];
  const tool = state.selectedTool;

  const invalid = (reason: string): ToolPreviewDelta => ({
    valid: false,
    isUpgrade: false,
    reason,
    costZeni: 0,
    costYoka: 0,
    deltaZeni: 0,
    deltaYoka: 0,
    deltaPeace: 0,
    actionLabel: reason,
  });

  if (tool.kind === 'none') {
    return invalid('閲覧中');
  }

  const nextGrid = cloneGrid(state.grid);
  const target = nextGrid[z][x];
  let costZeni = 0;
  let costYoka = 0;
  let isUpgrade = false;
  let actionLabel = '';

  if (state.phase === 'day') {
    if (tool.kind === 'day_build') {
      const def = DAY_BUILDINGS[tool.building];
      if (tile.isRoad) return invalid('旧街道には建築不可');

      if (tile.dayBuilding === null) {
        costZeni = def.cost.zeni;
        costYoka = def.cost.yoka;
        if (state.zeni < costZeni || state.yoka < costYoka) return invalid('資金不足');
        target.dayBuilding = tool.building;
        target.level = 1;
        target.natureProp = 'none';
        actionLabel = `${def.name}を建築`;
      } else if (tile.dayBuilding === tool.building && tile.level === 1) {
        costZeni = def.upgradeCost.zeni;
        costYoka = def.upgradeCost.yoka;
        if (state.zeni < costZeni || state.yoka < costYoka) {
          return invalid(`${def.upgradeName}へ格上げ（要：銭${costZeni}・妖貨${costYoka}）`);
        }
        target.level = 2;
        isUpgrade = true;
        actionLabel = `${def.upgradeName}へ格上げ`;
      } else {
        return invalid(tile.level === 2 ? 'すでに最高格（Lv.2）' : 'すでに別の建物あり');
      }
    } else if (tool.kind === 'demolish') {
      if (!tile.dayBuilding) return invalid('解体対象なし');
      target.dayBuilding = null;
      target.level = 1;
      target.nightOverlay = null;
      actionLabel = '取り壊し';
    } else {
      return invalid('昼フェイズ不可');
    }
  } else {
    if (tool.kind === 'night_overlay') {
      if (!tile.dayBuilding) return invalid('昼の建物が必要');
      if (!DAY_BUILDINGS[tile.dayBuilding].canPossess) return invalid('社は憑依不可');
      if (tile.nightOverlay === tool.overlay) return invalid('すでに仕込み済み');
      const oDef = NIGHT_OVERLAYS[tool.overlay];
      costZeni = oDef.cost.zeni;
      costYoka = oDef.cost.yoka;
      if (state.zeni < costZeni || state.yoka < costYoka) return invalid('資金不足');
      target.nightOverlay = tool.overlay;
      actionLabel = `${oDef.name}を憑依`;
    } else if (tool.kind === 'exorcise') {
      if (!tile.nightOverlay) return invalid('お祓い対象なし');
      target.nightOverlay = null;
      actionLabel = 'お祓い';
    } else {
      return invalid('夜フェイズ不可');
    }
  }

  const nextForecast = evaluateBoard(nextGrid, state.day);
  return {
    valid: true,
    isUpgrade,
    costZeni,
    costYoka,
    deltaZeni: nextForecast.totalZeni - currentForecast.totalZeni,
    deltaYoka: nextForecast.totalYoka - currentForecast.totalYoka,
    deltaPeace: nextForecast.totalPeaceDelta - currentForecast.totalPeaceDelta,
    actionLabel,
  };
}
