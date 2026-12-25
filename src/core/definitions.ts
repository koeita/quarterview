import type {
  CalendarEventDef,
  CalendarEventId,
  DayBuildingDef,
  DayBuildingType,
  NightOverlayDef,
  NightOverlayType,
} from './types';

export const GRID_SIZE = 7;
export const ROAD_ROW_Z = 3; // 中央（4行目）を横切る完全対称の旧街道

export const INITIAL_ZENI = 140;
export const INITIAL_YOKA = 40;
export const INITIAL_PEACE = 80;
export const MAX_PEACE = 100;
export const MILESTONE_DAY = 10;

export const DAY_BUILDINGS: Record<DayBuildingType, DayBuildingDef> = {
  hatago: {
    id: 'hatago',
    name: '旅籠',
    upgradeName: '大旅籠',
    subtitle: '賑わいの核',
    cost: { zeni: 45, yoka: 0 },
    upgradeCost: { zeni: 75, yoka: 20 },
    baseZeni: 18,
    lv2BaseZeni: 30,
    basePeace: 0,
    lv2BasePeace: 0,
    canPossess: true,
    description: '周囲4マスに賑わい供給。街道沿いで銭+6。同種重ねで「大旅籠」へ格上げ可。',
    upgradeDescription: '大旅籠（Lv.2）：基礎銭30、周囲賑わい+2、裏営業の器ボーナス+35%。',
    accentColor: '#b57b42',
  },
  chaya: {
    id: 'chaya',
    name: '茶屋',
    upgradeName: '甘味茶屋',
    subtitle: '序盤の安定',
    cost: { zeni: 25, yoka: 0 },
    upgradeCost: { zeni: 50, yoka: 15 },
    baseZeni: 10,
    lv2BaseZeni: 18,
    basePeace: 0,
    lv2BasePeace: 0,
    canPossess: true,
    description: '隣接する旅籠ごとに銭+5、街道沿いで銭+3。同種重ねで「甘味茶屋」へ格上げ可。',
    upgradeDescription: '甘味茶屋（Lv.2）：基礎銭18、隣接旅籠ごとに銭+8、街道沿いで銭+5。',
    accentColor: '#b84232',
  },
  kura: {
    id: 'kura',
    name: '蔵',
    upgradeName: '大蔵',
    subtitle: '収支の増幅',
    cost: { zeni: 50, yoka: 15 },
    upgradeCost: { zeni: 80, yoka: 30 },
    baseZeni: 4,
    lv2BaseZeni: 8,
    basePeace: 0,
    lv2BasePeace: 0,
    canPossess: true,
    description: '周囲4マスの昼収益+30%、裏収益+25%。同種重ねで「大蔵」へ格上げ可。',
    upgradeDescription: '大蔵（Lv.2）：周囲4マスの昼収益+45%、裏収益+40%へ強化。',
    accentColor: '#c7bfa8',
  },
  yashiro: {
    id: 'yashiro',
    name: '社',
    upgradeName: '大社',
    subtitle: '結界・平穏守護',
    cost: { zeni: 40, yoka: 10 },
    upgradeCost: { zeni: 70, yoka: 25 },
    baseZeni: 0,
    lv2BaseZeni: 0,
    basePeace: 8,
    lv2BasePeace: 13,
    canPossess: false,
    description: '毎朝平穏+8。周囲4マスに結界（裏収益半減・平穏低下無効）。格上げで「大社」へ。',
    upgradeDescription: '大社（Lv.2）：毎朝平穏+13、結界内の裏収益低下を75%維持へ緩和。',
    accentColor: '#a63426',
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
    description: 'マスの賑わい×5の妖貨を加算。平穏-6/夜。旅籠に仕込むと相性抜群。',
    accentColor: '#d94836',
  },
  kitsune: {
    id: 'kitsune',
    name: '狐の甘味処',
    subtitle: '琥珀行灯・堅実',
    cost: { zeni: 10, yoka: 10 },
    baseYoka: 8,
    peacePenalty: 2,
    description: '平穏低下が小さい(平穏-2/夜)。茶屋に憑依すると翌朝の銭+10。',
    accentColor: '#dfa144',
  },
  onibi: {
    id: 'onibi',
    name: '鬼火の骨董市',
    subtitle: '浅葱鬼火・連鎖',
    cost: { zeni: 20, yoka: 25 },
    baseYoka: 14,
    peacePenalty: 10,
    description: '隣接する他の裏営業1つごとに妖貨+10。平穏-10/夜のハイリスク連鎖型。',
    accentColor: '#4bc4be',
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

export const CALENDAR_EVENTS: Record<CalendarEventId, CalendarEventDef> = {
  none: {
    id: 'none',
    name: '常の日',
    shortLabel: '常の日',
    description: '穏やかな一日。次の暦に向けて町を整えましょう。',
    dayZeniMultiplier: 1,
    nightYokaMultiplier: 1,
    peacePenaltyMultiplier: 1,
  },
  daimyo: {
    id: 'daimyo',
    name: '大名行列',
    shortLabel: '大名行列',
    description: '街道に大名行列が通過。昼の銭収益が1.5倍になります。',
    dayZeniMultiplier: 1.5,
    nightYokaMultiplier: 1,
    peacePenaltyMultiplier: 1,
  },
  hyakki: {
    id: 'hyakki',
    name: '百鬼夜行',
    shortLabel: '百鬼夜行',
    description: '妖怪が大挙して来訪。夜の妖貨1.8倍、ただし平穏低下も1.5倍！',
    dayZeniMultiplier: 1,
    nightYokaMultiplier: 1.8,
    peacePenaltyMultiplier: 1.5,
  },
  inspector: {
    id: 'inspector',
    name: '奉行の巡察',
    shortLabel: '奉行巡察',
    description: '朝の決算時に平穏65以上で御褒美(銭+80)、45未満で過料(銭-50)。',
    dayZeniMultiplier: 1,
    nightYokaMultiplier: 1,
    peacePenaltyMultiplier: 1,
  },
  matsuri: {
    id: 'matsuri',
    name: '宵宮の縁日',
    shortLabel: '宵宮縁日',
    description: '昼も夜も賑わう縁日の日。銭・妖貨ともに1.3倍になります。',
    dayZeniMultiplier: 1.3,
    nightYokaMultiplier: 1.3,
    peacePenaltyMultiplier: 1,
  },
};

export function getCalendarEventForDay(day: number): CalendarEventDef {
  if (day <= 2) return CALENDAR_EVENTS.none;
  const mod = ((day - 3) % 8);
  if (mod === 0) return CALENDAR_EVENTS.daimyo; // 3, 11, 19...
  if (mod === 2) return CALENDAR_EVENTS.hyakki; // 5, 13, 21...
  if (mod === 4) return CALENDAR_EVENTS.inspector; // 7, 15, 23...
  if (mod === 6) return CALENDAR_EVENTS.matsuri; // 9, 17, 25...
  return CALENDAR_EVENTS.none;
}
