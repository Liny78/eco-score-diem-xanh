export interface TransportMode {
  id: string;
  label: string;
  emoji: string;
  gramsPerKm: number;
  /** True nếu được chia đều theo số người đi chung trên chuyến xe (không bật cho xe buýt) */
  canShare?: boolean;
  /** True nếu đồng bộ thời gian vận động sang Sức khỏe (đi bộ / xe đạp) */
  showDuration?: boolean;
  /** Tốc độ tham chiếu (km/h) ứng với hệ số gramsPerKm chuẩn */
  refSpeedKmh?: number;
  /** Phát thải nổ máy/điều hòa tăng thêm (g CO2/phút) khi kẹt xe (riêng xe buýt đã tính cho 1 khách) */
  idleGramsPerMin?: number;
}

export const TRANSPORT_MODES: TransportMode[] = [
  { id: 'walk', label: 'Đi bộ / Xe đạp', emoji: '🚲', gramsPerKm: 0, showDuration: true },
  {
    id: 'ebike',
    label: 'Xe máy điện',
    emoji: '🛵',
    gramsPerKm: 18,
    canShare: true,
    refSpeedKmh: 25,
    idleGramsPerMin: 0,
  },
  {
    id: 'motorbike',
    label: 'Xe máy xăng',
    emoji: '🏍️',
    gramsPerKm: 53,
    canShare: true,
    refSpeedKmh: 30,
    idleGramsPerMin: 6,
  },
  {
    id: 'ebus',
    label: 'Xe buýt điện',
    emoji: '🚎',
    gramsPerKm: 30,
    canShare: false,
    refSpeedKmh: 20,
    idleGramsPerMin: 1.5,
  },
  {
    id: 'dbbus',
    label: 'Xe buýt dầu',
    emoji: '🚌',
    gramsPerKm: 90,
    canShare: false,
    refSpeedKmh: 20,
    idleGramsPerMin: 4,
  },
  {
    id: 'evcar',
    label: 'Ô tô điện',
    emoji: '🚙',
    gramsPerKm: 95,
    canShare: true,
    refSpeedKmh: 30,
    idleGramsPerMin: 12,
  },
  {
    id: 'gascar',
    label: 'Ô tô xăng',
    emoji: '🚗',
    gramsPerKm: 185,
    canShare: true,
    refSpeedKmh: 30,
    idleGramsPerMin: 25,
  },
];

export const TRANSPORT_BY_ID: Record<string, TransportMode> = {
  ...Object.fromEntries(TRANSPORT_MODES.map((m) => [m.id, m])),
  // Giữ dự phòng để các bản ghi lịch sử cũ không bị mất nhãn hiển thị
  carpool: {
    id: 'carpool',
    label: 'Ô tô điện đi chung (cũ)',
    emoji: '🚕',
    gramsPerKm: 35,
    canShare: false,
  },
};

export type TrafficStatus = 'default' | 'smooth' | 'normal' | 'jam';

export interface TransportTripEstimate {
  co2Kg: number;
  avgSpeedKmh: number;
  extraMinutes: number;
  trafficDeltaKg: number;
  trafficStatus: TrafficStatus;
}

/** Tính CO2 chuyến đi theo km, số người trên xe và điều chỉnh thêm nếu có nhập thời gian (phút) */
export function estimateTransportTrip(
  modeId: string,
  km: number,
  passengers = 1,
  durationMin?: number,
): TransportTripEstimate {
  const mode = TRANSPORT_BY_ID[modeId];
  if (!mode || !Number.isFinite(km) || km <= 0) {
    return {
      co2Kg: 0,
      avgSpeedKmh: 0,
      extraMinutes: 0,
      trafficDeltaKg: 0,
      trafficStatus: 'default',
    };
  }

  const divisor = mode.canShare ? Math.max(1, Math.round(passengers || 1)) : 1;
  const baseGrams = mode.gramsPerKm * km;
  const baseKg = baseGrams / divisor / 1000;

  const hasDuration = typeof durationMin === 'number' && Number.isFinite(durationMin) && durationMin > 0;
  const avgSpeedKmh = hasDuration ? km / (durationMin / 60) : 0;

  if (mode.gramsPerKm === 0 || !hasDuration || !mode.refSpeedKmh) {
    return {
      co2Kg: baseKg,
      avgSpeedKmh,
      extraMinutes: 0,
      trafficDeltaKg: 0,
      trafficStatus: 'default',
    };
  }

  const expectedMin = (km / mode.refSpeedKmh) * 60;
  const idlePerMin = mode.idleGramsPerMin ?? 0;

  let totalGrams = baseGrams;
  let extraMinutes = 0;
  let trafficStatus: TrafficStatus = 'normal';

  if (durationMin > expectedMin * 1.15 && idlePerMin > 0) {
    // Chặn tối đa 120 phút kẹt xe để tránh nhập nhầm làm vọt số quá lớn
    extraMinutes = Math.min(120, Math.round(durationMin - expectedMin));
    totalGrams = baseGrams + extraMinutes * idlePerMin;
    trafficStatus = avgSpeedKmh < mode.refSpeedKmh * 0.65 ? 'jam' : 'normal';
  } else if (idlePerMin > 0 && avgSpeedKmh >= mode.refSpeedKmh * 1.4 && avgSpeedKmh <= 90) {
    // Đường thoáng chạy đều (≤ 90 km/h) => giảm nhẹ 10% do không phải dừng chờ đèn đỏ
    totalGrams = baseGrams * 0.9;
    trafficStatus = 'smooth';
  } else {
    trafficStatus = 'normal';
  }

  const co2Kg = totalGrams / divisor / 1000;
  return {
    co2Kg,
    avgSpeedKmh,
    extraMinutes,
    trafficDeltaKg: co2Kg - baseKg,
    trafficStatus,
  };
}

