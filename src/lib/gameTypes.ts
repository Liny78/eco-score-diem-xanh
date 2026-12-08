export interface QuestProgress {
  day: string;
  servedCount: number;
  dishesUnlocked: number;
  co2UnderLimit: boolean | null;
  claimed: string[];
}

export interface GameStateData {
  level: number;
  xp: number;
  tablesLevel: number;
  counterLevel: number;
  kitchenLevel: number;
  decorLevel: number;
  gardenLevel: number;
  teaStationLevel: number;
  unlockedDishes: string[];
  staff: string[];
  coins: number;
  stars: number;
  quests?: QuestProgress | null;
}

export const MAX_GAME_LEVEL = 50;

export function xpNeededForLevel(level: number): number {
  if (level >= MAX_GAME_LEVEL) return 999999;
  return 60 + (level - 1) * 35;
}

export function getRankTitle(level: number): string {
  if (level >= 40) return 'Huyền Thoại Ẩm Thực Việt';
  if (level >= 30) return 'Tinh Hoa Bếp Xanh';
  if (level >= 20) return 'Nhà Hàng Sinh Thái';
  if (level >= 10) return 'Quán Gia Truyền';
  return 'Quán Nhỏ Khởi Nghiệp';
}

export const DEFAULT_GAME_STATE: GameStateData = {
  level: 1,
  xp: 0,
  tablesLevel: 1,
  counterLevel: 1,
  kitchenLevel: 1,
  decorLevel: 1,
  gardenLevel: 1,
  teaStationLevel: 1,
  unlockedDishes: ['pho'],
  staff: [],
  coins: 20,
  stars: 0,
};

export const FIXED_GAME_STATE_ID = '00000000-0000-4000-8000-000000000001';
