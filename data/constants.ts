export interface TransportMode {
  id: string;
  label: string;
  emoji: string;
  gramsPerKm: number;
}

export const TRANSPORT_MODES: TransportMode[] = [
  { id: 'walk', label: 'Đi bộ / Xe đạp', emoji: '🚲', gramsPerKm: 0 },
  { id: 'ebike', label: 'Xe máy điện', emoji: '🛵', gramsPerKm: 18 },
  { id: 'ebus', label: 'Xe buýt điện', emoji: '🚎', gramsPerKm: 30 },
  { id: 'carpool', label: 'Ô tô điện đi chung', emoji: '🚕', gramsPerKm: 35 },
  { id: 'motorbike', label: 'Xe máy xăng', emoji: '🏍️', gramsPerKm: 53 },
  { id: 'dbbus', label: 'Xe buýt dầu', emoji: '🚌', gramsPerKm: 90 },
  { id: 'evcar', label: 'Ô tô điện đi riêng', emoji: '🚙', gramsPerKm: 95 },
  { id: 'gascar', label: 'Ô tô xăng', emoji: '🚗', gramsPerKm: 185 },
];

export const TRANSPORT_BY_ID: Record<string, TransportMode> = Object.fromEntries(
  TRANSPORT_MODES.map((m) => [m.id, m]),
);

export interface FoodItem {
  id: string;
  label: string;
  emoji: string;
  kgPerLang: number;
}

export const FOOD_ITEMS: FoodItem[] = [
  { id: 'beef', label: 'Thịt bò', emoji: '🥩', kgPerLang: 6.0 },
  { id: 'seafood', label: 'Hải sản / Tôm cá', emoji: '🦐', kgPerLang: 1.2 },
  { id: 'pork', label: 'Thịt heo', emoji: '🐖', kgPerLang: 0.72 },
  { id: 'poultry', label: 'Thịt gà / vịt', emoji: '🍗', kgPerLang: 0.61 },
  { id: 'egg', label: 'Trứng', emoji: '🥚', kgPerLang: 0.47 },
  { id: 'rice', label: 'Cơm / Bún / Phở', emoji: '🍚', kgPerLang: 0.16 },
  { id: 'tofu', label: 'Đậu phụ / Hạt', emoji: '🫘', kgPerLang: 0.1 },
  { id: 'veggie', label: 'Rau xanh / Củ quả', emoji: '🥬', kgPerLang: 0.05 },
];

export interface Appliance {
  id: string;
  label: string;
  emoji: string;
  kw: number;
  kgPerHour: number;
}

// Vietnam grid factor: 0.6187 kg CO2/kWh
export const GRID_FACTOR = 0.6187;

export const APPLIANCES: Appliance[] = [
  { id: 'ac9k', label: 'Điều hòa 9.000 BTU', emoji: '❄️', kw: 0.8, kgPerHour: 0.5 },
  { id: 'ac12k', label: 'Điều hòa 12.000 BTU', emoji: '🌬️', kw: 1.12, kgPerHour: 0.69 },
  { id: 'stove', label: 'Bếp từ / Bình nóng lạnh', emoji: '🍳', kw: 1.8, kgPerHour: 1.11 },
  { id: 'pctv', label: 'Máy tính / TV', emoji: '💻', kw: 0.15, kgPerHour: 0.09 },
  { id: 'fan', label: 'Quạt điện & Đèn', emoji: '💡', kw: 0.08, kgPerHour: 0.05 },
  { id: 'fridge', label: 'Tủ lạnh chạy cả ngày', emoji: '🧊', kw: 0.06, kgPerHour: 0.04 },
];

export const DAILY_LIMIT_KG = 5.5;
export const SOFT_LIMIT_KG = 4.0;

export interface MetActivity {
  id: string;
  label: string;
  emoji: string;
  met: number;
}

export const MET_ACTIVITIES: MetActivity[] = [
  { id: 'waitbus', label: 'Đứng chờ xe buýt', emoji: '🚏', met: 2.0 },
  { id: 'standbus', label: 'Đứng giữ thăng bằng trên xe buýt đông', emoji: '🧍', met: 2.5 },
  { id: 'walk', label: 'Đi bộ', emoji: '🚶', met: 3.5 },
  { id: 'march', label: 'Chạy bộ', emoji: '🏃', met: 7.0 },
];
