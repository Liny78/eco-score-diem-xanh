import {
  FOOD_ITEMS,
  APPLIANCES,
  TRANSPORT_MODES,
  DAILY_LIMIT_KG,
  buildUtilitySnapshot,
  createDefaultHome,
  type HouseholdUnit,
  type UtilityMonthlySnapshot,
} from '@/data/constants';
import { today } from '@/lib/supabase';
import { deleteCloudEntry, pushEntries } from '@/lib/sync';

export type EntryKind = 'travel' | 'meal' | 'power';

export interface DayEntry {
  id: string;
  kind: EntryKind;
  label: string;
  detail: string;
  co2Kg: number;
  createdAt: string;
  /** Số lượng gốc (km, lạng, giờ) để không bị lệch khi label có kèm chú thích */
  qty?: number;
  /** Số người đi chung trên chuyến xe (nếu có) */
  passengers?: number;
  /** Thời gian vận động (phút) cho đi bộ / xe đạp */
  durationMin?: number;
  /** Mã món ăn (phục vụ phân tích dinh dưỡng ở mục Sức khỏe) */
  foodId?: string;
  /** Đánh dấu dòng CO2 nền điện & nước tự động từ hóa đơn tháng */
  isUtilityBase?: boolean;
}

export interface DayRecord {
  day: string;
  entries: DayEntry[];
  totalCo2: number;
  checkedIn: boolean;
  penaltyActive: boolean;
}

// Lưu tối đa 400 ngày (~13 tháng) để đủ xem trọn 365 ngày kể cả năm nhuận
const MAX_DAYS = 400;

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function getActiveUid(): string {
  try {
    const raw = localStorage.getItem('eco_player_account_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as { uid?: string };
      if (parsed.uid && /^\d{8}$/.test(parsed.uid)) return parsed.uid;
    }
  } catch {
    // ignore
  }
  return 'guest';
}

function getStorageKey(): string {
  return `eco_score_history_v2_${getActiveUid()}`;
}

function getSampleKey(): string {
  return `eco_score_sample_seeded_v2_${getActiveUid()}`;
}

function getHomesKey(): string {
  return `eco_score_homes_v1_${getActiveUid()}`;
}

function getUtilitySnapsKey(): string {
  return `eco_score_utility_snaps_v1_${getActiveUid()}`;
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function vnDateStr(offsetDays = 0): string {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
  d.setUTCDate(d.getUTCDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

function loadAll(): Record<string, DayRecord> {
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DayRecord>;
    const cutoffStr = vnDateStr(MAX_DAYS);
    const pruned: Record<string, DayRecord> = {};
    for (const [day, rec] of Object.entries(parsed)) {
      if (day >= cutoffStr) pruned[day] = rec;
    }
    return pruned;
  } catch {
    return {};
  }
}

function saveAll(all: Record<string, DayRecord>) {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(all));
  } catch {
    // ignore quota / private mode
  }
}

export function getDay(day: string): DayRecord {
  const all = loadAll();
  return (
    all[day] ?? {
      day,
      entries: [],
      totalCo2: 0,
      checkedIn: false,
      penaltyActive: false,
    }
  );
}

export function addEntry(day: string, entry: Omit<DayEntry, 'id' | 'createdAt'>): DayRecord {
  const all = loadAll();
  const rec = all[day] ?? { day, entries: [], totalCo2: 0, checkedIn: false, penaltyActive: false };
  const full: DayEntry = {
    ...entry,
    id: uid(),
    createdAt: new Date().toISOString(),
  };
  rec.entries = [full, ...rec.entries];
  rec.totalCo2 = round3(rec.entries.reduce((s, e) => s + e.co2Kg, 0));
  all[day] = rec;
  saveAll(all);
  void pushEntries(day, [full]);
  return rec;
}

export function removeEntry(day: string, entryId: string): DayRecord {
  const all = loadAll();
  const rec = all[day];
  if (!rec) return { day, entries: [], totalCo2: 0, checkedIn: false, penaltyActive: false };
  rec.entries = rec.entries.filter((e) => e.id !== entryId);
  rec.totalCo2 = round3(rec.entries.reduce((s, e) => s + e.co2Kg, 0));
  all[day] = rec;
  saveAll(all);
  void deleteCloudEntry(entryId);
  return rec;
}