export function calcTransportKg(
  modeId: string,
  km: number,
  passengers = 1,
  durationMin?: number,
): number {
  return estimateTransportTrip(modeId, km, passengers, durationMin).co2Kg;
}

export type FoodGroup = 'protein' | 'plant_protein' | 'carb' | 'veggie';

export interface FoodItem {
  id: string;
  label: string;
  emoji: string;
  kgPerLang: number;
  group: FoodGroup;
  /** Giá trị dinh dưỡng ước tính tham khảo trên 1 lạng (100g) */
  kcalPerLang: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  fiberG: number;
}

export const FOOD_ITEMS: FoodItem[] = [
  {
    id: 'beef',
    label: 'Thịt bò',
    emoji: '🥩',
    kgPerLang: 6.0,
    group: 'protein',
    kcalPerLang: 200,
    proteinG: 21,
    carbG: 0,
    fatG: 12,
    fiberG: 0,
  },
  {
    id: 'seafood',
    label: 'Hải sản / Tôm cá',
    emoji: '🦐',
    kgPerLang: 1.2,
    group: 'protein',
    kcalPerLang: 115,
    proteinG: 20,
    carbG: 1,
    fatG: 3,
    fiberG: 0,
  },
  {
    id: 'pork',
    label: 'Thịt heo',
    emoji: '🐖',
    kgPerLang: 0.72,
    group: 'protein',
    kcalPerLang: 210,
    proteinG: 19,
    carbG: 0,
    fatG: 15,
    fiberG: 0,
  },
  {
    id: 'poultry',
    label: 'Thịt gà / vịt',
    emoji: '🍗',
    kgPerLang: 0.61,
    group: 'protein',
    kcalPerLang: 165,
    proteinG: 21,
    carbG: 0,
    fatG: 9,
    fiberG: 0,
  },
  {
    id: 'egg',
    label: 'Trứng',
    emoji: '🥚',
    kgPerLang: 0.47,
    group: 'protein',
    kcalPerLang: 145,
    proteinG: 13,
    carbG: 1,
    fatG: 10,
    fiberG: 0,
  },
  {
    id: 'rice',
    label: 'Cơm / Bún / Phở',
    emoji: '🍚',
    kgPerLang: 0.16,
    group: 'carb',
    kcalPerLang: 130,
    proteinG: 2.7,
    carbG: 28,
    fatG: 0.3,
    fiberG: 0.4,
  },
  {
    id: 'tofu',
    label: 'Đậu phụ / Hạt',
    emoji: '🫘',
    kgPerLang: 0.1,
    group: 'plant_protein',
    kcalPerLang: 95,
    proteinG: 9,
    carbG: 3,
    fatG: 5,
    fiberG: 1.5,
  },
  {
    id: 'veggie',
    label: 'Rau xanh / Củ quả',
    emoji: '🥬',
    kgPerLang: 0.05,
    group: 'veggie',
    kcalPerLang: 30,
    proteinG: 2,
    carbG: 5,
    fatG: 0.3,
    fiberG: 2.5,
  },
];

// Hệ số phát thải lưới điện Việt Nam: 0.6187 kg CO2/kWh
export const GRID_FACTOR = 0.6187;
// Hệ số nước sạch sinh hoạt ước tính tham khảo: kg CO2/m³ (có thể điều chỉnh)
export const WATER_FACTOR = 0.35;

/** 'meter' = nhập trực tiếp kWh/m³ | 'bill' = nhập tiền tháng + đơn giá tại nơi sống */
export type UtilityInputMode = 'meter' | 'bill';

export interface HouseholdUnit {
  id: string;
  name: string;
  inputMode: UtilityInputMode;
  members: number;
  /** Trọng số số ngày ở thực tế (vd: trọ 5, quê 2; hoặc 1 và 1 nếu ở luân phiên 50/50) */
  daysWeight: number;

  // Chế độ 1: nhập trực tiếp chỉ số trên hóa đơn
  kwhPerMonth: number;
  waterM3PerMonth: number;

  // Chế độ 2: nhập tổng tiền tháng (VNĐ) + đơn giá tại nơi sống (VNĐ/kWh, VNĐ/m³)
  elecBillVnd: number;
  elecUnitPrice: number;
  waterBillVnd: number;
  waterUnitPrice: number;
}

