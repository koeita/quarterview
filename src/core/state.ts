import {
  DAY_BUILDINGS,
  GRID_SIZE,
  INITIAL_PEACE,
  INITIAL_YOKA,
  INITIAL_ZENI,
  MAX_PEACE,
  MILESTONE_DAY,
  NIGHT_OVERLAYS,
} from './definitions';
import { cloneGrid, createInitialGrid, isInBounds } from './grid';
import { evaluateBoard } from './simulation';
import type {
  DailyForecast,
  DayBuildingType,
  DaySummaryRecord,
  GameState,
  NightOverlayType,
  TileGainEntry,
  ToolSelection,
} from './types';

const SAVE_STORAGE_KEY = 'quarterview_save_v2';
const MAX_UNDO_HISTORY = 20;

interface UndoSnapshot {
  zeni: number;
  yoka: number;
  peace: number;
  grid: GameState['grid'];
}

export interface ActionResult {
  ok: boolean;
  message: string;
  kind?: 'build' | 'upgrade' | 'possess' | 'remove';
  changedTile?: { x: number; z: number };
}

export class GameStore {
  public state: GameState;
  public forecast: DailyForecast;
  private undoStack: UndoSnapshot[] = [];

  constructor() {
    this.state = this.loadFromStorage() ?? this.createFreshState();
    this.forecast = evaluateBoard(this.state.grid, this.state.day);
  }

  private createFreshState(): GameState {
    return {
      day: 1,
      phase: 'day',
      zeni: INITIAL_ZENI,
      yoka: INITIAL_YOKA,
      peace: INITIAL_PEACE,
      maxPeace: MAX_PEACE,
      totalZeniEarned: 0,
      totalYokaEarned: 0,
      grid: createInitialGrid(),
      selectedTool: { kind: 'day_build', building: 'hatago' },
      isGameOver: false,
      milestoneShown: false,
    };
  }

  public reset(): void {
    this.state = this.createFreshState();
    this.undoStack = [];
    this.recalculate();
    this.saveToStorage();
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0 && !this.state.isGameOver;
  }

  public undo(): ActionResult {
    const snap = this.undoStack.pop();
    if (!snap) {
      return { ok: false, message: '戻せる操作がありません。' };
    }
    this.state.zeni = snap.zeni;
    this.state.yoka = snap.yoka;
    this.state.peace = snap.peace;
    this.state.grid = snap.grid;
    this.recalculate();
    this.saveToStorage();
    return { ok: true, message: '直前の操作を1手戻しました。', kind: 'remove' };
  }

  private pushUndoSnapshot(): void {
    this.undoStack.push({
      zeni: this.state.zeni,
      yoka: this.state.yoka,
      peace: this.state.peace,
      grid: cloneGrid(this.state.grid),
    });
    if (this.undoStack.length > MAX_UNDO_HISTORY) {
      this.undoStack.shift();
    }
  }

  public recalculate(): void {
    this.forecast = evaluateBoard(this.state.grid, this.state.day);
  }

  public setTool(tool: ToolSelection): void {
    this.state.selectedTool = tool;
  }

  public canAfford(zeni: number, yoka: number): boolean {
    return this.state.zeni >= zeni && this.state.yoka >= yoka;
  }