export function markCheckedIn(day: string, penalty: boolean): DayRecord {
  const all = loadAll();
  const rec = all[day] ?? { day, entries: [], totalCo2: 0, checkedIn: false, penaltyActive: false };
  rec.checkedIn = true;
  rec.penaltyActive = penalty;
  all[day] = rec;
  saveAll(all);
  return rec;
}

export function getRange(days: number): DayRecord[] {
  const safeDays = Math.min(MAX_DAYS, Math.max(1, Math.round(days)));
  const all = loadAll();
  const out: DayRecord[] = [];
  for (let i = safeDays - 1; i >= 0; i--) {
    const key = vnDateStr(i);
    out.push(all[key] ?? { day: key, entries: [], totalCo2: 0, checkedIn: false, penaltyActive: false });
  }
  return out;
}

export interface MonthSummary {
  /** Định dạng 'YYYY-MM' */
  month: string;
  totalCo2: number;
  daysLogged: number;
  avgCo2: number;
  passedDays: number;
  overDays: number;
  utilitySnapshot: UtilityMonthlySnapshot | null;
}

/** Gom tổng hợp lịch sử theo từng tháng (mặc định 12 tháng gần nhất) */
export function getMonthlySummary(months = 12): MonthSummary[] {
  const all = loadAll();
  const snaps = getUtilitySnapshots();
  const byMonth: Record<string, DayRecord[]> = {};

  for (const rec of Object.values(all)) {
    const m = rec.day.slice(0, 7);
    if (!byMonth[m]) byMonth[m] = [];
    byMonth[m].push(rec);
  }

  const nowVn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const baseYear = nowVn.getUTCFullYear();
  const baseMonth = nowVn.getUTCMonth();

  const out: MonthSummary[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const mKey = new Date(Date.UTC(baseYear, baseMonth - i, 1)).toISOString().slice(0, 7);
    const recs = (byMonth[mKey] ?? []).filter((r) => r.entries.length > 0 || r.totalCo2 > 0);
    const totalCo2 = round3(recs.reduce((s, r) => s + r.totalCo2, 0));
    const daysLogged = recs.length;
    const passedDays = recs.filter((r) => r.totalCo2 <= DAILY_LIMIT_KG).length;
    const overDays = recs.filter((r) => r.totalCo2 > DAILY_LIMIT_KG).length;

    out.push({
      month: mKey,
      totalCo2,
      daysLogged,
      avgCo2: daysLogged > 0 ? round3(totalCo2 / daysLogged) : 0,
      passedDays,
      overDays,
      utilitySnapshot: snaps[mKey] ?? null,
    });
  }
  return out;
}

// ======================================================
// Quản lý nhà ở & bản chốt hóa đơn điện/nước theo tháng
// ======================================================