export interface ResolvedHomeUtility {
  kwhPerMonth: number;
  waterM3PerMonth: number;
  monthlyKg: number;
  dailyKgPerPerson: number;
}

/** Bản chốt bất biến theo tháng (lưu vào lịch sử để đổi chế độ tháng sau không ảnh hưởng tháng cũ) */
export interface UtilityMonthlySnapshot {
  /** Định dạng 'YYYY-MM', ví dụ '2026-12' */
  month: string;
  dailyKgPerPerson: number;
  kwhPerPersonPerMonth: number;
  waterM3PerPersonPerMonth: number;
  modesUsed: UtilityInputMode[];
  homesCount: number;
  updatedAt: number;
}

function safePos(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function createDefaultHome(id = 'home-1', name = 'Nhà chính'): HouseholdUnit {
  return {
    id,
    name,
    inputMode: 'bill',
    members: 1,
    daysWeight: 1,
    kwhPerMonth: 0,
    waterM3PerMonth: 0,
    elecBillVnd: 0,
    elecUnitPrice: 0,
    waterBillVnd: 0,
    waterUnitPrice: 0,
  };
}

/** Quy đổi 1 nơi ở về chung đơn vị chuẩn (kWh, m³, kg CO2/người/ngày) */
export function resolveHomeUtility(home: HouseholdUnit): ResolvedHomeUtility {
  const members = Math.max(1, Math.round(home.members || 1));

  let kwhPerMonth = 0;
  let waterM3PerMonth = 0;

  if (home.inputMode === 'meter') {
    kwhPerMonth = safePos(home.kwhPerMonth);
    waterM3PerMonth = safePos(home.waterM3PerMonth);
  } else {
    const elecPrice = safePos(home.elecUnitPrice);
    const waterPrice = safePos(home.waterUnitPrice);
    kwhPerMonth = elecPrice > 0 ? safePos(home.elecBillVnd) / elecPrice : 0;
    waterM3PerMonth = waterPrice > 0 ? safePos(home.waterBillVnd) / waterPrice : 0;
  }

  const monthlyKg = kwhPerMonth * GRID_FACTOR + waterM3PerMonth * WATER_FACTOR;
  const dailyKgPerPerson = monthlyKg / 30 / members;

  return { kwhPerMonth, waterM3PerMonth, monthlyKg, dailyKgPerPerson };
}

/** Tính CO2 nền điện + nước mỗi ngày (kg/người/ngày), tự chia gia quyền nếu có nhiều nơi ở */
export function calcDailyUtilityKg(homes: HouseholdUnit[]): number {
  const valid = homes.filter((h) => safePos(h.daysWeight) > 0);
  if (valid.length === 0) return 0;

  const totalWeight = valid.reduce((sum, h) => sum + safePos(h.daysWeight), 0);
  if (totalWeight <= 0) return 0;

  const weightedSum = valid.reduce((sum, h) => {
    const resolved = resolveHomeUtility(h);
    return sum + resolved.dailyKgPerPerson * safePos(h.daysWeight);
  }, 0);

  return Math.round((weightedSum / totalWeight) * 100) / 100;
}

/** Tạo bản chốt cho 1 tháng cụ thể để lưu vào lịch sử — đổi chế độ tháng sau không làm lệch tháng cũ */
export function buildUtilitySnapshot(
  month: string,
  homes: HouseholdUnit[],
): UtilityMonthlySnapshot {
  const valid = homes.filter((h) => safePos(h.daysWeight) > 0);
  const totalWeight = valid.reduce((sum, h) => sum + safePos(h.daysWeight), 0);

  if (valid.length === 0 || totalWeight <= 0) {
    return {
      month,
      dailyKgPerPerson: 0,
      kwhPerPersonPerMonth: 0,
      waterM3PerPersonPerMonth: 0,
      modesUsed: [],
      homesCount: 0,
      updatedAt: Date.now(),
    };
  }

  let kwhSum = 0;
  let waterSum = 0;
  let dailyKgSum = 0;
  const modeSet = new Set<UtilityInputMode>();

  for (const h of valid) {
    const w = safePos(h.daysWeight);
    const members = Math.max(1, Math.round(h.members || 1));
    const resolved = resolveHomeUtility(h);
    kwhSum += (resolved.kwhPerMonth / members) * w;
    waterSum += (resolved.waterM3PerMonth / members) * w;
    dailyKgSum += resolved.dailyKgPerPerson * w;
    modeSet.add(h.inputMode);
  }

  return {
    month,
    dailyKgPerPerson: Math.round((dailyKgSum / totalWeight) * 100) / 100,
    kwhPerPersonPerMonth: Math.round((kwhSum / totalWeight) * 10) / 10,
    waterM3PerPersonPerMonth: Math.round((waterSum / totalWeight) * 10) / 10,
    modesUsed: Array.from(modeSet),
    homesCount: valid.length,
    updatedAt: Date.now(),
  };
}

export interface Appliance {
  id: string;
  label: string;
  emoji: string;
  kw: number;
  kgPerHour: number;
}

// Giữ lại để tương thích ngược với giao diện cũ trước khi chuyển hẳn sang hóa đơn tháng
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
