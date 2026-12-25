import type { DayBuildingDef, DayBuildingType, NightOverlayDef, NightOverlayType } from './types';

export const GRID_SIZE = 7;
export const ROAD_ROW_Z = 3; // 中央（4行目）を横切る完全対称の旧街道

export const INITIAL_ZENI = 130;
export const INITIAL_YOKA = 35;
export const INITIAL_PEACE = 80;
export const MAX_PEACE = 100;
export const MILESTONE_DAY = 10;

export const DAY_BUILDINGS: Record<DayBuildingType, DayBuildingDef> = {
  hatago: {
    id: 'hatago',
    name: '旅籠',
    subtitle: '賑わいの核',
    cost: { zeni: 45, yoka: 0 },
    baseZeni: 18,
    basePeace: 0,
    canPossess: true,
    description: '周囲4マスに賑わいを供給。街道沿いで銭+6。裏営業の器にすると妖貨増。',
    accentColor: '#c48f5a',
  },
  chaya: {
    id: 'chaya',
    name: '茶屋',
    subtitle: '序盤の安定',
    cost: { zeni: 25, yoka: 0 },
    baseZeni: 10,
    basePeace: 0,
    canPossess: true,
    description: '安価な休み処。隣接する旅籠ごとに銭+5、街道沿いで銭+3。',
    accentColor: '#c94a38',
  },
  kura: {
    id: 'kura',
    name: '蔵',
    subtitle: '収支の増幅',
    cost: { zeni: 50, yoka: 15 },
    baseZeni: 4,
    basePeace: 0,
    canPossess: true,
    description: '周囲4マスの昼収益(銭)+30%、裏収益(妖貨)+25%を増幅する。',
    accentColor: '#d9d4c7',
  },
  yashiro: {
    id: 'yashiro',
    name: '社',
    subtitle: '結界・平穏守護',
    cost: { zeni: 40, yoka: 10 },
    baseZeni: 0,
    basePeace: 8,
    canPossess: false,
    description: '毎朝平穏+8。周囲4マスに結界を張り裏収益を半減する代わりに平穏低下を無効化。',
    accentColor: '#d4432f',
  },
};

export const DAY_BUILDING_ORDER: DayBuildingType[] = ['hatago', 'chaya', 'kura', 'yashiro'];

export const NIGHT_OVERLAYS: Record<NightOverlayType, NightOverlayDef> = {
  sakaba: {
    id: 'sakaba',
    name: '妖怪酒場',
    subtitle: '赤提灯・王道',
    cost: { zeni: 15, yoka: 15 },
    baseYoka: 12,
    peacePenalty: 6,
    description: 'マスの賑わい×5の妖貨を加算。平穏-6/夜。',
    accentColor: '#e8432e',
  },
  kitsune: {
    id: 'kitsune',
    name: '狐の甘味処',
    subtitle: '琥珀行灯・堅実',
    cost: { zeni: 10, yoka: 10 },
    baseYoka: 8,
    peacePenalty: 2,
    description: '平穏低下が小さい(平穏-2/夜)。茶屋に憑依すると翌朝の銭+10。',
    accentColor: '#f2a93b',
  },
  onibi: {
    id: 'onibi',
    name: '鬼火の骨董市',
    subtitle: '浅葱鬼火・連鎖',
    cost: { zeni: 20, yoka: 25 },
    baseYoka: 14,
    peacePenalty: 10,
    description: '隣接する他の裏営業1つごとに妖貨+10。平穏-10/夜のハイリスク。',
    accentColor: '#3fd4d0',
  },
  tanuki: {
    id: 'tanuki',
    name: '化け狸の鎮め亭',
    subtitle: '隠れ蓑・緩和',
    cost: { zeni: 20, yoka: 15 },
    baseYoka: 3,
    peacePenalty: 1,
    description: '周囲4マスの裏営業による平穏低下を50%軽減（収益は止めない）。',
    accentColor: '#9b72cf',
  },
};

export const NIGHT_OVERLAY_ORDER: NightOverlayType[] = ['sakaba', 'kitsune', 'onibi', 'tanuki'];
