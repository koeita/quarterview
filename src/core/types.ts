export type Phase = 'day' | 'night';

export type DayBuildingType = 'hatago' | 'chaya' | 'kura' | 'yashiro';
export type NightOverlayType = 'sakaba' | 'kitsune' | 'onibi' | 'tanuki';

export type ToolSelection =
  | { kind: 'none' }
  | { kind: 'day_build'; building: DayBuildingType }
  | { kind: 'night_overlay'; overlay: NightOverlayType }
  | { kind: 'demolish' }
  | { kind: 'exorcise' };

export interface TileData {
  x: number;
  z: number;
  isRoad: boolean;
  dayBuilding: DayBuildingType | null;
  nightOverlay: NightOverlayType | null;
}

export interface Cost {
  zeni: number;
  yoka: number;
}

export interface DayBuildingDef {
  id: DayBuildingType;
  name: string;
  subtitle: string;
  cost: Cost;
  baseZeni: number;
  basePeace: number;
  canPossess: boolean;
  description: string;
  accentColor: string;
}

export interface NightOverlayDef {
  id: NightOverlayType;
  name: string;
  subtitle: string;
  cost: Cost;
  baseYoka: number;
  peacePenalty: number; // 正の値（低下量）
  description: string;
  accentColor: string;
}

export interface TileEvaluation {
  x: number;
  z: number;
  bustle: number; // 賑わい度
  isWarded: boolean; // 結界内か
  wardCount: number;
  kuraCount: number; // 隣接する蔵の数
  tanukiCount: number; // 隣接する化け狸の鎮め亭の数
  zeniGain: number;
  yokaGain: number;
  peaceDelta: number;
  notes: string[];
}

export interface DailyForecast {
  totalZeni: number;
  totalYoka: number;
  totalPeaceDelta: number;
  tiles: TileEvaluation[][];
}

export interface DaySummaryRecord {
  day: number;
  zeniGain: number;
  yokaGain: number;
  peaceDelta: number;
  resultingPeace: number;
  isGameOver: boolean;
  isMilestoneReached: boolean;
  highlights: string[];
}

export interface GameState {
  day: number;
  phase: Phase;
  zeni: number;
  yoka: number;
  peace: number;
  maxPeace: number;
  grid: TileData[][];
  selectedTool: ToolSelection;
  isGameOver: boolean;
  milestoneShown: boolean;
}
