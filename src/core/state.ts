import {
  DAY_BUILDINGS,
  INITIAL_PEACE,
  INITIAL_YOKA,
  INITIAL_ZENI,
  MAX_PEACE,
  MILESTONE_DAY,
  NIGHT_OVERLAYS,
} from './definitions';
import { createInitialGrid, isInBounds } from './grid';
import { evaluateBoard } from './simulation';
import type {
  DailyForecast,
  DayBuildingType,
  DaySummaryRecord,
  GameState,
  NightOverlayType,
  ToolSelection,
} from './types';

export interface ActionResult {
  ok: boolean;
  message: string;
  changedTile?: { x: number; z: number };
}

export class GameStore {
  public state: GameState;
  public forecast: DailyForecast;

  constructor() {
    this.state = this.createFreshState();
    this.forecast = evaluateBoard(this.state.grid);
  }

  private createFreshState(): GameState {
    return {
      day: 1,
      phase: 'day',
      zeni: INITIAL_ZENI,
      yoka: INITIAL_YOKA,
      peace: INITIAL_PEACE,
      maxPeace: MAX_PEACE,
      grid: createInitialGrid(),
      selectedTool: { kind: 'day_build', building: 'hatago' },
      isGameOver: false,
      milestoneShown: false,
    };
  }

  public reset(): void {
    this.state = this.createFreshState();
    this.recalculate();
  }

  public recalculate(): void {
    this.forecast = evaluateBoard(this.state.grid);
  }

  public setTool(tool: ToolSelection): void {
    this.state.selectedTool = tool;
  }

  public canAfford(zeni: number, yoka: number): boolean {
    return this.state.zeni >= zeni && this.state.yoka >= yoka;
  }

  public applyToolAt(x: number, z: number): ActionResult {
    if (this.state.isGameOver) {
      return { ok: false, message: 'ゲーム終了状態です。再開してください。' };
    }
    if (!isInBounds(x, z)) {
      return { ok: false, message: '盤面外です。' };
    }

    const tile = this.state.grid[z][x];
    const tool = this.state.selectedTool;

    if (tool.kind === 'none') {
      return { ok: false, message: 'ツールを選択してください。' };
    }

    if (this.state.phase === 'day') {
      if (tool.kind === 'day_build') {
        return this.buildDayFacility(x, z, tool.building);
      }
      if (tool.kind === 'demolish') {
        if (!tile.dayBuilding) {
          return { ok: false, message: '取り壊す建物がありません。' };
        }
        const def = DAY_BUILDINGS[tile.dayBuilding];
        const refundZeni = Math.floor(def.cost.zeni * 0.5);
        const refundYoka = Math.floor(def.cost.yoka * 0.5);
        tile.dayBuilding = null;
        tile.nightOverlay = null;
        this.state.zeni += refundZeni;
        this.state.yoka += refundYoka;
        this.recalculate();
        return {
          ok: true,
          message: `${def.name}を取り壊しました（銭+${refundZeni}${refundYoka > 0 ? ` / 妖貨+${refundYoka}` : ''}）`,
          changedTile: { x, z },
        };
      }
      return { ok: false, message: '昼フェイズでは表の建築のみ行えます。' };
    } else {
      if (tool.kind === 'night_overlay') {
        return this.applyNightOverlay(x, z, tool.overlay);
      }
      if (tool.kind === 'exorcise') {
        if (!tile.nightOverlay) {
          return { ok: false, message: 'お祓いする裏営業がありません。' };
        }
        const def = NIGHT_OVERLAYS[tile.nightOverlay];
        tile.nightOverlay = null;
        this.recalculate();
        return {
          ok: true,
          message: `${def.name}をお祓いして解除しました。`,
          changedTile: { x, z },
        };
      }
      return { ok: false, message: '夜フェイズでは裏営業の憑依・お祓いのみ行えます。' };
    }
  }