export function getHomes(): HouseholdUnit[] {
  try {
    const raw = localStorage.getItem(getHomesKey());
    if (raw) {
      const parsed = JSON.parse(raw) as HouseholdUnit[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return [createDefaultHome()];
}

export function getUtilitySnapshots(): Record<string, UtilityMonthlySnapshot> {
  try {
    const raw = localStorage.getItem(getUtilitySnapsKey());
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, UtilityMonthlySnapshot>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return {};
}

/**
 * Lưu cấu hình nhà hiện tại và CHỐT riêng cho tháng được chỉ định (mặc định tháng hiện tại).
 * Đổi từ kiểu tiền sang kWh/m³ ở tháng sau hoàn toàn không làm thay đổi các tháng trước.
 */
export function saveHomes(
  homes: HouseholdUnit[],
  month = today().slice(0, 7),
): UtilityMonthlySnapshot {
  const safeHomes = homes.length > 0 ? homes : [createDefaultHome()];
  try {
    localStorage.setItem(getHomesKey(), JSON.stringify(safeHomes));
  } catch {
    // ignore
  }

  const snap = buildUtilitySnapshot(month, safeHomes);
  const snaps = getUtilitySnapshots();
  snaps[month] = snap;
  try {
    localStorage.setItem(getUtilitySnapsKey(), JSON.stringify(snaps));
  } catch {
    // ignore
  }
  return snap;
}

/** Lấy bản chốt của đúng tháng, hoặc bản chốt gần nhất trước đó ("nhập 1 lần ăn luôn") */
export function getEffectiveUtilitySnapshot(day = today()): UtilityMonthlySnapshot | null {
  const month = day.slice(0, 7);
  const snaps = getUtilitySnapshots();
  if (snaps[month]) return snaps[month];

  const prevMonths = Object.keys(snaps)
    .filter((m) => m <= month)
    .sort();
  if (prevMonths.length === 0) return null;
  return snaps[prevMonths[prevMonths.length - 1]];
}

/**
 * Tự gắn / cập nhật đúng 1 dòng nền điện & nước cho ngày hiện tại (không bao giờ cộng trùng).
 * Trả về deltaKg để trang Ví Xám đồng bộ phần chênh lên EcoContext/Supabase nếu cần.
 */
export function applyUtilityBaseToDay(day = today()): {
  record: DayRecord;
  deltaKg: number;
  snapshot: UtilityMonthlySnapshot | null;
} {
  const snap = getEffectiveUtilitySnapshot(day);
  const all = loadAll();
  const rec = all[day] ?? {
    day,
    entries: [],
    totalCo2: 0,
    checkedIn: false,
    penaltyActive: false,
  };

  const prevTotal = rec.totalCo2;
  const existing = rec.entries.find((e) => e.isUtilityBase);
  const targetKg = snap ? Math.max(0, snap.dailyKgPerPerson) : 0;

  if (targetKg <= 0) {
    if (!existing) {
      return { record: rec, deltaKg: 0, snapshot: snap };
    }
    rec.entries = rec.entries.filter((e) => !e.isUtilityBase);
    rec.totalCo2 = round3(rec.entries.reduce((s, e) => s + e.co2Kg, 0));
    all[day] = rec;
    saveAll(all);
    void deleteCloudEntry(existing.id);
    return { record: rec, deltaKg: round3(rec.totalCo2 - prevTotal), snapshot: snap };
  }

  const modeHint =
    snap!.modesUsed.length === 2
      ? 'Tiền & chỉ số'
      : snap!.modesUsed[0] === 'meter'
        ? 'Theo kWh/m³'
        : 'Theo tiền tháng';
  const detailText = `Nền điện & nước (${snap!.homesCount} nhà · ${modeHint})`;

  if (existing && Math.abs(existing.co2Kg - targetKg) < 0.001 && existing.detail === detailText) {
    return { record: rec, deltaKg: 0, snapshot: snap };
  }

  const baseEntry: DayEntry = {
    id: existing?.id ?? `base-${day}`,
    kind: 'power',
    label: 'Nền ngày',
    detail: detailText,
    co2Kg: round3(targetKg),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    isUtilityBase: true,
  };

  const others = rec.entries.filter((e) => !e.isUtilityBase);
  rec.entries = [...others, baseEntry];
  rec.totalCo2 = round3(rec.entries.reduce((s, e) => s + e.co2Kg, 0));
  all[day] = rec;
  saveAll(all);
  void pushEntries(day, [baseEntry]);

  return { record: rec, deltaKg: round3(rec.totalCo2 - prevTotal), snapshot: snap };
}

export interface DaySummary {
  transportKm: Record<string, number>;
  foodLang: Record<string, number>;
  applianceHours: Record<string, number>;
  totalCo2: number;
}

export function summarizeDay(rec: DayRecord): DaySummary {
  const s: DaySummary = { transportKm: {}, foodLang: {}, applianceHours: {}, totalCo2: rec.totalCo2 };
  for (const e of rec.entries) {
    if (e.isUtilityBase) continue;
    const amount =
      typeof e.qty === 'number'
        ? e.qty
        : Number(e.label.replace(/[^\d.]/g, '')) || 0;
    if (e.kind === 'travel') {
      s.transportKm[e.detail] = (s.transportKm[e.detail] ?? 0) + amount;
    } else if (e.kind === 'meal') {
      s.foodLang[e.detail] = (s.foodLang[e.detail] ?? 0) + amount;
    } else {
      s.applianceHours[e.detail] = (s.applianceHours[e.detail] ?? 0) + amount;
    }
  }
  return s;
}

const SAMPLE_PATTERNS = [
  { base: 2.2, variance: 1.2 },
  { base: 3.8, variance: 1.4 },
  { base: 5.2, variance: 1.8 },
  { base: 6.4, variance: 2.0 },
];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

export function seedSampleHistory() {
  if (localStorage.getItem(getSampleKey())) return;
  const rand = seededRandom(20261203);
  const all = loadAll();
  const todayStr = today();

  for (let i = 45; i >= 1; i--) {
    const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
    d.setUTCDate(d.getUTCDate() - i);
    const day = d.toISOString().slice(0, 10);
    if (day === todayStr) continue;

    const isWeekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    const pattern = isWeekend
      ? pick([2, 3, 3], rand)
      : rand() < 0.55
        ? pick([0, 0, 1], rand)
        : pick([1, 2, 2], rand);
    const { base, variance } = SAMPLE_PATTERNS[pattern];
    const targetCo2 = base + rand() * variance;

    const entries: DayEntry[] = [];
    let acc = 0;

    // Đã khớp index TRANSPORT_MODES mới (0..6): walk, ebike, motorbike, ebus, dbbus, evcar, gascar
    const nTrips = 1 + Math.floor(rand() * 2);
    for (let t = 0; t < nTrips; t++) {
      const modePool = isWeekend ? [2, 4, 5, 6] : [0, 1, 1, 2, 3, 4];
      const mode = TRANSPORT_MODES[pick(modePool, rand)] ?? TRANSPORT_MODES[0];
      const km = Math.round((1 + rand() * 12) * 10) / 10;
      const kg = (km * mode.gramsPerKm) / 1000;
      acc += kg;
      entries.push({
        id: uid(),
        kind: 'travel',
        label: `${km}km`,
        detail: mode.label,
        qty: km,
        co2Kg: round3(kg),
        createdAt: new Date(`${day}T08:${t === 0 ? '12' : '35'}:00`).toISOString(),
      });
      if (acc > targetCo2) break;
    }

    const nMeals = 1 + Math.floor(rand() * 3);
    for (let m = 0; m < nMeals; m++) {
      const food = FOOD_ITEMS[Math.min(FOOD_ITEMS.length - 1, Math.floor(rand() * FOOD_ITEMS.length))];
      const lang = 1 + Math.floor(rand() * 3);
      const kg = lang * food.kgPerLang;
      acc += kg;
      entries.push({
        id: uid(),
        kind: 'meal',
        label: `${lang} lạng`,
        detail: food.label,
        qty: lang,
        foodId: food.id,
        co2Kg: round3(kg),
        createdAt: new Date(`${day}T12:${20 + m * 15}:00`).toISOString(),
      });
      if (acc > targetCo2) break;
    }

    if (acc < targetCo2 + 1) {
      const app = APPLIANCES[Math.floor(rand() * APPLIANCES.length)];
      const hours = Math.round(rand() * 8 * 2) / 2;
      const kg = hours * app.kgPerHour;
      if (kg > 0) {
        acc += kg;
        entries.push({
          id: uid(),
          kind: 'power',
          label: `${hours} giờ`,
          detail: app.label,
          qty: hours,
          co2Kg: round3(kg),
          createdAt: new Date(`${day}T19:30:00`).toISOString(),
        });
      }
    }

    const totalCo2 = round3(entries.reduce((s, e) => s + e.co2Kg, 0));
    all[day] = {
      day,
      entries,
      totalCo2,
      checkedIn: true,
      penaltyActive: totalCo2 > DAILY_LIMIT_KG,
    };
  }

  saveAll(all);
  localStorage.setItem(getSampleKey(), '1');
}
