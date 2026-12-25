import {
  DAY_BUILDINGS,
  DECOR_ITEMS,
  GRID_SIZE,
  NIGHT_OVERLAYS,
  getCalendarEventForDay,
} from './definitions';
import {
  cloneGrid,
  getOrthogonalNeighbors,
  getSurrounding8Neighbors,
  isPathLike,
} from './grid';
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
  const neighbors4 = getOrthogonalNeighbors(grid, tile.x, tile.z);
  const neighbors8 = getSurrounding8Neighbors(grid, tile.x, tile.z);
  const notes: string[] = [];

  // 賑わい計算
  let bustle = 0;
  if (tile.dayBuilding === 'hatago') bustle += tile.level === 2 ? 3 : 2;
  if (tile.dayBuilding === 'chaya') bustle += tile.level === 2 ? 2 : 1;
  if (tile.dayBuilding === 'yuya') bustle += tile.level === 2 ? 2 : 1;
  for (const n of neighbors4) {
    if (n.dayBuilding === 'hatago') bustle += n.level === 2 ? 2 : 1;
    if (n.dayBuilding === 'yuya') bustle += 1;
    if (n.decor === 'sakura') bustle += 1;
  }

  let wardCount = 0;
  let hasStrongWard = false;
  let kuraBonusDay = 0;
  let kuraBonusNight = 0;
  let pondBonusDay = 0;
  let zashikiBonusDay = 0;
  let tanukiCount = 0;
  let adjacentHatago = 0;
  let adjacentChaya = 0;
  let adjacentKura = 0;
  let adjacentRoadCount = 0;
  let adjacentNightCount = 0;
  let adjacentLanternCount = 0;
  let adjacentJizoCount = 0;

  for (const n of neighbors4) {
    if (n.dayBuilding === 'yashiro') {
      wardCount++;
      if (n.level === 2) hasStrongWard = true;
    }
    if (n.dayBuilding === 'kura') {
      adjacentKura++;
      kuraBonusDay += n.level === 2 ? 0.45 : 0.3;
      kuraBonusNight += n.level === 2 ? 0.4 : 0.25;
    }
    if (n.dayBuilding === 'hatago') adjacentHatago++;
    if (n.dayBuilding === 'chaya') adjacentChaya++;
    if (isPathLike(n)) adjacentRoadCount++;
    if (n.nightOverlay !== null) adjacentNightCount++;
    if (n.nightOverlay === 'tanuki') tanukiCount++;
    if (n.nightOverlay === 'zashiki') zashikiBonusDay += 0.15;
    if (n.decor === 'pond') pondBonusDay += 0.15;
    if (n.decor === 'lantern') adjacentLanternCount++;
    if (n.decor === 'jizo') adjacentJizoCount++;
  }

  // 火の見櫓（周囲8マス警戒）
  let yaguraReduction = 0;
  for (const n8 of neighbors8) {
    if (n8.dayBuilding === 'yagura') {
      yaguraReduction += n8.level === 2 ? 4 : 2;
    }
  }

  const isWarded = wardCount > 0;
  let zeniGain = 0;
  let yokaGain = 0;
  let peaceDelta = 0;

  // 装飾品の基礎効果
  if (tile.decor) {
    const dDef = DECOR_ITEMS[tile.decor];
    if (dDef.basePeace !== 0) {
      peaceDelta += dDef.basePeace;
      notes.push(`${dDef.name}（平穏+${dDef.basePeace}）`);
    }
  }

  // 昼の建物評価
  if (tile.dayBuilding) {
    const def = DAY_BUILDINGS[tile.dayBuilding];
    const isLv2 = tile.level === 2;
    let zeni = isLv2 ? def.lv2BaseZeni : def.baseZeni;

    if (tile.dayBuilding === 'hatago' && adjacentRoadCount > 0) {
      const roadBonus = isLv2 ? 10 : 6;
      zeni += roadBonus;
      notes.push(`道沿い（銭+${roadBonus}）`);
    }

    if (tile.dayBuilding === 'chaya') {
      if (adjacentHatago > 0) {
        const perHatago = isLv2 ? 8 : 5;
        const bonus = adjacentHatago * perHatago;
        zeni += bonus;
        notes.push(`隣接の旅籠×${adjacentHatago}（銭+${bonus}）`);
      }
      if (adjacentRoadCount > 0) {
        const roadBonus = isLv2 ? 5 : 3;
        zeni += roadBonus;
        notes.push(`道沿い（銭+${roadBonus}）`);
      }
    }

    if (tile.dayBuilding === 'yuya' && adjacentChaya > 0) {
      const perChaya = isLv2 ? 10 : 6;
      const bonus = adjacentChaya * perChaya;
      zeni += bonus;
      notes.push(`隣接の茶屋×${adjacentChaya}（銭+${bonus}）`);
    }

    if (tile.dayBuilding === 'gofuku') {
      if (adjacentRoadCount > 0) {
        const perRoad = isLv2 ? 11 : 7;
        const bonus = adjacentRoadCount * perRoad;
        zeni += bonus;
        notes.push(`隣接の道×${adjacentRoadCount}（銭+${bonus}）`);
      }
      if (bustle > 0) {
        const perBustle = isLv2 ? 5 : 3;
        const bonus = bustle * perBustle;
        zeni += bonus;
        notes.push(`賑わい(${bustle})商売（銭+${bonus}）`);
      }
    }

    if (tile.dayBuilding === 'kajiya' && adjacentKura > 0) {
      const perKura = isLv2 ? 14 : 8;
      const bonus = adjacentKura * perKura;
      zeni += bonus;
      notes.push(`隣接の蔵×${adjacentKura}（銭+${bonus}）`);
    }

    // 表裏連携ボーナス（昼銭）
    if (tile.dayBuilding === 'chaya' && tile.nightOverlay === 'kitsune') {
      const synergy = isLv2 ? 14 : 10;
      zeni += synergy;
      notes.push(`狐の甘味処連携（翌朝 銭+${synergy}）`);
    }
    if (tile.nightOverlay === 'tengu') {
      zeni += 12;
      notes.push('天狗の賭場あがり（翌朝 銭+12）');
    }

    // 周囲からの昼収益増幅（蔵・庭園の池・座敷童）
    const totalDayBoost = kuraBonusDay + pondBonusDay + zashikiBonusDay;
    if (totalDayBoost > 0 && zeni > 0) {
      const boosted = Math.round(zeni * (1 + totalDayBoost));
      notes.push(`周囲の増幅（銭+${boosted - zeni}）`);
      zeni = boosted;
    }

    if (event.dayZeniMultiplier !== 1 && zeni > 0) {
      const evZeni = Math.round(zeni * event.dayZeniMultiplier);
      notes.push(`${event.shortLabel}（×${event.dayZeniMultiplier}）`);
      zeni = evZeni;
    }

    zeniGain += zeni;

    const peaceBase = isLv2 ? def.lv2BasePeace : def.basePeace;
    if (peaceBase !== 0) {
      peaceDelta += peaceBase;
      const label = isLv2 ? def.upgradeName : def.name;
      notes.push(`${label}（平穏${peaceBase > 0 ? '+' : ''}${peaceBase}）`);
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

    if (tile.nightOverlay === 'kappa' && tile.dayBuilding === 'yuya') {
      yoka += 16;
      peaceDelta += 4;
      notes.push('湯屋×河童の湯処（妖貨+16・平穏+4）');
    }

    if (tile.nightOverlay === 'onibi') {
      if (adjacentNightCount > 0) {
        const bonus = adjacentNightCount * 10;
        yoka += bonus;
        notes.push(`裏営業連鎖×${adjacentNightCount}（妖貨+${bonus}）`);
      }
      if (tile.dayBuilding === 'kajiya') {
        yoka += 8;
        notes.push('鍛冶屋の炉×鬼火（妖貨+8）');
      }
    }

    if (tile.nightOverlay === 'zashiki') {
      peaceDelta += 2;
      notes.push('座敷童の福（平穏+2）');
    }

    if (tile.dayBuilding === 'hatago') {
      const rate = tile.level === 2 ? 0.35 : 0.2;
      const hatagoBonus = Math.max(3, Math.round(yoka * rate));
      yoka += hatagoBonus;
      notes.push(`${tile.level === 2 ? '大旅籠' : '旅籠'}の器（妖貨+${hatagoBonus}）`);
    }

    if (adjacentLanternCount > 0) {
      const bonus = adjacentLanternCount * 4;
      yoka += bonus;
      notes.push(`石灯籠の灯り×${adjacentLanternCount}（妖貨+${bonus}）`);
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
    } else if (penalty > 0) {
      const origPenalty = penalty;
      if (tanukiCount > 0) {
        const reductionRate = Math.min(0.75, 0.5 * tanukiCount);
        penalty = Math.max(1, Math.round(penalty * (1 - reductionRate)));
      }
      const flatMitigation = yaguraReduction + adjacentLanternCount + adjacentJizoCount;
      if (flatMitigation > 0) {
        penalty = Math.max(0, penalty - flatMitigation);
      }
      if (penalty < origPenalty) {
        notes.push(`妖気緩和（平穏低下 -${origPenalty}→-${penalty}）`);
      }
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
      if (tile.decor !== null) return invalid('先に道・装飾を解体してください');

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
    } else if (tool.kind === 'decor_build') {
      const dDef = DECOR_ITEMS[tool.decor];
      if (tile.isRoad) return invalid('旧街道には設置不可');
      if (tile.dayBuilding !== null) return invalid('建物があるマスには設置不可');
      if (tile.decor !== null) return invalid('すでに道・景観があります');
      costZeni = dDef.cost.zeni;
      costYoka = dDef.cost.yoka;
      if (state.zeni < costZeni || state.yoka < costYoka) return invalid('資金不足');
      target.decor = tool.decor;
      target.natureProp = 'none';
      actionLabel = `${dDef.name}を設置`;
    } else if (tool.kind === 'demolish') {
      if (!tile.dayBuilding && !tile.decor) return invalid('解体対象なし');
      target.dayBuilding = null;
      target.level = 1;
      target.nightOverlay = null;
      target.decor = null;
      actionLabel = '取り壊し';
    } else {
      return invalid('昼フェイズ不可');
    }
  } else {
    if (tool.kind === 'night_overlay') {
      if (!tile.dayBuilding) return invalid('昼の建物が必要');
      if (!DAY_BUILDINGS[tile.dayBuilding].canPossess) return invalid('この建物は憑依不可');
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