  private buildDayFacility(x: number, z: number, building: DayBuildingType): ActionResult {
    const tile = this.state.grid[z][x];
    if (tile.isRoad) {
      return { ok: false, message: '旧街道の上には建築できません。' };
    }
    if (tile.dayBuilding !== null) {
      return { ok: false, message: 'すでに建物が建っています。' };
    }

    const def = DAY_BUILDINGS[building];
    if (!this.canAfford(def.cost.zeni, def.cost.yoka)) {
      return { ok: false, message: `資金不足です（必要：銭${def.cost.zeni}${def.cost.yoka > 0 ? ` / 妖貨${def.cost.yoka}` : ''}）` };
    }

    this.state.zeni -= def.cost.zeni;
    this.state.yoka -= def.cost.yoka;
    tile.dayBuilding = building;
    this.recalculate();
    return {
      ok: true,
      message: `${def.name}を建てました。`,
      changedTile: { x, z },
    };
  }

  private applyNightOverlay(x: number, z: number, overlay: NightOverlayType): ActionResult {
    const tile = this.state.grid[z][x];
    if (!tile.dayBuilding) {
      return { ok: false, message: '昼の建物があるマスにのみ憑依できます。' };
    }
    const dayDef = DAY_BUILDINGS[tile.dayBuilding];
    if (!dayDef.canPossess) {
      return { ok: false, message: `${dayDef.name}は神聖なため憑依できません。` };
    }
    if (tile.nightOverlay === overlay) {
      return { ok: false, message: 'すでに同じ裏営業が仕込まれています。' };
    }

    const def = NIGHT_OVERLAYS[overlay];
    if (!this.canAfford(def.cost.zeni, def.cost.yoka)) {
      return { ok: false, message: `資金不足です（必要：銭${def.cost.zeni} / 妖貨${def.cost.yoka}）` };
    }

    this.state.zeni -= def.cost.zeni;
    this.state.yoka -= def.cost.yoka;
    tile.nightOverlay = overlay;
    this.recalculate();
    return {
      ok: true,
      message: `${dayDef.name}に「${def.name}」を仕込みました。`,
      changedTile: { x, z },
    };
  }

  public advancePhase(): DaySummaryRecord | null {
    if (this.state.isGameOver) return null;

    if (this.state.phase === 'day') {
      this.state.phase = 'night';
      this.state.selectedTool = { kind: 'night_overlay', overlay: 'sakaba' };
      this.recalculate();
      return null;
    }

    // 夜 → 朝の決算
    this.recalculate();
    const { totalZeni, totalYoka, totalPeaceDelta } = this.forecast;

    this.state.zeni = Math.max(0, this.state.zeni + totalZeni);
    this.state.yoka = Math.max(0, this.state.yoka + totalYoka);
    this.state.peace = Math.max(0, Math.min(this.state.maxPeace, this.state.peace + totalPeaceDelta));

    const completedDay = this.state.day;
    const isGameOver = this.state.peace <= 0;
    const isMilestoneReached = !isGameOver && completedDay >= MILESTONE_DAY && !this.state.milestoneShown;

    if (isGameOver) {
      this.state.isGameOver = true;
    } else {
      if (isMilestoneReached) {
        this.state.milestoneShown = true;
      }
      this.state.day += 1;
      this.state.phase = 'day';
      this.state.selectedTool = { kind: 'day_build', building: 'hatago' };
    }

    const highlights = this.buildSummaryHighlights(totalZeni, totalYoka, totalPeaceDelta);

    return {
      day: completedDay,
      zeniGain: totalZeni,
      yokaGain: totalYoka,
      peaceDelta: totalPeaceDelta,
      resultingPeace: this.state.peace,
      isGameOver,
      isMilestoneReached,
      highlights,
    };
  }

  private buildSummaryHighlights(zeni: number, yoka: number, peace: number): string[] {
    const list: string[] = [];
    if (zeni === 0 && yoka === 0) {
      list.push('まだ収益施設がありません。まずは街道沿いに旅籠や茶屋を建ててみましょう。');
    }
    if (peace < -12) {
      list.push('夜の妖気が強まりすぎています。社の結界や化け狸の鎮め亭で平穏を整えましょう。');
    } else if (peace > 0) {
      list.push('宿場町の平穏は保たれています。');
    }
    if (yoka >= 30) {
      list.push('妖怪横丁は大いに賑わい、多くの妖貨が集まりました。');
    }
    return list;
  }
}