  public applyToolAt(x: number, z: number): ActionResult {
    if (this.state.isGameOver) {
      return { ok: false, message: 'ゲーム終了状態です。最初からやり直してください。' };
    }
    if (!isInBounds(x, z)) {
      return { ok: false, message: '盤面外です。' };
    }

    const tile = this.state.grid[z][x];
    const tool = this.state.selectedTool;

    if (tool.kind === 'none') {
      return { ok: false, message: '木札を選択してください。' };
    }

    if (this.state.phase === 'day') {
      if (tool.kind === 'day_build') {
        return this.buildOrUpgradeDayFacility(x, z, tool.building);
      }
      if (tool.kind === 'demolish') {
        if (!tile.dayBuilding) {
          return { ok: false, message: '取り壊す建物がありません。' };
        }
        this.pushUndoSnapshot();
        const def = DAY_BUILDINGS[tile.dayBuilding];
        const totalZeniCost = def.cost.zeni + (tile.level === 2 ? def.upgradeCost.zeni : 0);
        const totalYokaCost = def.cost.yoka + (tile.level === 2 ? def.upgradeCost.yoka : 0);
        const refundZeni = Math.floor(totalZeniCost * 0.5);
        const refundYoka = Math.floor(totalYokaCost * 0.5);
        const oldName = tile.level === 2 ? def.upgradeName : def.name;

        tile.dayBuilding = null;
        tile.level = 1;
        tile.nightOverlay = null;
        this.state.zeni += refundZeni;
        this.state.yoka += refundYoka;
        this.recalculate();
        this.saveToStorage();
        return {
          ok: true,
          kind: 'remove',
          message: `${oldName}を取り壊しました（銭+${refundZeni}${refundYoka > 0 ? `・妖貨+${refundYoka}` : ''}）`,
          changedTile: { x, z },
        };
      }
      return { ok: false, message: '昼の刻では表の普請のみ行えます。' };
    } else {
      if (tool.kind === 'night_overlay') {
        return this.applyNightOverlay(x, z, tool.overlay);
      }
      if (tool.kind === 'exorcise') {
        if (!tile.nightOverlay) {
          return { ok: false, message: 'お祓いする裏営業がありません。' };
        }
        this.pushUndoSnapshot();
        const def = NIGHT_OVERLAYS[tile.nightOverlay];
        tile.nightOverlay = null;
        this.recalculate();
        this.saveToStorage();
        return {
          ok: true,
          kind: 'remove',
          message: `${def.name}をお祓いして解除しました。`,
          changedTile: { x, z },
        };
      }
      return { ok: false, message: '夜の刻では裏営業の憑依・お祓いのみ行えます。' };
    }
  }

  private buildOrUpgradeDayFacility(x: number, z: number, building: DayBuildingType): ActionResult {
    const tile = this.state.grid[z][x];
    if (tile.isRoad) {
      return { ok: false, message: '旧街道の上には建築できません。' };
    }

    const def = DAY_BUILDINGS[building];

    // 同種 Lv.1 への重ねクリックで Lv.2 へ格上げ
    if (tile.dayBuilding === building) {
      if (tile.level === 2) {
        return { ok: false, message: `${def.upgradeName}はすでに最高格（Lv.2）です。` };
      }
      if (!this.canAfford(def.upgradeCost.zeni, def.upgradeCost.yoka)) {
        return {
          ok: false,
          message: `格上げ資金不足です（必要：銭${def.upgradeCost.zeni}・妖貨${def.upgradeCost.yoka}）`,
        };
      }
      this.pushUndoSnapshot();
      this.state.zeni -= def.upgradeCost.zeni;
      this.state.yoka -= def.upgradeCost.yoka;
      tile.level = 2;
      this.recalculate();
      this.saveToStorage();
      return {
        ok: true,
        kind: 'upgrade',
        message: `${def.name}を「${def.upgradeName}（Lv.2）」へ格上げしました。`,
        changedTile: { x, z },
      };
    }

    if (tile.dayBuilding !== null) {
      return { ok: false, message: 'すでに別の建物が建っています。' };
    }

    if (!this.canAfford(def.cost.zeni, def.cost.yoka)) {
      return {
        ok: false,
        message: `資金不足です（必要：銭${def.cost.zeni}${def.cost.yoka > 0 ? `・妖貨${def.cost.yoka}` : ''}）`,
      };
    }

    this.pushUndoSnapshot();
    this.state.zeni -= def.cost.zeni;
    this.state.yoka -= def.cost.yoka;
    tile.dayBuilding = building;
    tile.level = 1;
    tile.natureProp = 'none';
    this.recalculate();
    this.saveToStorage();
    return {
      ok: true,
      kind: 'build',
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
      return { ok: false, message: `資金不足です（必要：銭${def.cost.zeni}・妖貨${def.cost.yoka}）` };
    }

    this.pushUndoSnapshot();
    this.state.zeni -= def.cost.zeni;
    this.state.yoka -= def.cost.yoka;
    tile.nightOverlay = overlay;
    this.recalculate();
    this.saveToStorage();
    return {
      ok: true,
      kind: 'possess',
      message: `${tile.level === 2 ? dayDef.upgradeName : dayDef.name}に「${def.name}」を仕込みました。`,
      changedTile: { x, z },
    };
  }

