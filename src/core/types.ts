export type Phase = 'day' | 'night';

export type DayBuildingType =
  | 'hatago'
  | 'chaya'
  | 'kura'
  | 'yashiro'
  | 'yuya'
  | 'kajiya'
  | 'gofuku'
  | 'yagura';

export type NightOverlayType =
  | 'sakaba'
  | 'kitsune'
  | 'onibi'
  | 'tanuki'
  | 'kappa'
  | 'tengu'
  | 'zashiki';

export type DecorType =
  | 'path'
  | 'sakura'
  | 'lantern'
  | 'pond'
  | 'bamboo_garden'
  | 'jizo';

export type NaturePropType = 'none' | 'pine' | 'bamboo' | 'rock';
export type BuildingLevel = 1 | 2;

export type CalendarEventId = 'none' | 'daimyo' | 'hyakki' | 'inspector' | 'matsuri';

export interface CalendarEventDef {
  id: CalendarEventId;
  name: string;
  shortLabel: string;
  description: string;
  dayZeniMultiplier: number;
  nightYokaMultiplier: number;
  peacePenaltyMultiplier: number;
}

export type ToolSelection =
  | { kind: 'none' }
  | { kind: 'day_build'; building: DayBuildingType }
  | { kind: 'decor_build'; decor: DecorType }
  | { kind: 'night_overlay'; overlay: NightOverlayType }
  | { kind: 'demolish' }
  | { kind: 'exorcise' };

export interface TileData {
  x: number;
  z: number;
  isRoad: boolean; // 初期の固定旧街道
  natureProp: NaturePropType;
  decor: DecorType | null; // プレイヤーが敷いた小路・装飾品
  dayBuilding: DayBuildingType | null;
  level: BuildingLevel;
  nightOverlay: NightOverlayType | null;
}

export interface Cost {
  zeni: number;
  yoka: number;
}

export interface DayBuildingDef {
  id: DayBuildingType;
  name: string;
  upgradeName: string;
  subtitle: string;
  cost: Cost;
  upgradeCost: Cost;
  baseZeni: number;
  lv2BaseZeni: number;
  basePeace: number;
  lv2BasePeace: number;
  canPossess: boolean;
  description: string;
  upgradeDescription: string;
  accentColor: string;
}

export interface DecorDef {
  id: DecorType;
  name: string;
  subtitle: string;
  cost: Cost;
  basePeace: number;
  description: string;
  accentColor: string;
}

export interface NightOverlayDef {
  id: NightOverlayType;
  name: string;
  subtitle: string;
  cost: Cost;
  baseYoka: number;
  peacePenalty: number;
  description: string;
  accentColor: string;
}

export interface TileEvaluation {
  x: number;
  z: number;
  bustle: number;
  isWarded: boolean;
  hasStrongWard: boolean;
  wardCount: number;
  kuraBonusDay: number;
  kuraBonusNight: number;
  tanukiCount: number;
  zeniGain: number;
  yokaGain: number;
  peaceDelta: number;
  notes: string[];
}

export interface DailyForecast {
  totalZeni: number;
  totalYoka: number;
  totalPeaceDelta: number;
  totalBustle: number;
  event: CalendarEventDef;
  tiles: TileEvaluation[][];
}

export interface ToolPreviewDelta {
  valid: boolean;
  isUpgrade: boolean;
  reason?: string;
  costZeni: number;
  costYoka: number;
  deltaZeni: number;
  deltaYoka: number;
  deltaPeace: number;
  actionLabel: string;
}

export interface TileGainEntry {
  x: number;
  z: number;
  zeni: number;
  yoka: number;
  peace: number;
}

export interface DaySummaryRecord {
  day: number;
  zeniGain: number;
  yokaGain: number;
  peaceDelta: number;
  resultingPeace: number;
  eventName: string | null;
  eventBonusText: string | null;
  isGameOver: boolean;
  isMilestoneReached: boolean;
  rank?: '松' | '竹' | '梅';
  highlights: string[];
  tileGains: TileGainEntry[];
}

export interface GameState {
  day: number;
  phase: Phase;
  zeni: number;
  yoka: number;
  peace: number;
  maxPeace: number;
  totalZeniEarned: number;
  totalYokaEarned: number;
  grid: TileData[][];
  selectedTool: ToolSelection;
  isGameOver: boolean;
  milestoneShown: boolean;
}
