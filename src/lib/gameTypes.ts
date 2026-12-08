export interface QuestProgress {
  day: string;
  servedCount: number;
  dishesUnlocked: number;
  co2UnderLimit: boolean | null;
  claimed: string[];
}

export interface GameStateData {
  tablesLevel: number;
  counterLevel: number;
  kitchenLevel: number;
  unlockedDishes: string[];
  staff: string[];
  coins: number;
  stars: number;
  quests?: QuestProgress | null;
}

export const DEFAULT_GAME_STATE: GameStateData = {
  tablesLevel: 1,
  counterLevel: 1,
  kitchenLevel: 1,
  unlockedDishes: ['pho'],
  staff: [],
  coins: 20,
  stars: 0,
};

export const FIXED_GAME_STATE_ID = '00000000-0000-4000-8000-000000000001';