  public advancePhase(): DaySummaryRecord | null {
    if (this.state.isGameOver) return null;
    this.undoStack = [];

    if (this.state.phase === 'day') {
      this.state.phase = 'night';
      this.state.selectedTool = { kind: 'night_overlay', overlay: 'sakaba' };
      this.recalculate();
      this.saveToStorage();
      return null;
    }

    // 夜 → 朝の決算
    this.recalculate();
    const { totalZeni, totalYoka, totalPeaceDelta, event, tiles } = this.forecast;

    let bonusZeni = 0;
    let eventBonusText: string | null = null;
    const nextPeace = Math.max(0, Math.min(this.state.maxPeace, this.state.peace + totalPeaceDelta));

    if (event.id === 'inspector') {
      if (nextPeace >= 65) {
        bonusZeni = 80;
        eventBonusText = '奉行の巡察：町の平穏が認められ、御褒美として銭 +80 を賜りました。';
      } else if (nextPeace < 45) {
        bonusZeni = -50;
        eventBonusText = '奉行の巡察：妖気の噂が問題視され、過料として銭 -50 を徴収されました。';
      } else {
        eventBonusText = '奉行の巡察：平穏は並の水準とみなされ、お咎めなしでした。';
      }
    }

    const finalZeniGain = totalZeni + bonusZeni;
    this.state.zeni = Math.max(0, this.state.zeni + finalZeniGain);
    this.state.yoka = Math.max(0, this.state.yoka + totalYoka);
    this.state.peace = nextPeace;
    this.state.totalZeniEarned += Math.max(0, finalZeniGain);
    this.state.totalYokaEarned += Math.max(0, totalYoka);

    const tileGains: TileGainEntry[] = [];
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = tiles[z][x];
        if (t.zeniGain !== 0 || t.yokaGain !== 0 || t.peaceDelta !== 0) {
          tileGains.push({
            x,
            z,
            zeni: t.zeniGain,
            yoka: t.yokaGain,
            peace: t.peaceDelta,
          });
        }
      }
    }

    const completedDay = this.state.day;
    const isGameOver = this.state.peace <= 0;
    const isMilestoneReached = !isGameOver && completedDay >= MILESTONE_DAY && !this.state.milestoneShown;

    let rank: '松' | '竹' | '梅' | undefined;
    if (isMilestoneReached) {
      const score = this.state.totalZeniEarned + this.state.totalYokaEarned * 1.3 + this.state.peace * 4;
      rank = score >= 1400 ? '松' : score >= 850 ? '竹' : '梅';
    }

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

    this.recalculate();
    this.saveToStorage();

    const highlights = this.buildSummaryHighlights(finalZeniGain, totalYoka, totalPeaceDelta, eventBonusText);

    return {
      day: completedDay,
      zeniGain: finalZeniGain,
      yokaGain: totalYoka,
      peaceDelta: totalPeaceDelta,
      resultingPeace: this.state.peace,
      eventName: event.id !== 'none' ? event.name : null,
      eventBonusText,
      isGameOver,
      isMilestoneReached,
      rank,
      highlights,
      tileGains,
    };
  }

  private buildSummaryHighlights(
    zeni: number,
    yoka: number,
    peace: number,
    eventBonusText: string | null
  ): string[] {
    const list: string[] = [];
    if (eventBonusText) list.push(eventBonusText);
    if (zeni <= 0 && yoka <= 0) {
      list.push('まだ収益施設がありません。旧街道沿いに旅籠や茶屋を建ててみましょう。');
    }
    if (peace < -12) {
      list.push('夜の妖気が強まりすぎています。社の結界や化け狸の鎮め亭で平穏を整えましょう。');
    } else if (peace > 0) {
      list.push('宿場町の平穏は穏やかに保たれています。');
    }
    if (yoka >= 45) {
      list.push('妖怪横丁は大いに賑わい、豊かな妖貨が集まりました。');
    }
    return list;
  }

  private saveToStorage(): void {
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // プライベートブラウジング等で保存不可の場合は黙って続行
    }
  }

  private loadFromStorage(): GameState | null {
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameState;
      if (
        !parsed ||
        !Array.isArray(parsed.grid) ||
        parsed.grid.length !== GRID_SIZE ||
        parsed.grid[0]?.length !== GRID_SIZE
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
