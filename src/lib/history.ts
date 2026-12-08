import { FOOD_ITEMS, APPLIANCES, TRANSPORT_MODES } from '@/data/constants';

export type EntryKind = 'travel' | 'meal' | 'power';

export interface DayEntry {
  id: string;
  kind: EntryKind;
  /** display label, e.g. "Xe máy xăng 5km" */
  label: string;
  detail: string;
  co2Kg: number;
  createdAt: string; // ISO datetime
}

export interface DayRecord {
  day: string; // YYYY-MM-DD
  entries: DayEntry[];
  totalCo2: number;
  checkedIn: boolean;
  penaltyActive: boolean;
}

const STORAGE_KEY = 'eco_score_history_v1';
const SAMPLE_KEY = 'eco_score_sample_seeded_v1';
const MAX_DAYS = 90;

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadAll(): Record<string, DayRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DayRecord>;
    // prune entries older than 90 days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - MAX_DAYS);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // storage full — ignore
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
  rec.totalCo2 = rec.entries.reduce((s, e) => s + e.co2Kg, 0);
  all[day] = rec;
  saveAll(all);
  return rec;
}

export function removeEntry(day: string, entryId: string): DayRecord {
  const all = loadAll();
  const rec = all[day];
  if (!rec) return { day, entries: [], totalCo2: 0, checkedIn: false, penaltyActive: false };
  rec.entries = rec.entries.filter((e) => e.id !== entryId);
  rec.totalCo2 = rec.entries.reduce((s, e) => s + e.co2Kg, 0);
  all[day] = rec;
  saveAll(all);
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
  const all = loadAll();
  const out: DayRecord[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    out.push(all[key] ?? { day: key, entries: [], totalCo2: 0, checkedIn: false, penaltyActive: false });
  }
  return out;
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
    const amount = Number(e.label.replace(/[^\d.]/g, '')) || 0;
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

// ---------- 45-day sample data (does not touch today) ----------
const SAMPLE_PATTERNS = [
  { base: 2.2, variance: 1.2 },   // green days
  { base: 3.8, variance: 1.4 },   // medium
  { base: 5.2, variance: 1.8 },   // near limit
  { base: 6.4, variance: 2.0 },   // over limit
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function seedSampleHistory() {
  if (localStorage.getItem(SAMPLE_KEY)) return;
  const rand = seededRandom(20261203);
  const all = loadAll();
  const todayStr = new Date().toISOString().slice(0, 10);

  for (let i = 45; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const day = d.toISOString().slice(0, 10);
    if (day === todayStr) continue;

    // weekend = more car use
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const pattern = isWeekend ? pick([2, 3, 3]) : rand() < 0.55 ? pick([0, 0, 1]) : pick([1, 2, 2]);
    const { base, variance } = SAMPLE_PATTERNS[pattern];
    const targetCo2 = base + rand() * variance;

    const entries: DayEntry[] = [];
    let acc = 0;

    // 1-2 transport entries
    const nTrips = 1 + Math.floor(rand() * 2);
    for (let t = 0; t < nTrips; t++) {
      const modePool = isWeekend
        ? [2, 4, 5, 6, 7]
        : [0, 1, 1, 2, 3, 4];
      const mode = TRANSPORT_MODES[pick(modePool)];
      const km = Math.round((1 + rand() * 12) * 10) / 10;
      const kg = (km * mode.gramsPerKm) / 1000;
      acc += kg;
      entries.push({
        id: uid(),
        kind: 'travel',
        label: `${km}km`,
        detail: mode.label,
        co2Kg: kg,
        createdAt: new Date(`${day}T08:${t === 0 ? '12' : '35'}:00`).toISOString(),
      });
      if (acc > targetCo2) break;
    }

    // 1-3 meals
    const nMeals = 1 + Math.floor(rand() * 3);
    for (let m = 0; m < nMeals; m++) {
      const food = FOOD_ITEMS[Math.min(FOOD_ITEMS.length - 1, Math.floor(rand() * FOOD_ITEMS.length))];
      const lang = 1 + Math.floor(rand() * 3);
      const kg = (lang * food.kgPerLang) / 1;
      acc += kg;
      entries.push({
        id: uid(),
        kind: 'meal',
        label: `${lang} lạng`,
        detail: food.label,
        co2Kg: kg,
        createdAt: new Date(`${day}T12:${20 + m * 15}:00`).toISOString(),
      });
      if (acc > targetCo2) break;
    }

    // power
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
          co2Kg: kg,
          createdAt: new Date(`${day}T19:30:00`).toISOString(),
        });
      }
    }

    const totalCo2 = entries.reduce((s, e) => s + e.co2Kg, 0);
    all[day] = {
      day,
      entries,
      totalCo2,
      checkedIn: true,
      penaltyActive: totalCo2 > 5.5,
    };
  }

  saveAll(all);
  localStorage.setItem(SAMPLE_KEY, '1');
}
