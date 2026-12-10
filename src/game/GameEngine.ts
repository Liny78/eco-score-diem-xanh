import type { GameStateData } from '@/lib/gameTypes';

export type CustomerType = 'dog' | 'cat' | 'hedgehog' | 'sparrow' | 'rabbit' | 'panda' | 'fox';
export type RoomKind = 'dining' | 'kitchen';
export type LitterKind = 'bottle' | 'paper' | 'banana';

export const CUSTOMER_TYPES: { type: CustomerType; label: string }[] = [
  { type: 'dog', label: 'Chó vàng' },
  { type: 'cat', label: 'Mèo mướp' },
  { type: 'hedgehog', label: 'Nhím' },
  { type: 'sparrow', label: 'Chim sẻ' },
  { type: 'rabbit', label: 'Thỏ' },
  { type: 'panda', label: 'Gấu trúc' },
  { type: 'fox', label: 'Cáo đỏ' },
];

export const DISHES = [
  { id: 'pho', label: 'Phở Bò', price: 12, unlockCost: 0, minLevel: 1 },
  { id: 'bun', label: 'Bún Chả', price: 16, unlockCost: 45, minLevel: 2 },
  { id: 'banhmi', label: 'Bánh Mì', price: 20, unlockCost: 85, minLevel: 4 },
  { id: 'banhbao', label: 'Bánh Bao', price: 25, unlockCost: 130, minLevel: 7 },
  { id: 'goicuon', label: 'Gỏi Cuốn', price: 32, unlockCost: 190, minLevel: 12 },
  { id: 'banhxeo', label: 'Bánh Xèo', price: 40, unlockCost: 270, minLevel: 18 },
  { id: 'comtam', label: 'Cơm Tấm', price: 50, unlockCost: 380, minLevel: 26 },
  { id: 'lau', label: 'Lẩu Nấm Xanh', price: 68, unlockCost: 550, minLevel: 35 },
] as const;

export type DishId = (typeof DISHES)[number]['id'];

export const MAX_STAFF_LEVEL = 15;
export const SALARY_INTERVAL_MS = 7 * 60 * 60 * 1000; // 7 giờ

export interface StaffDef {
  id: string;
  label: string;
  zone: 'dining' | 'kitchen' | 'both';
  zoneLabel: string;
  minLevel: number;
  hireCost: number;
  desc: string;
}

export const STAFF_TYPES: StaffDef[] = [
  {
    id: 'greeter',
    label: 'Cún Lễ Tân',
    zone: 'dining',
    zoneLabel: 'Phòng ăn',
    minLevel: 1,
    hireCost: 90,
    desc: 'Đi lại đón khách ở phòng ăn, tăng tốc gọi khách & +5% tip/cấp',
  },
  {
    id: 'waiter',
    label: 'Mèo Phục Vụ',
    zone: 'dining',
    zoneLabel: 'Phòng ăn',
    minLevel: 2,
    hireCost: 120,
    desc: 'Tự nhận đơn của khách & bưng món nhanh (+8% tốc độ/cấp)',
  },
  {
    id: 'cleaner',
    label: 'Corgi Dọn Dẹp',
    zone: 'both',
    zoneLabel: 'Cả 2 gian',
    minLevel: 3,
    hireCost: 150,
    desc: 'Đi lại 2 gian quét vỏ chai/giấy/vỏ chuối, gom Tre & tìm Tre rơi',
  },
  {
    id: 'cashier',
    label: 'Cáo Thu Ngân',
    zone: 'dining',
    zoneLabel: 'Phòng ăn',
    minLevel: 4,
    hireCost: 180,
    desc: 'Trực quầy thu ngân phòng ăn, tăng +12% tiền tip mỗi cấp',
  },
  {
    id: 'chef2',
    label: 'Đầu Bếp Gấu',
    zone: 'kitchen',
    zoneLabel: 'Gian bếp',
    minLevel: 5,
    hireCost: 260,
    desc: 'Đứng bếp nấu nhanh hơn (+10% tốc độ/cấp) & +12% giá món',
  },
  {
    id: 'auxchef',
    label: 'Phụ Bếp Thỏ',
    zone: 'kitchen',
    zoneLabel: 'Gian bếp',
    minLevel: 8,
    hireCost: 310,
    desc: 'Đi lại lấy đồ từ tủ lạnh & kệ gia vị, giảm thời gian nấu & rớt thêm Tre',
  },
  {
    id: 'bard',
    label: 'Nhạc Công Sẻ',
    zone: 'dining',
    zoneLabel: 'Phòng ăn',
    minLevel: 10,
    hireCost: 340,
    desc: 'Biểu diễn ở phòng ăn, khách vui vẻ thưởng thêm +2 XP & tip/cấp',
  },
];

export type StaffId = (typeof STAFF_TYPES)[number]['id'];

export function getStaffSalaryCost(currentStaffLevel: number): number | null {
  if (currentStaffLevel >= MAX_STAFF_LEVEL) return null;
  // Khởi điểm 1.000 Tre (1 nghìn cây tre), mỗi lần trả gấp đôi lên: 1k -> 2k -> 4k -> 8k...
  return 1000 * Math.pow(2, Math.max(0, currentStaffLevel - 1));
}

export const UPGRADES = [
  {
    id: 'tablesLevel',
    label: 'Bàn ghế tre',
    maxLevel: 15,
    baseCost: 70,
    stepCost: 55,
    desc: 'Thêm chỗ ngồi, khăn trải bàn & tăng 12% tip mỗi cấp',
  },
  {
    id: 'counterLevel',
    label: 'Quầy thu ngân',
    maxLevel: 15,
    baseCost: 85,
    stepCost: 65,
    desc: 'Tăng tốc phục vụ & thêm đồ bày quầy',
  },
  {
    id: 'decorLevel',
    label: 'Trang trí quán',
    maxLevel: 15,
    baseCost: 80,
    stepCost: 60,
    desc: 'Thêm lồng đèn, cây xanh, tranh treo & tăng XP nhận được',
  },
] as const;

export type UpgradeId = (typeof UPGRADES)[number]['id'];

export function getUpgradeCost(u: (typeof UPGRADES)[number], currentLevel: number): number | null {
  if (currentLevel >= u.maxLevel) return null;
  return u.baseCost + (currentLevel - 1) * u.stepCost;
}

export const MAX_STOVES = 4;
export const STOVE_BUY_COSTS = [0, 140, 320, 650]; // Giá mua bếp thứ 2, 3, 4

export function getNextStoveCost(currentStoves: number): number | null {
  if (currentStoves >= MAX_STOVES) return null;
  return STOVE_BUY_COSTS[currentStoves] ?? 650;
}

export function getKitchenItemCost(
  kind: 'kitchenLevel' | 'fridgeLevel' | 'shelfLevel',
  currentLevel: number,
): number | null {
  if (currentLevel >= 15) return null;
  if (kind === 'kitchenLevel') {
    return 95 + (currentLevel - 1) * 75;
  }
  if (kind === 'fridgeLevel') {
    return currentLevel === 0 ? 110 : 120 + currentLevel * 70;
  }
  return currentLevel === 0 ? 95 : 105 + currentLevel * 65;
}

interface Customer {
  id: number;
  type: CustomerType;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  state: 'entering' | 'ordering' | 'waiting_food' | 'eating' | 'fleeing' | 'leaving';
  dish: DishId;
  eatTimer: number;
  cookElapsed: number;
  cookDuration: number;
  assignedStove: number; // -1 = chưa vào bếp
  bubbleTimer: number;
  bubbleText: string | null;
  speed: number;
  seatedTable: number;
  walkPhase: number;
  outfitColor: string;
  hatStyle: 'none' | 'nonla' | 'scarf' | 'ribbon';
}

interface StaffActor {
  id: StaffId;
  room: RoomKind;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  walkPhase: number;
  waitTimer: number;
  carryingDish: boolean;
}

interface LitterItem {
  id: number;
  room: RoomKind;
  kind: LitterKind;
  x: number;
  y: number;
  rotation: number;
}

interface Coin {
  room: RoomKind;
  x: number;
  y: number;
  vy: number;
  vx: number;
  value: number;
  collected: boolean;
  big?: boolean;
}

interface Smoke {
  room: RoomKind;
  x: number;
  y: number;
  r: number;
  alpha: number;
  color: string;
}

interface Sparkle {
  x: number;
  y: number;
  life: number;
  size: number;
}

export type EventKind = 'tycoon' | 'skunk' | 'thief';

interface GameEvent {
  kind: EventKind;
  x: number;
  y: number;
  timer: number;
  taps: number;
  hits: number;
  speed: number;
  fleeing: boolean;
  sparkleTimer: number;
  direction: 1 | -1;
  targetXSafe?: number;
}

export const TYCOON_TAP_TIME = 10;
export const SKUNK_HITS_NEEDED = 3;

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const LAST_TYCOON_STORAGE_KEY = 'eco_last_tycoon_at';

const TABLE_POSITIONS = [
  { x: 105, y: 245 },
  { x: 265, y: 245 },
  { x: 425, y: 245 },
  { x: 105, y: 338 },
  { x: 265, y: 338 },
  { x: 425, y: 338 },
  { x: 540, y: 285 },
  { x: 540, y: 365 },
];

const STOVE_POSITIONS = [
  { x: 215, y: 210 },
  { x: 315, y: 210 },
  { x: 415, y: 210 },
  { x: 515, y: 210 },
];

const OUTFIT_COLORS = ['#E86A5B', '#5B9BD5', '#7FB069', '#E8A838', '#9B72CF', '#E07A9B', '#48A9A6'];

const CANVAS_W = 640;
const CANVAS_H = 420;
const FLOOR_Y = 408;

export interface GameCallbacks {
  onCoins: (n: number) => void;
  onStars: (n: number) => void;
  onXp?: (xp: number) => void;
  onEvent?: (kind: EventKind) => void;
  onEventEnd?: (kind: EventKind, resolved: 'success' | 'fail') => void;
  getState: () => GameStateData & { penalty: boolean; co2OverBy?: number };
}

export class GameEngine {
  private ctx: CanvasRenderingContext2D | null = null;
  private raf = 0;
  private last = 0;
  private room: RoomKind = 'dining';
  private customers: Customer[] = [];
  private staffActors: Map<StaffId, StaffActor> = new Map();
  private litters: LitterItem[] = [];
  private coins: Coin[] = [];
  private smokes: Smoke[] = [];
  private sparkles: Sparkle[] = [];
  private nextId = 1;
  private cleanerTimer = 0;
  private greeterTimer = 0;
  private eventCooldown = 10;
  public servedTotal = 0;
  public activeEvent: GameEvent | null = null;
  public onTapFeedback: ((msg: string) => void) | null = null;
  public onRoomChange: ((room: RoomKind) => void) | null = null;

  constructor(private cb: GameCallbacks) {}

  attach(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  getRoom(): RoomKind {
    return this.room;
  }

  setRoom(next: RoomKind) {
    if (this.room === next) return;
    this.room = next;
    this.onRoomChange?.(next);
  }

  start() {
    this.last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(50, t - this.last) / 1000;
      this.last = t;
      this.update(dt);
      if (this.ctx) this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  private getEffectiveStaffLevel(id: StaffId): number {
    const st = this.cb.getState();
    if (!st.staff.includes(id)) return 0;
    const rawLv = st.staffLevels?.[id] ?? 1;
    if (rawLv >= MAX_STAFF_LEVEL) return MAX_STAFF_LEVEL;
    const dueAt = st.staffNextPayAt?.[id] ?? 0;
    if (dueAt > 0 && Date.now() >= dueAt) {
      // Đang quá hạn 7h chờ trả lương -> hoạt động cầm chừng mức 0.4
      return 0.4;
    }
    return rawLv;
  }

  private isStaffOverdue(id: StaffId): boolean {
    const st = this.cb.getState();
    if (!st.staff.includes(id)) return false;
    const rawLv = st.staffLevels?.[id] ?? 1;
    if (rawLv >= MAX_STAFF_LEVEL) return false;
    const dueAt = st.staffNextPayAt?.[id] ?? 0;
    return dueAt > 0 && Date.now() >= dueAt;
  }

  spawnThief(overByKg: number) {
    if (this.activeEvent) return;
    const speed = 90 + Math.min(160, overByKg * 40);
    this.activeEvent = {
      kind: 'thief',
      x: -40,
      y: 300,
      timer: 0,
      taps: 0,
      hits: 8,
      speed,
      fleeing: false,
      sparkleTimer: 0,
      direction: 1,
    };
    this.cb.onEvent?.('thief');
  }

  private canSpawnTycoon(): boolean {
    try {
      const raw = localStorage.getItem(LAST_TYCOON_STORAGE_KEY);
      if (!raw) return true;
      const last = Number(raw);
      if (!Number.isFinite(last)) return true;
      return Date.now() - last >= SEVEN_DAYS_MS;
    } catch {
      return true;
    }
  }

  private markTycoonSpawned() {
    try {
      localStorage.setItem(LAST_TYCOON_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  }

  private spawnRandomEvent() {
    if (this.activeEvent) return;
    const roll = Math.random();

    if (roll < 0.48) {
      if (!this.canSpawnTycoon()) {
        this.eventCooldown = 14 + Math.random() * 10;
        return;
      }
      this.markTycoonSpawned();
      this.activeEvent = {
        kind: 'tycoon',
        x: -50,
        y: 240,
        timer: 0,
        taps: 0,
        hits: 0,
        speed: 80,
        fleeing: false,
        sparkleTimer: 0,
        direction: 1,
        targetXSafe: 320,
      };
      this.cb.onEvent?.('tycoon');
      return;
    }

    this.activeEvent = {
      kind: 'skunk',
      x: -40,
      y: 260,
      timer: 0,
      taps: 0,
      hits: SKUNK_HITS_NEEDED,
      speed: 60,
      fleeing: false,
      sparkleTimer: 0,
      direction: 1,
    };
    this.cb.onEvent?.('skunk');
  }

  private acceptCustomerOrder(c: Customer, byStaff = false) {
    if (c.state !== 'ordering') return;
    const st = this.cb.getState();
    const chefLv = this.getEffectiveStaffLevel('chef2');
    const auxLv = this.getEffectiveStaffLevel('auxchef');
    const waiterLv = this.getEffectiveStaffLevel('waiter');
    const kitchenSpeed = 1 + ((st.kitchenLevel || 1) - 1) * 0.08;
    const shelfSpeed = 1 + (st.shelfLevel || 0) * 0.06;
    const staffSpeed = 1 + chefLv * 0.08 + auxLv * 0.06 + waiterLv * 0.05;

    // Thời gian gốc 5 giây, giảm dần khi nâng cấp bếp & nhân viên (tối thiểu 1.2s)
    const duration = Math.max(1.2, 5.0 / (kitchenSpeed * shelfSpeed * staffSpeed));

    c.state = 'waiting_food';
    c.cookElapsed = 0;
    c.cookDuration = duration;
    c.assignedStove = -1;
    const dishObj = DISHES.find((d) => d.id === c.dish) ?? DISHES[0];
    c.bubbleText = `Đang nấu ${dishObj.label}...`;
    c.bubbleTimer = 999;

    if (!byStaff) {
      this.sparkles.push({ x: c.x, y: c.y - 38, life: 0.7, size: 18 });
      this.onTapFeedback?.(`🍳 Đã nhận đơn ${dishObj.label} (${duration.toFixed(1)}s)!`);
    }
  }

  private cleanLitter(litterId: number, byStaff = false) {
    const idx = this.litters.findIndex((l) => l.id === litterId);
    if (idx === -1) return;
    const [item] = this.litters.splice(idx, 1);
    const st = this.cb.getState();
    const cleanerLv = this.getEffectiveStaffLevel('cleaner');
    const shelfLv = st.shelfLevel || 0;

    // Cơ hội tìm thấy Tre Xanh rơi khi dọn rác
    const findChance = 0.35 + cleanerLv * 0.035 + shelfLv * 0.02;
    if (Math.random() < findChance) {
      const bonusTre = 3 + Math.floor(Math.random() * 5) + Math.floor(cleanerLv * 0.8);
      this.coins.push({
        room: item.room,
        x: item.x,
        y: item.y - 10,
        vy: -90,
        vx: 0,
        value: bonusTre,
        collected: false,
      });
      if (!byStaff) {
        this.onTapFeedback?.(`♻️ Dọn sạch rác & nhặt được +${bonusTre} Tre rơi!`);
      }
    } else if (!byStaff) {
      this.cb.onXp?.(2);
      this.onTapFeedback?.('♻️ Đã dọn sạch rác giữ quán xanh (+2 XP)!');
    }
    this.sparkles.push({ x: item.x, y: item.y, life: 0.6, size: 16 });
  }

  handleTap(x: number, y: number): { kind: EventKind | 'order' | 'litter' | 'room' | 'coin'; hit: boolean } | null {
    // 1. Nút chuyển phòng (Phòng ăn -> bấm mũi tên sang phải sang Bếp; Bếp -> mũi tên sang trái về Phòng ăn)
    if (this.room === 'dining' && x >= CANVAS_W - 68 && y >= 175 && y <= 255) {
      this.setRoom('kitchen');
      return { kind: 'room', hit: true };
    }
    if (this.room === 'kitchen' && x <= 68 && y >= 175 && y <= 255) {
      this.setRoom('dining');
      return { kind: 'room', hit: true };
    }

    // 2. Sự kiện đặc biệt ở Phòng ăn
    if (this.room === 'dining') {
      const ev = this.activeEvent;
      if (ev && !ev.fleeing) {
        const radius = ev.kind === 'tycoon' ? 48 : 36;
        if (Math.hypot(x - ev.x, y - ev.y) <= radius) {
          if (ev.kind === 'tycoon') {
            ev.taps++;
            ev.sparkleTimer = 0.2;
            for (let i = 0; i < 3; i++) {
              this.coins.push({
                room: 'dining',
                x: ev.x + (Math.random() * 60 - 30),
                y: ev.y + 20,
                vy: -150 - Math.random() * 80,
                vx: Math.random() * 60 - 30,
                value: 5 + Math.floor(Math.random() * 8),
                collected: false,
                big: true,
              });
            }
            if (ev.taps % 6 === 0) this.cb.onStars(1);
            return { kind: 'tycoon', hit: true };
          }
          if (ev.kind === 'skunk') {
            ev.taps++;
            if (ev.taps >= ev.hits) {
              this.cb.onXp?.(18);
              this.resolveEvent('success');
            }
            return { kind: 'skunk', hit: true };
          }
          if (ev.kind === 'thief') {
            ev.taps++;
            ev.hits--;
            if (ev.hits <= 0) {
              this.cb.onXp?.(22);
              this.resolveEvent('success');
            }
            return { kind: 'thief', hit: true };
          }
        }
      }

      // 3. Bấm vào lời gọi đơn / khách đang gọi món để bắt đầu nấu (5s)
      for (const c of this.customers) {
        if (c.state === 'ordering') {
          const hitBubble = Math.abs(x - c.x) <= 68 && y >= c.y - 88 && y <= c.y + 24;
          if (hitBubble) {
            this.acceptCustomerOrder(c, false);
            return { kind: 'order', hit: true };
          }
        }
      }
    }

    // 4. Bấm nhặt rác trên sàn (vỏ chai nước, giấy, vỏ chuối)
    for (const l of this.litters) {
      if (l.room === this.room && Math.hypot(x - l.x, y - l.y) <= 26) {
        this.cleanLitter(l.id, false);
        return { kind: 'litter', hit: true };
      }
    }

    // 5. Bấm nhặt trực tiếp Tre rơi trên sàn
    for (let i = 0; i < this.coins.length; i++) {
      const coin = this.coins[i];
      if (!coin.collected && coin.room === this.room && Math.hypot(x - coin.x, y - coin.y) <= 24) {
        coin.collected = true;
        this.coins.splice(i, 1);
        this.cb.onCoins(coin.value);
        this.onTapFeedback?.(`🎋 +${coin.value} Tre Xanh!`);
        return { kind: 'coin', hit: true };
      }
    }

    return null;
  }

  private resolveEvent(resolved: 'success' | 'fail') {
    const ev = this.activeEvent;
    if (!ev) return;
    this.cb.onEventEnd?.(ev.kind, resolved);
    ev.fleeing = true;
    if (ev.kind === 'tycoon') {
      this.cb.onXp?.(25);
      this.coins.push({
        room: 'dining',
        x: ev.x,
        y: ev.y + 20,
        vy: -200,
        vx: 0,
        value: 60,
        collected: false,
        big: true,
      });
      this.sparkles.push({ x: ev.x, y: ev.y, life: 1, size: 30 });
    }
  }

  private clearEvent() {
    this.activeEvent = null;
    this.eventCooldown = 14 + Math.random() * 10;
  }

  private getUnlockedTableCount(tablesLevel: number): number {
    if (tablesLevel >= 8) return 8;
    if (tablesLevel >= 4) return 7;
    return 6;
  }

  invite() {
    const st = this.cb.getState();
    const activeTableLimit = this.getUnlockedTableCount(st.tablesLevel || 1);
    const taken = new Set(
      this.customers.filter((c) => c.state !== 'leaving' && c.state !== 'fleeing').map((c) => c.seatedTable),
    );
    const freeTable = TABLE_POSITIONS.slice(0, activeTableLimit).findIndex((_, i) => !taken.has(i));
    if (freeTable === -1) return false;

    const types: CustomerType[] = ['dog', 'cat', 'hedgehog', 'sparrow', 'rabbit', 'panda', 'fox'];
    const type = types[Math.floor(Math.random() * types.length)];
    const validDishes = st.unlockedDishes.length > 0 ? st.unlockedDishes : ['pho'];
    const dish = validDishes[Math.floor(Math.random() * validDishes.length)] as DishId;
    const tp = TABLE_POSITIONS[freeTable];
    const hatPool: Customer['hatStyle'][] = ['none', 'nonla', 'scarf', 'ribbon'];
    this.customers.push({
      id: this.nextId++,
      type,
      x: -30,
      y: 380,
      targetX: tp.x,
      targetY: tp.y,
      state: 'entering',
      dish,
      eatTimer: 0,
      cookElapsed: 0,
      cookDuration: 5.0,
      assignedStove: -1,
      bubbleTimer: 0,
      bubbleText: null,
      speed: 82 + Math.random() * 35,
      seatedTable: freeTable,
      walkPhase: Math.random() * Math.PI * 2,
      outfitColor: OUTFIT_COLORS[Math.floor(Math.random() * OUTFIT_COLORS.length)],
      hatStyle: hatPool[Math.floor(Math.random() * hatPool.length)],
    });
    return true;
  }

  collectCoins(): number {
    let total = 0;
    for (const c of this.coins) {
      if (!c.collected) {
        c.collected = true;
        total += c.value;
      }
    }
    this.coins = [];
    return total;
  }

  countUncollected() {
    return this.coins.filter((c) => !c.collected).length;
  }

  countLitter() {
    return this.litters.length;
  }

  private syncStaffActors(st: GameStateData) {
    const activeIds = new Set(st.staff || []);
    for (const existingId of Array.from(this.staffActors.keys())) {
      if (!activeIds.has(existingId)) {
        this.staffActors.delete(existingId);
      }
    }
    for (const def of STAFF_TYPES) {
      if (!activeIds.has(def.id)) continue;
      if (!this.staffActors.has(def.id)) {
        const startRoom: RoomKind = def.zone === 'kitchen' ? 'kitchen' : 'dining';
        const pos = this.pickPatrolPoint(def.id, startRoom);
        this.staffActors.set(def.id, {
          id: def.id,
          room: startRoom,
          x: pos.x,
          y: pos.y,
          targetX: pos.x,
          targetY: pos.y,
          facing: 1,
          walkPhase: Math.random() * Math.PI * 2,
          waitTimer: 0.4,
          carryingDish: false,
        });
      }
    }
  }

  private pickPatrolPoint(id: StaffId, room: RoomKind): { x: number; y: number } {
    if (id === 'greeter') {
      return { x: 45 + Math.random() * 85, y: 280 + Math.random() * 95 };
    }
    if (id === 'cashier') {
      return { x: 440 + Math.random() * 105, y: 198 + Math.random() * 24 };
    }
    if (id === 'bard') {
      return { x: 38 + Math.random() * 75, y: 185 + Math.random() * 35 };
    }
    if (id === 'waiter') {
      return { x: 120 + Math.random() * 440, y: 215 + Math.random() * 155 };
    }
    if (id === 'chef2' || id === 'auxchef') {
      // Chỉ đi lại trong Gian Bếp: Tủ lạnh (115), Bếp nấu (215..515), Chỗ để đồ (565)
      const spots = [
        { x: 125, y: 255 },
        { x: 225, y: 255 },
        { x: 325, y: 255 },
        { x: 425, y: 255 },
        { x: 545, y: 255 },
        { x: 320, y: 330 },
      ];
      const pick = spots[Math.floor(Math.random() * spots.length)];
      return { x: pick.x + (Math.random() * 24 - 12), y: pick.y + (Math.random() * 18 - 9) };
    }
    // cleaner: đi lại cả 2 gian
    if (room === 'kitchen') {
      return { x: 110 + Math.random() * 450, y: 270 + Math.random() * 110 };
    }
    return { x: 75 + Math.random() * 510, y: 230 + Math.random() * 155 };
  }

  private updateStaffActors(dt: number) {
    for (const actor of this.staffActors.values()) {
      const effLv = this.getEffectiveStaffLevel(actor.id);
      const overdue = this.isStaffOverdue(actor.id);
      const moveSpeed = overdue ? 22 : 58 + effLv * 4.5;

      // Mục tiêu ưu tiên theo nhiệm vụ từng nhân viên
      if (!overdue && actor.id === 'waiter') {
        const waitingCustomer = this.customers.find((c) => c.state === 'ordering');
        if (waitingCustomer) {
          actor.targetX = waitingCustomer.x + 26;
          actor.targetY = waitingCustomer.y - 4;
          if (Math.hypot(actor.targetX - actor.x, actor.targetY - actor.y) < 16) {
            this.acceptCustomerOrder(waitingCustomer, true);
            actor.carryingDish = true;
            actor.waitTimer = 0.6;
          }
        }
      } else if (!overdue && actor.id === 'cleaner') {
        // Tìm rác hoặc Tre rơi trong phòng hiện tại, nếu không có thì chuyển sang gian kia
        const targetLitter = this.litters.find((l) => l.room === actor.room);
        const targetCoin = this.coins.find((c) => !c.collected && c.room === actor.room);
        if (targetLitter) {
          actor.targetX = targetLitter.x;
          actor.targetY = targetLitter.y - 6;
          if (Math.hypot(actor.targetX - actor.x, actor.targetY - actor.y) < 16) {
            this.cleanLitter(targetLitter.id, true);
            actor.waitTimer = 0.5;
          }
        } else if (targetCoin) {
          actor.targetX = targetCoin.x;
          actor.targetY = targetCoin.y - 6;
          if (Math.hypot(actor.targetX - actor.x, actor.targetY - actor.y) < 16) {
            targetCoin.collected = true;
            this.coins = this.coins.filter((c) => !c.collected);
            this.cb.onCoins(targetCoin.value);
            actor.waitTimer = 0.4;
          }
        } else {
          // Thỉnh thoảng đi qua cửa nối giữa Phòng Ăn và Gian Bếp
          const hasOtherRoomWork =
            this.litters.some((l) => l.room !== actor.room) ||
            this.coins.some((c) => !c.collected && c.room !== actor.room);
          if (hasOtherRoomWork) {
            const doorX = actor.room === 'dining' ? 595 : 45;
            actor.targetX = doorX;
            actor.targetY = 235;
            if (Math.hypot(doorX - actor.x, 235 - actor.y) < 18) {
              actor.room = actor.room === 'dining' ? 'kitchen' : 'dining';
              actor.x = actor.room === 'kitchen' ? 55 : 585;
              const p = this.pickPatrolPoint('cleaner', actor.room);
              actor.targetX = p.x;
              actor.targetY = p.y;
            }
          }
        }
      }

      const dx = actor.targetX - actor.x;
      const dy = actor.targetY - actor.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        actor.x += (dx / dist) * moveSpeed * dt;
        actor.y += (dy / dist) * moveSpeed * dt;
        actor.facing = dx >= 0 ? 1 : -1;
        actor.walkPhase += dt * (moveSpeed * 0.22);
      } else {
        actor.waitTimer -= dt;
        if (actor.waitTimer <= 0) {
          actor.carryingDish = false;
          // Cleaner tự động đảo qua lại giữa 2 phòng định kỳ ngay cả khi chưa có rác
          if (actor.id === 'cleaner' && Math.random() < 0.35) {
            actor.room = actor.room === 'dining' ? 'kitchen' : 'dining';
            actor.x = actor.room === 'kitchen' ? 55 : 585;
          }
          const nextPt = this.pickPatrolPoint(actor.id, actor.room);
          actor.targetX = nextPt.x;
          actor.targetY = nextPt.y;
          actor.waitTimer = 1.0 + Math.random() * 1.8;
        }
      }
    }
  }

  private spawnLitterAt(x: number, y: number) {
    if (this.litters.length >= 12) return;
    const kinds: LitterKind[] = ['bottle', 'paper', 'banana'];
    this.litters.push({
      id: this.nextId++,
      room: 'dining',
      kind: kinds[Math.floor(Math.random() * kinds.length)],
      x: Math.max(40, Math.min(CANVAS_W - 45, x + (Math.random() * 54 - 27))),
      y: Math.max(225, Math.min(FLOOR_Y - 6, y + 26 + Math.random() * 16)),
      rotation: (Math.random() - 0.5) * 0.8,
    });
  }

  private update(dt: number) {
    const st = this.cb.getState();
    this.syncStaffActors(st);
    this.updateStaffActors(dt);

    const greeterLv = this.getEffectiveStaffLevel('greeter');
    const waiterLv = this.getEffectiveStaffLevel('waiter');
    const cleanerLv = this.getEffectiveStaffLevel('cleaner');
    const cashierLv = this.getEffectiveStaffLevel('cashier');
    const chefLv = this.getEffectiveStaffLevel('chef2');
    const auxLv = this.getEffectiveStaffLevel('auxchef');
    const bardLv = this.getEffectiveStaffLevel('bard');

    const stoveCount = Math.min(MAX_STOVES, Math.max(1, st.stoveCount ?? 1));
    const fridgeLv = st.fridgeLevel ?? 0;
    const shelfLv = st.shelfLevel ?? 0;
    const litterPenalty = this.litters.length >= 5 ? 0.85 : 1;
    const speedMul =
      (st.penalty ? 0.6 : 1) *
      litterPenalty *
      (1 + ((st.counterLevel || 1) - 1) * 0.12);

    // Lễ tân tự mời khách định kỳ
    if (greeterLv > 0) {
      this.greeterTimer += dt * (1 + greeterLv * 0.12);
      if (this.greeterTimer >= 9.5) {
        this.greeterTimer = 0;
        this.invite();
      }
    }

    // Sự kiện ngẫu nhiên
    this.eventCooldown -= dt;
    if (this.eventCooldown <= 0 && !this.activeEvent && !st.penalty) {
      this.spawnRandomEvent();
    }
    if (this.activeEvent) this.updateEvent(dt);

    // Phân bổ các đơn đang chờ nấu vào các bếp trống (tối đa stoveCount bếp nấu cùng lúc)
    const usedStoves = new Set(
      this.customers
        .filter((c) => c.state === 'waiting_food' && c.assignedStove >= 0)
        .map((c) => c.assignedStove),
    );
    for (const c of this.customers) {
      if (c.state === 'waiting_food' && c.assignedStove === -1) {
        for (let sIdx = 0; sIdx < stoveCount; sIdx++) {
          if (!usedStoves.has(sIdx)) {
            c.assignedStove = sIdx;
            usedStoves.add(sIdx);
            break;
          }
        }
      }
    }

    // Cập nhật từng khách hàng
    for (const c of this.customers) {
      if (c.state === 'entering') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          c.state = 'ordering';
          const dishObj = DISHES.find((d) => d.id === c.dish) ?? DISHES[0];
          c.bubbleText = `${dishObj.label}`;
          c.bubbleTimer = 999;
        } else {
          c.x += (dx / dist) * c.speed * dt;
          c.y += (dy / dist) * c.speed * dt;
          c.walkPhase += dt * 11;
        }
      } else if (c.state === 'ordering') {
        // Phải bấm vào lời gọi đơn (hoặc có Mèo Phục Vụ chạy tới nhận) mới chuyển sang nấu!
      } else if (c.state === 'waiting_food') {
        if (c.assignedStove >= 0) {
          c.cookElapsed += dt * (st.penalty ? 0.75 : 1);
          if (c.cookElapsed >= c.cookDuration) {
            c.assignedStove = -1;
            c.state = 'eating';
            c.bubbleText = null;
            c.eatTimer = 3.6 + Math.random() * 2.0;
          }
        }
      } else if (c.state === 'eating') {
        c.eatTimer -= dt * speedMul * (1 + waiterLv * 0.06);
        if (c.eatTimer <= 0) {
          c.state = 'leaving';
          c.bubbleText = 'Ngon tuyệt!';
          c.bubbleTimer = 2;

          // Khách xả rác ngẫu nhiên (vỏ chai nước, giấy, vỏ chuối)
          if (Math.random() < 0.62) {
            this.spawnLitterAt(c.x, c.y);
          }

          const dish = DISHES.find((d) => d.id === c.dish) ?? DISHES[0];
          const tipMul =
            (1 + cashierLv * 0.12) *
            (1 + chefLv * 0.12) *
            (1 + greeterLv * 0.05) *
            (1 + bardLv * 0.04) *
            (1 + fridgeLv * 0.08) *
            (1 + ((st.tablesLevel || 1) - 1) * 0.12) *
            (1 + ((st.kitchenLevel || 1) - 1) * 0.1) *
            (st.penalty ? 0.5 : 1) *
            litterPenalty;

          const value = Math.max(1, Math.round(dish.price * tipMul));
          this.coins.push({
            room: 'dining',
            x: c.x + (Math.random() * 24 - 12),
            y: c.y + 30,
            vy: -65,
            vx: 0,
            value,
            collected: false,
          });

          // Phụ bếp Thỏ & Kệ đồ giúp rớt thêm Tre thưởng
          const extraTreChance = auxLv * 0.04 + shelfLv * 0.03;
          if (extraTreChance > 0 && Math.random() < extraTreChance) {
            this.coins.push({
              room: 'kitchen',
              x: 200 + Math.random() * 260,
              y: 260,
              vy: -55,
              vx: 0,
              value: Math.max(2, Math.round(dish.price * 0.35)),
              collected: false,
            });
          }

          this.servedTotal++;
          const xpGain =
            8 +
            Math.floor((st.decorLevel || 1) * 1.5) +
            Math.round(bardLv * 2);
          this.cb.onXp?.(xpGain);
        }
      } else if (c.state === 'leaving' || c.state === 'fleeing') {
        c.bubbleTimer -= dt;
        if (c.bubbleTimer <= 0) c.bubbleText = null;
        c.x -= c.speed * (c.state === 'fleeing' ? 2.8 : 1.5) * dt;
        c.walkPhase += dt * 13;
        if (c.state === 'fleeing') c.bubbleText = c.bubbleText ?? 'Trốn thôi!';
      }
      if (c.bubbleText && c.state !== 'ordering' && c.state !== 'waiting_food') {
        c.bubbleTimer -= dt;
        if (c.bubbleTimer <= 0) c.bubbleText = null;
      }
    }
    this.customers = this.customers.filter((c) => c.x > -45);

    for (const coin of this.coins) {
      if (coin.y < FLOOR_Y) coin.vy += 400 * dt;
      coin.x += (coin.vx ?? 0) * dt;
      coin.y = Math.min(FLOOR_Y, coin.y + coin.vy * dt);
    }

    // Khói bếp bốc lên từ các bếp đang nấu
    const activeCookingCount = this.customers.filter(
      (c) => c.state === 'waiting_food' && c.assignedStove >= 0,
    ).length;
    if (activeCookingCount > 0 && Math.random() < dt * (2.5 + activeCookingCount * 2)) {
      const idx = Math.floor(Math.random() * stoveCount);
      const sp = STOVE_POSITIONS[idx] ?? STOVE_POSITIONS[0];
      this.smokes.push({
        room: 'kitchen',
        x: sp.x + (Math.random() * 16 - 8),
        y: sp.y - 24,
        r: 4 + Math.random() * 4,
        alpha: 0.65,
        color: '#FFF8EB',
      });
    }
    if (Math.random() < dt * 2.2) {
      this.smokes.push({
        room: 'dining',
        x: 595 + Math.random() * 16,
        y: 145,
        r: 3 + Math.random() * 3,
        alpha: 0.5,
        color: '#EDE5D5',
      });
    }
    for (const s of this.smokes) {
      s.y -= 24 * dt;
      s.r += 9 * dt;
      s.alpha -= 0.32 * dt;
    }
    this.smokes = this.smokes.filter((s) => s.alpha > 0);

    for (const sp of this.sparkles) {
      sp.life -= dt * 1.4;
      sp.size += 38 * dt;
    }
    this.sparkles = this.sparkles.filter((sp) => sp.life > 0);

    // Tự động thu gom định kỳ nếu có Corgi Dọn Dẹp
    if (cleanerLv > 0) {
      this.cleanerTimer += dt * (1 + cleanerLv * 0.1);
      if (this.cleanerTimer > 6.5) {
        this.cleanerTimer = 0;
        const total = this.collectCoins();
        if (total > 0) this.cb.onCoins(total);
      }
    }
  }

  private updateEvent(dt: number) {
    const ev = this.activeEvent!;
    ev.sparkleTimer = Math.max(0, ev.sparkleTimer - dt);

    if (ev.kind === 'tycoon') {
      if (!ev.fleeing) {
        const tx = ev.targetXSafe ?? 320;
        if (ev.x < tx) ev.x = Math.min(tx, ev.x + ev.speed * dt);
        ev.timer += dt;
        if (ev.timer > TYCOON_TAP_TIME) this.resolveEvent('fail');
      } else {
        ev.x += 160 * dt;
        if (ev.x > CANVAS_W + 60) this.clearEvent();
      }
      if (!ev.fleeing && Math.random() < dt * 12) {
        this.sparkles.push({
          x: ev.x + (Math.random() * 70 - 35),
          y: ev.y + (Math.random() * 70 - 35),
          life: 0.7,
          size: 3 + Math.random() * 4,
        });
      }
      return;
    }

    if (ev.kind === 'skunk') {
      if (!ev.fleeing) {
        ev.x += ev.speed * dt * ev.direction;
        if (ev.x > 400) ev.direction = -1;
        if (ev.x < 60) ev.direction = 1;
        ev.timer += dt;
        if (Math.random() < dt * 6) {
          this.smokes.push({
            room: 'dining',
            x: ev.x + Math.random() * 20 - 10,
            y: ev.y - 10,
            r: 6 + Math.random() * 6,
            alpha: 0.5,
            color: '#8BC48A',
          });
        }
        if (ev.timer > 2) {
          for (const c of this.customers) {
            if (c.state === 'ordering' || c.state === 'eating') {
              c.state = 'fleeing';
              c.bubbleText = 'Ôi thối quá!';
              c.bubbleTimer = 2;
            }
          }
          ev.timer = 0;
        }
      } else {
        ev.x -= 200 * dt;
        if (ev.x < -60) this.clearEvent();
      }
      return;
    }

    if (ev.kind === 'thief') {
      if (!ev.fleeing) {
        ev.x += ev.speed * dt;
        ev.y = 300 + Math.sin(ev.x / 40) * 30;
        for (const coin of this.coins) {
          if (!coin.collected && coin.room === 'dining' && Math.hypot(coin.x - ev.x, coin.y - ev.y) < 30) {
            coin.collected = true;
            coin.x = ev.x;
            coin.y = ev.y - 20;
            coin.vy = 0;
          }
        }
        if (ev.x > CANVAS_W + 40) {
          const stolen = this.coins.filter((c) => c.collected).reduce((s, c) => s + c.value, 0);
          this.coins = this.coins.filter((c) => !c.collected);
          if (stolen > 0) this.cb.onCoins(-stolen);
          this.resolveEvent('fail');
        }
      } else {
        ev.x -= 220 * dt;
        if (ev.x < -60) this.clearEvent();
      }
    }
  }

  private draw() {
    const ctx = this.ctx!;
    const st = this.cb.getState();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (this.room === 'dining') {
      this.drawDiningRoom(st);
    } else {
      this.drawKitchenRoom(st);
    }

    // Khói & lấp lánh của phòng hiện tại
    for (const s of this.smokes) {
      if (s.room !== this.room) continue;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const sp of this.sparkles) {
      ctx.globalAlpha = Math.max(0, sp.life);
      ctx.fillStyle = '#FFE08A';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    this.drawRoomArrowButton();
  }

  private drawRoomArrowButton() {
    const ctx = this.ctx!;
    ctx.save();
    const bob = Math.sin(performance.now() / 260) * 2.5;
    if (this.room === 'dining') {
      // Mũi tên sang phải -> Gian Bếp
      const bx = CANVAS_W - 60 + bob;
      const by = 185;
      ctx.fillStyle = '#FFE08A';
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, 54, 56, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 18px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▶', bx + 27, by + 24);
      ctx.font = 'bold 13px "Patrick Hand", sans-serif';
      ctx.fillText('Bếp', bx + 27, by + 44);
    } else {
      // Mũi tên sang trái -> Phòng Ăn
      const bx = 6 - bob;
      const by = 185;
      ctx.fillStyle = '#D9F0C5';
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, 56, 56, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 18px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◀', bx + 28, by + 24);
      ctx.font = 'bold 12px "Patrick Hand", sans-serif';
      ctx.fillText('Phòng ăn', bx + 28, by + 44);
    }
    ctx.restore();
  }

  private drawDiningRoom(st: GameStateData & { penalty: boolean }) {
    this.drawBackground(st.decorLevel || 1, st.level || 1);
    this.drawDiningKitchenDoor();
    this.drawCounter(st.counterLevel || 1);
    this.drawTables(st.tablesLevel || 1);

    // Rác trên sàn phòng ăn
    for (const l of this.litters) {
      if (l.room === 'dining') this.drawLitter(l);
    }

    // Nhân viên ở phòng ăn + khách hàng sắp xếp theo trục Y
    type RenderObj =
      | { kind: 'customer'; y: number; data: Customer }
      | { kind: 'staff'; y: number; data: StaffActor };
    const list: RenderObj[] = [];
    for (const c of this.customers) list.push({ kind: 'customer', y: c.y, data: c });
    for (const actor of this.staffActors.values()) {
      if (actor.room === 'dining') list.push({ kind: 'staff', y: actor.y, data: actor });
    }
    list.sort((a, b) => a.y - b.y);

    for (const item of list) {
      if (item.kind === 'customer') this.drawCustomer(item.data);
      else this.drawStaffActor(item.data);
    }

    for (const coin of this.coins) {
      if (!coin.collected && coin.room === 'dining') this.drawCoin(coin);
    }

    if (this.activeEvent) this.drawEvent(this.activeEvent);
  }

  private drawKitchenRoom(st: GameStateData & { penalty: boolean }) {
    const ctx = this.ctx!;
    const kitchenLv = st.kitchenLevel || 1;
    const stoveCount = Math.min(MAX_STOVES, Math.max(1, st.stoveCount ?? 1));
    const fridgeLv = st.fridgeLevel ?? 0;
    const shelfLv = st.shelfLevel ?? 0;

    // Tường bếp ấm áp
    ctx.fillStyle = '#F3E5C8';
    ctx.fillRect(0, 0, CANVAS_W, 205);

    // Gạch ốp tường bếp
    ctx.strokeStyle = '#DFCCA8';
    ctx.lineWidth = 1.2;
    for (let gx = 0; gx < CANVAS_W; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 75);
      ctx.lineTo(gx, 205);
      ctx.stroke();
    }
    for (let gy = 75; gy <= 205; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_W, gy);
      ctx.stroke();
    }

    // Sàn gạch bếp
    ctx.fillStyle = '#D6B98C';
    ctx.fillRect(0, 205, CANVAS_W, CANVAS_H - 205);
    ctx.strokeStyle = '#C09F70';
    ctx.lineWidth = 1.5;
    for (let fy = 205; fy < CANVAS_H; fy += 36) {
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(CANVAS_W, fy);
      ctx.stroke();
    }

    // Biển hiệu Gian Bếp
    ctx.fillStyle = '#6E4726';
    ctx.fillRect(205, 12, 230, 38);
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.8;
    ctx.strokeRect(205, 12, 230, 38);
    ctx.fillStyle = '#FFF3DC';
    ctx.font = 'bold 18px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🔥 GIAN BẾP QUÁN ĂN · LV.${kitchenLv}`, 320, 37);

    // Cửa thông sang Phòng Ăn bên trái
    ctx.fillStyle = '#8B5A2B';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.fillRect(8, 86, 56, 124);
    ctx.strokeRect(8, 86, 56, 124);
    ctx.fillStyle = '#FFF3DC';
    ctx.fillRect(14, 94, 44, 52);
    ctx.strokeRect(14, 94, 44, 52);

    // 1. Tủ lạnh (bên trái gian bếp)
    this.drawFridge(82, 92, fridgeLv);

    // 2. Các bếp nấu ở giữa (1..4 bếp)
    const cookingOrders = this.customers.filter((c) => c.state === 'waiting_food');
    for (let i = 0; i < MAX_STOVES; i++) {
      const sp = STOVE_POSITIONS[i];
      const unlocked = i < stoveCount;
      const orderOnStove = cookingOrders.find((o) => o.assignedStove === i) ?? null;
      this.drawStoveStation(sp.x, sp.y, i + 1, unlocked, kitchenLv, orderOnStove);
    }

    // 3. Chỗ để đồ / Kệ nguyên liệu (bên phải gian bếp)
    this.drawStorageShelf(552, 96, shelfLv);

    // Rác & tiền trong gian bếp
    for (const l of this.litters) {
      if (l.room === 'kitchen') this.drawLitter(l);
    }

    const kitchenStaff = Array.from(this.staffActors.values())
      .filter((a) => a.room === 'kitchen')
      .sort((a, b) => a.y - b.y);
    for (const actor of kitchenStaff) {
      this.drawStaffActor(actor);
    }

    for (const coin of this.coins) {
      if (!coin.collected && coin.room === 'kitchen') this.drawCoin(coin);
    }

    // Thanh tóm tắt đơn hàng đang chờ/nấu trong bếp
    ctx.fillStyle = 'rgba(255, 249, 236, 0.92)';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(145, 368, 350, 34, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4A3F35';
    ctx.font = 'bold 14px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Bếp hoạt động: ${stoveCount}/${MAX_STOVES} · Đơn đang chế biến: ${cookingOrders.length}`,
      320,
      390,
    );
  }

  private drawFridge(x: number, y: number, level: number) {
    const ctx = this.ctx!;
    ctx.save();
    if (level <= 0) {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#8B7B6B';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(255,253,246,0.45)';
      ctx.beginPath();
      ctx.roundRect(x, y, 76, 122, 10);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#6E5C4A';
      ctx.font = 'bold 12px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('❄️ Tủ lạnh', x + 38, y + 54);
      ctx.fillText('(Chưa mua)', x + 38, y + 72);
      ctx.restore();
      return;
    }

    ctx.fillStyle = level >= 8 ? '#B8E4D8' : '#D9EEF5';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, 76, 122, 10);
    ctx.fill();
    ctx.stroke();

    // Ngăn đá & ngăn mát
    ctx.beginPath();
    ctx.moveTo(x, y + 42);
    ctx.lineTo(x + 76, y + 42);
    ctx.stroke();

    // Tay nắm cửa
    ctx.fillStyle = '#8B5A2B';
    ctx.fillRect(x + 62, y + 14, 5, 18);
    ctx.fillRect(x + 62, y + 54, 5, 28);

    ctx.fillStyle = '#264B6E';
    ctx.font = 'bold 12px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`❄️ Lv.${level}`, x + 35, y + 112);
    ctx.restore();
  }

  private drawStoveStation(
    cx: number,
    cy: number,
    index: number,
    unlocked: boolean,
    kitchenLv: number,
    order: Customer | null,
  ) {
    const ctx = this.ctx!;
    ctx.save();
    const w = 82;
    const h = 64;
    const left = cx - w / 2;
    const top = cy - h / 2;

    if (!unlocked) {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#8B7B6B';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(255,253,246,0.45)';
      ctx.beginPath();
      ctx.roundRect(left, top, w, h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#6E5C4A';
      ctx.font = 'bold 12px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 Bếp #${index}`, cx, cy - 2);
      ctx.fillText('Chưa mua', cx, cy + 15);
      ctx.restore();
      return;
    }

    // Thân bếp
    ctx.fillStyle = kitchenLv >= 8 ? '#6E4726' : '#7D6B5D';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Mặt bếp & núm vặn
    ctx.fillStyle = '#4A3F35';
    ctx.fillRect(left + 8, top + 6, w - 16, 8);
    ctx.fillStyle = '#F5C97B';
    ctx.beginPath();
    ctx.arc(left + 20, top + 46, 5, 0, Math.PI * 2);
    ctx.arc(left + 41, top + 46, 5, 0, Math.PI * 2);
    ctx.arc(left + 62, top + 46, 5, 0, Math.PI * 2);
    ctx.fill();

    // Nồi nấu trên bếp
    ctx.fillStyle = kitchenLv >= 6 ? '#E0A83B' : '#B5B8BC';
    ctx.beginPath();
    ctx.roundRect(cx - 22, top - 16, 44, 22, 5);
    ctx.fill();
    ctx.stroke();

    if (order) {
      // Lửa bập bùng dưới nồi
      const flicker = Math.sin(performance.now() / 80) * 2;
      ctx.fillStyle = '#FF6B35';
      ctx.beginPath();
      ctx.arc(cx - 10, top + 8, 5 + flicker * 0.3, 0, Math.PI * 2);
      ctx.arc(cx, top + 8, 6 - flicker * 0.3, 0, Math.PI * 2);
      ctx.arc(cx + 10, top + 8, 5 + flicker * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Thanh tiến trình nấu 5s
      const pct = Math.min(1, order.cookElapsed / Math.max(0.5, order.cookDuration));
      const dishObj = DISHES.find((d) => d.id === order.dish) ?? DISHES[0];
      ctx.fillStyle = '#FFFDF6';
      ctx.beginPath();
      ctx.roundRect(cx - 38, top - 44, 76, 22, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#A7D58A';
      ctx.fillRect(cx - 34, top - 30, 68 * pct, 5);

      ctx.fillStyle = '#2B2118';
      ctx.font = 'bold 11px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(dishObj.label, cx, top - 32);
    } else {
      ctx.fillStyle = '#FFF3DC';
      ctx.font = 'bold 11px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Bếp #${index}`, cx, top + 28);
    }

    ctx.restore();
  }

  private drawStorageShelf(x: number, y: number, level: number) {
    const ctx = this.ctx!;
    ctx.save();
    if (level <= 0) {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#8B7B6B';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(255,253,246,0.45)';
      ctx.beginPath();
      ctx.roundRect(x, y, 76, 118, 10);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#6E5C4A';
      ctx.font = 'bold 12px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🧺 Chỗ để đồ', x + 38, y + 52);
      ctx.fillText('(Chưa mua)', x + 38, y + 70);
      ctx.restore();
      return;
    }

    ctx.fillStyle = '#B87E46';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, 76, 118, 8);
    ctx.fill();
    ctx.stroke();

    // 3 tầng kệ gỗ
    for (let row = 1; row <= 2; row++) {
      const ry = y + row * 38;
      ctx.fillStyle = '#7A4922';
      ctx.fillRect(x + 4, ry, 68, 6);
    }

    // Hũ gia vị & rổ rau trên kệ
    ctx.fillStyle = '#E86A5B';
    ctx.fillRect(x + 12, y + 18, 14, 18);
    ctx.strokeRect(x + 12, y + 18, 14, 18);

    ctx.fillStyle = '#A7D58A';
    ctx.fillRect(x + 32, y + 16, 16, 20);
    ctx.strokeRect(x + 32, y + 16, 16, 20);

    if (level >= 3) {
      ctx.fillStyle = '#F5C97B';
      ctx.beginPath();
      ctx.arc(x + 24, y + 64, 10, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#FFFDF6';
    ctx.font = 'bold 12px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🧺 Kệ Lv.${level}`, x + 38, y + 108);
    ctx.restore();
  }

  private drawBackground(decorLevel: number, gameLevel: number) {
    const ctx = this.ctx!;
    ctx.fillStyle = gameLevel >= 30 ? '#F9EDD6' : gameLevel >= 15 ? '#F7E9CE' : '#F5E6C8';
    ctx.fillRect(0, 0, CANVAS_W, 200);

    if (decorLevel >= 2) {
      ctx.fillStyle = '#E6CFA7';
      ctx.fillRect(0, 145, CANVAS_W, 55);
      ctx.strokeStyle = '#B88B58';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0, 145, CANVAS_W, 55);
    }

    ctx.fillStyle = decorLevel >= 6 ? '#D49A52' : '#DCA75E';
    ctx.fillRect(0, 200, CANVAS_W, CANVAS_H - 200);
    ctx.strokeStyle = '#C78F49';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 200 + i * 38);
      ctx.lineTo(CANVAS_W, 200 + i * 38);
      ctx.stroke();
    }

    ctx.fillStyle = '#B8CE8A';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 1.5;
    const bambooCount = Math.min(8, 4 + Math.floor(decorLevel / 2));
    for (let i = 0; i < bambooCount; i++) {
      ctx.fillRect(18 + i * 14, 42, 7, 115);
      ctx.strokeRect(18 + i * 14, 42, 7, 115);
    }

    const lanternPositions = [70, 155, 485, 555];
    const activeLanterns = Math.min(lanternPositions.length, 1 + Math.floor(decorLevel / 2));
    for (let i = 0; i < activeLanterns; i++) {
      const lx = lanternPositions[i];
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 8);
      ctx.lineTo(lx, 28);
      ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#E86A5B' : '#F5B841';
      ctx.beginPath();
      ctx.ellipse(lx, 43, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#D99B26';
      ctx.beginPath();
      ctx.moveTo(lx, 57);
      ctx.lineTo(lx, 67);
      ctx.stroke();
    }

    if (decorLevel >= 3) {
      ctx.fillStyle = '#FFF9EC';
      ctx.strokeStyle = '#6E4726';
      ctx.lineWidth = 2.5;
      ctx.fillRect(185, 62, 54, 68);
      ctx.strokeRect(185, 62, 54, 68);
      ctx.fillStyle = '#7FB069';
      ctx.beginPath();
      ctx.ellipse(212, 112, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F28DA8';
      ctx.beginPath();
      ctx.arc(212, 96, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    if (decorLevel >= 5) {
      ctx.fillStyle = '#FFF9EC';
      ctx.strokeStyle = '#6E4726';
      ctx.lineWidth = 2.5;
      ctx.fillRect(380, 62, 54, 68);
      ctx.strokeRect(380, 62, 54, 68);
      ctx.fillStyle = '#F5C97B';
      ctx.beginPath();
      ctx.arc(415, 82, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8AB87A';
      ctx.beginPath();
      ctx.moveTo(386, 122);
      ctx.lineTo(405, 92);
      ctx.lineTo(426, 122);
      ctx.closePath();
      ctx.fill();
    }

    if (decorLevel >= 4) this.drawPottedPlant(28, 178);
    if (decorLevel >= 7) this.drawPottedPlant(420, 178);
    if (decorLevel >= 10) this.drawPottedPlant(28, 385);

    ctx.fillStyle = gameLevel >= 25 ? '#6B3E1D' : '#8B5A2B';
    ctx.fillRect(205, 12, 230, 40);
    ctx.strokeStyle = gameLevel >= 25 ? '#FFD700' : '#4A3F35';
    ctx.lineWidth = 2.8;
    ctx.strokeRect(205, 12, 230, 40);
    ctx.fillStyle = '#FFF3DC';
    ctx.font = 'bold 19px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`QUÁN ĂN VIỆT NAM · LV.${gameLevel}`, 320, 38);
  }

  private drawDiningKitchenDoor() {
    const ctx = this.ctx!;
    ctx.fillStyle = '#E8D5B0';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.fillRect(578, 86, 56, 124);
    ctx.strokeRect(578, 86, 56, 124);
    // Rèm vải cửa bếp
    ctx.fillStyle = '#A7D58A';
    ctx.fillRect(582, 90, 22, 34);
    ctx.strokeRect(582, 90, 22, 34);
    ctx.fillRect(608, 90, 22, 34);
    ctx.strokeRect(608, 90, 22, 34);
  }

  private drawPottedPlant(x: number, y: number) {
    const ctx = this.ctx!;
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#7FB069';
    ctx.beginPath();
    ctx.ellipse(x - 8, y - 22, 6, 14, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 8, y - 22, 6, 14, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x, y - 26, 6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97B48';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 12);
    ctx.lineTo(x + 12, y - 12);
    ctx.lineTo(x + 9, y + 6);
    ctx.lineTo(x - 9, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawCounter(level: number) {
    const ctx = this.ctx!;
    ctx.fillStyle = level >= 8 ? '#8B5A2B' : '#A97142';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.fillRect(445, 155, 95, 55);
    ctx.strokeRect(445, 155, 95, 55);

    const jarX = 560;
    ctx.fillStyle = 'rgba(223,240,245,0.9)';
    ctx.beginPath();
    ctx.roundRect(jarX - 15, 128, 30, 34, 5);
    ctx.fill();
    ctx.stroke();
    const coinsInJar = Math.min(6, this.coins.length);
    ctx.fillStyle = '#F5C97B';
    for (let i = 0; i < coinsInJar; i++) {
      ctx.beginPath();
      ctx.arc(jarX - 7 + (i % 3) * 7, 155 - Math.floor(i / 3) * 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#FFF3DC';
    ctx.beginPath();
    ctx.arc(462, 150, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (level >= 2) {
      ctx.fillStyle = '#E86A5B';
      ctx.fillRect(482, 140, 15, 13);
      ctx.strokeRect(482, 140, 15, 13);
    }
    if (level >= 4) {
      ctx.fillStyle = '#A7D58A';
      ctx.fillRect(503, 135, 18, 18);
      ctx.strokeRect(503, 135, 18, 18);
    }
    if (level >= 7) {
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(530, 144, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawTables(level: number) {
    const ctx = this.ctx!;
    const activeCount = this.getUnlockedTableCount(level);
    const woodColor = level >= 10 ? '#7A4922' : level >= 5 ? '#9C6234' : '#C08A4A';

    for (let i = 0; i < activeCount; i++) {
      const tp = TABLE_POSITIONS[i];
      ctx.fillStyle = woodColor;
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y, 36, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tp.x - 4, tp.y + 12);
      ctx.lineTo(tp.x - 4, tp.y + 36);
      ctx.moveTo(tp.x + 4, tp.y + 12);
      ctx.lineTo(tp.x + 4, tp.y + 36);
      ctx.stroke();

      if (level >= 2) {
        ctx.fillStyle = level >= 9 ? '#7FB069' : '#E86A5B';
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y - 2, 29, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (level >= 4) {
        ctx.fillStyle = '#FFF3DC';
        ctx.fillRect(tp.x + 20, tp.y - 10, 6, 8);
        ctx.strokeRect(tp.x + 20, tp.y - 10, 6, 8);
      }
    }
  }

  private drawLitter(l: LitterItem) {
    const ctx = this.ctx!;
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rotation);
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 1.8;

    if (l.kind === 'bottle') {
      // Vỏ chai nước nhựa
      ctx.fillStyle = '#BEE7F5';
      ctx.beginPath();
      ctx.roundRect(-10, -5, 18, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(8, -3, 4, 6);
      ctx.strokeRect(8, -3, 4, 6);
    } else if (l.kind === 'paper') {
      // Giấy vo tròn
      ctx.fillStyle = '#FFFDF6';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(2, 3);
      ctx.moveTo(3, -3);
      ctx.lineTo(-2, 2);
      ctx.stroke();
    } else {
      // Vỏ chuối vàng
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.quadraticCurveTo(-2, -10, 10, 3);
      ctx.quadraticCurveTo(2, -2, -4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawStaffActor(actor: StaffActor) {
    const ctx = this.ctx!;
    const st = this.cb.getState();
    const rawLv = st.staffLevels?.[actor.id] ?? 1;
    const overdue = this.isStaffOverdue(actor.id);
    const step = Math.sin(actor.walkPhase) * 3.5;
    const bob = Math.abs(Math.sin(actor.walkPhase)) * 2.5;
    const x = actor.x;
    const y = actor.y - bob;

    const palette: Record<StaffId, { fur: string; outfit: string; tag: string }> = {
      greeter: { fur: '#E8B04A', outfit: '#E86A5B', tag: 'Lễ tân' },
      waiter: { fur: '#FFF7E8', outfit: '#5B9BD5', tag: 'Phục vụ' },
      cleaner: { fur: '#D98A3C', outfit: '#7FB069', tag: 'Dọn dẹp' },
      cashier: { fur: '#E37A3D', outfit: '#8B5A2B', tag: 'Thu ngân' },
      chef2: { fur: '#C08A4A', outfit: '#FFFFFF', tag: 'Đầu bếp' },
      auxchef: { fur: '#F7EFE2', outfit: '#F5C97B', tag: 'Phụ bếp' },
      bard: { fur: '#7BA8C9', outfit: '#9B72CF', tag: 'Nhạc công' },
    };
    const style = palette[actor.id];

    ctx.save();
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.2;

    // Bóng dưới chân
    ctx.fillStyle = 'rgba(74, 63, 53, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, actor.y + 18, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hai chân bước đi
    ctx.fillStyle = style.fur;
    ctx.beginPath();
    ctx.roundRect(x - 9, y + 9 + step * 0.5, 6, 9, 3);
    ctx.roundRect(x + 3, y + 9 - step * 0.5, 6, 9, 3);
    ctx.fill();
    ctx.stroke();

    // Thân & áo đồng phục
    ctx.fillStyle = style.outfit;
    ctx.beginPath();
    ctx.roundRect(x - 13, y - 9, 26, 21, 9);
    ctx.fill();
    ctx.stroke();

    // Tạp dề trắng phía trước
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(x - 7, y - 4, 14, 14);
    ctx.strokeRect(x - 7, y - 4, 14, 14);

    // Hai tay vung nhẹ
    ctx.fillStyle = style.fur;
    ctx.beginPath();
    ctx.arc(x - 15, y + 1 - step * 0.4, 4.2, 0, Math.PI * 2);
    ctx.arc(x + 15, y + 1 + step * 0.4, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dụng cụ cầm tay theo nghề
    if (actor.id === 'cleaner') {
      // Cầm chổi rơm
      ctx.strokeStyle = '#7A4922';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 15, y - 12);
      ctx.lineTo(x + 19, y + 15);
      ctx.stroke();
      ctx.fillStyle = '#F5C97B';
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 12);
      ctx.lineTo(x + 24, y + 12);
      ctx.lineTo(x + 26, y + 20);
      ctx.lineTo(x + 12, y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (actor.id === 'bard') {
      // Nốt nhạc bay lên
      ctx.fillStyle = '#6B46C1';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('♪', x + 18, y - 24 - (bob * 2));
    }

    // Đầu nhân vật
    const hy = y - 21;
    ctx.fillStyle = style.fur;
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x, hy, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tai thú đặc trưng
    if (actor.id === 'auxchef') {
      // Tai thỏ dài
      ctx.beginPath();
      ctx.ellipse(x - 5, hy - 17, 3.5, 9, -0.1, 0, Math.PI * 2);
      ctx.ellipse(x + 5, hy - 17, 3.5, 9, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (actor.id === 'waiter' || actor.id === 'cashier') {
      // Tai nhọn mèo / cáo
      ctx.beginPath();
      ctx.moveTo(x - 11, hy - 7);
      ctx.lineTo(x - 6, hy - 17);
      ctx.lineTo(x - 2, hy - 8);
      ctx.closePath();
      ctx.moveTo(x + 11, hy - 7);
      ctx.lineTo(x + 6, hy - 17);
      ctx.lineTo(x + 2, hy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Tai tròn gấu / cún
      ctx.beginPath();
      ctx.arc(x - 9, hy - 10, 4.5, 0, Math.PI * 2);
      ctx.arc(x + 9, hy - 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Mũ đầu bếp cho Gấu & Phụ bếp
    if (actor.id === 'chef2' || actor.id === 'auxchef') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, hy - 14, 9, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }

    // Mắt & má hồng
    ctx.fillStyle = '#4A3F35';
    ctx.beginPath();
    ctx.arc(x - 4, hy - 1, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 4, hy - 1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(232, 106, 91, 0.45)';
    ctx.beginPath();
    ctx.arc(x - 7, hy + 2, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 7, hy + 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Nhãn cấp độ / Trạng thái chờ lương
    ctx.font = 'bold 11px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    if (overdue) {
      ctx.fillStyle = '#B05B3A';
      ctx.fillText('💤 Chờ lương', x, hy - 22);
    } else {
      ctx.fillStyle = '#2F5E24';
      ctx.fillText(`Lv.${rawLv}`, x, hy - 21);
    }
    ctx.restore();
  }

  private drawCustomer(c: Customer) {
    const ctx = this.ctx!;
    const furColor = {
      dog: '#E8B04A',
      cat: '#A89888',
      hedgehog: '#B08B5B',
      sparrow: '#7BA8C9',
      rabbit: '#F4EAE0',
      panda: '#F7F7F7',
      fox: '#E37A3D',
    }[c.type];

    const sitting = c.state === 'ordering' || c.state === 'waiting_food' || c.state === 'eating';
    const walkBob = sitting ? 0 : Math.abs(Math.sin(c.walkPhase)) * 2.5;
    const step = sitting ? 0 : Math.sin(c.walkPhase) * 4;
    const bx = c.x;
    const by = (sitting ? c.y + 14 : c.y + 16) - walkBob;

    ctx.save();
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.3;

    // Bóng dưới chân
    ctx.fillStyle = 'rgba(74, 63, 53, 0.16)';
    ctx.beginPath();
    ctx.ellipse(bx, (sitting ? c.y + 27 : c.y + 34), 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chân (khi đi bộ thì bước qua lại, khi ngồi thì đặt phía trước)
    ctx.fillStyle = furColor;
    if (!sitting) {
      ctx.beginPath();
      ctx.roundRect(bx - 9, by + 10 + step * 0.5, 6.5, 9, 3);
      ctx.roundRect(bx + 2.5, by + 10 - step * 0.5, 6.5, 9, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Thân mặc áo màu riêng biệt (không còn 2 hình tròn trắng như người tuyết)
    ctx.fillStyle = c.outfitColor;
    ctx.beginPath();
    ctx.roundRect(bx - 14, by - 10, 28, sitting ? 21 : 23, 10);
    ctx.fill();
    ctx.stroke();

    // Cổ áo chữ V / khăn cổ sáng màu
    ctx.fillStyle = '#FFFDF6';
    ctx.beginPath();
    ctx.moveTo(bx - 6, by - 10);
    ctx.lineTo(bx, by - 2);
    ctx.lineTo(bx + 6, by - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hai tay
    ctx.fillStyle = furColor;
    ctx.beginPath();
    ctx.arc(bx - 16, by + (sitting ? -1 : step * 0.4), 4.5, 0, Math.PI * 2);
    ctx.arc(bx + 16, by + (sitting ? -1 : -step * 0.4), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Đầu nhân vật
    const hy = by - 22;
    ctx.fillStyle = furColor;
    ctx.beginPath();
    ctx.arc(bx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tai thú đặc trưng từng loài
    if (c.type === 'dog') {
      ctx.beginPath();
      ctx.ellipse(bx - 11, hy - 2, 4.5, 8.5, 0.25, 0, Math.PI * 2);
      ctx.ellipse(bx + 11, hy - 2, 4.5, 8.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.type === 'cat' || c.type === 'fox') {
      ctx.beginPath();
      ctx.moveTo(bx - 12, hy - 7);
      ctx.lineTo(bx - 6, hy - 18);
      ctx.lineTo(bx - 2, hy - 8);
      ctx.closePath();
      ctx.moveTo(bx + 12, hy - 7);
      ctx.lineTo(bx + 6, hy - 18);
      ctx.lineTo(bx + 2, hy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (c.type === 'rabbit') {
      ctx.beginPath();
      ctx.ellipse(bx - 5, hy - 18, 3.8, 9.5, -0.1, 0, Math.PI * 2);
      ctx.ellipse(bx + 5, hy - 18, 3.8, 9.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.type === 'panda') {
      ctx.fillStyle = '#333333';
      ctx.beginPath();
      ctx.arc(bx - 10, hy - 11, 5, 0, Math.PI * 2);
      ctx.arc(bx + 10, hy - 11, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.type === 'hedgehog') {
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(bx + i * 6, hy - 8);
        ctx.lineTo(bx + i * 6 + 3, hy - 18 - (2 - Math.abs(i)) * 2);
        ctx.lineTo(bx + i * 6 + 6, hy - 8);
      }
      ctx.fill();
      ctx.stroke();
    }

    // Phụ kiện Nón Lá Việt Nam
    if (c.hatStyle === 'nonla') {
      ctx.fillStyle = '#F5DCA8';
      ctx.beginPath();
      ctx.moveTo(bx - 18, hy - 9);
      ctx.lineTo(bx, hy - 23);
      ctx.lineTo(bx + 18, hy - 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Mắt, má hồng & miệng cười
    ctx.fillStyle = '#4A3F35';
    ctx.beginPath();
    ctx.arc(bx - 4.5, hy - 1, 2, 0, Math.PI * 2);
    ctx.arc(bx + 4.5, hy - 1, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(232, 106, 91, 0.45)';
    ctx.beginPath();
    ctx.arc(bx - 8, hy + 2.5, 2.8, 0, Math.PI * 2);
    ctx.arc(bx + 8, hy + 2.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(bx, hy + 2.5, 3, 0, Math.PI);
    ctx.stroke();

    // Bát món ăn đặt trên bàn khi khách đang ăn
    if (c.state === 'eating') {
      ctx.fillStyle = '#FFFDF6';
      ctx.beginPath();
      ctx.arc(bx, by + 11, 9, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5B841';
      ctx.beginPath();
      ctx.ellipse(bx, by + 10, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bong bóng lời gọi đơn IN ĐẬM RÕ NÉT
    if (c.state === 'ordering' && c.bubbleText) {
      const bw = 124;
      const bh = 38;
      const pulse = Math.sin(performance.now() / 180) * 1.5;
      ctx.fillStyle = '#FFFDF6';
      ctx.strokeStyle = '#2B2118';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, hy - 58 + pulse, bw, bh, 11);
      ctx.fill();
      ctx.stroke();

      // Dải nhấn màu vàng cam phía dưới bong bóng
      ctx.fillStyle = '#F5C97B';
      ctx.fillRect(bx - bw / 2 + 4, hy - 37 + pulse, bw - 8, 14);

      ctx.fillStyle = '#1E1610';
      ctx.font = 'bold 14px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🍜 ${c.bubbleText}`, bx, hy - 41 + pulse);

      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 11px "Patrick Hand", sans-serif';
      ctx.fillText('👆 BẤM NHẬN ĐƠN', bx, hy - 26 + pulse);
    } else if (c.state === 'waiting_food') {
      const bw = 114;
      const bh = 32;
      ctx.fillStyle = '#FFF9EC';
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, hy - 52, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      if (c.assignedStove >= 0) {
        const pct = Math.min(1, c.cookElapsed / Math.max(0.5, c.cookDuration));
        const secLeft = Math.max(0, c.cookDuration - c.cookElapsed);
        ctx.fillStyle = '#E6E2DA';
        ctx.fillRect(bx - 46, hy - 31, 92, 6);
        ctx.fillStyle = '#7FB069';
        ctx.fillRect(bx - 46, hy - 31, 92 * pct, 6);

        ctx.fillStyle = '#2B2118';
        ctx.font = 'bold 12px "Patrick Hand", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🔥 Nấu (${secLeft.toFixed(1)}s)`, bx, hy - 36);
      } else {
        ctx.fillStyle = '#8C2D19';
        ctx.font = 'bold 12px "Patrick Hand", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⏳ Chờ bếp trống...', bx, hy - 32);
      }
    } else if (c.bubbleText) {
      const bw = Math.max(76, c.bubbleText.length * 8.5);
      ctx.fillStyle = '#FFFDF6';
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, hy - 46, bw, 26, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2B2118';
      ctx.font = 'bold 13px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.bubbleText, bx, hy - 29);
    }

    ctx.restore();
  }

  private drawCoin(coin: Coin) {
    const ctx = this.ctx!;
    ctx.save();
    const r = coin.big ? 13 : 9;
    ctx.fillStyle = '#8FC96B';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(coin.x - r, coin.y - r * 0.7, r * 2, r * 1.4, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2F5E24';
    ctx.font = 'bold 11px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${coin.value}`, coin.x, coin.y + 4);
    ctx.restore();
  }

  private drawEvent(ev: GameEvent) {
    const ctx = this.ctx!;
    ctx.save();
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;

    if (ev.kind === 'tycoon') {
      const wobble = Math.sin(performance.now() / 100) * 3;
      ctx.fillStyle = '#F4B6C2';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + wobble, 44, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F9C9D4';
      ctx.beginPath();
      ctx.arc(ev.x + 34, ev.y - 18 + wobble, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E8919F';
      ctx.beginPath();
      ctx.ellipse(ev.x + 52, ev.y - 14 + wobble, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A3F35';
      ctx.beginPath();
      ctx.arc(ev.x + 30, ev.y - 24 + wobble, 2.5, 0, Math.PI * 2);
      ctx.arc(ev.x + 44, ev.y - 24 + wobble, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.moveTo(ev.x + 18, ev.y - 38 + wobble);
      ctx.lineTo(ev.x + 34, ev.y - 58 + wobble);
      ctx.lineTo(ev.x + 50, ev.y - 38 + wobble);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const remain = Math.max(0, TYCOON_TAP_TIME - ev.timer);
      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 15px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Phú Ông — Bấm! ⏱${remain.toFixed(0)}s`, ev.x, ev.y + 62);
    } else if (ev.kind === 'skunk') {
      const bob = Math.sin(performance.now() / 150) * 2;
      ctx.fillStyle = '#3A3A3A';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + bob, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ev.x - 4, ev.y - 6 + bob, 18, 4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3A3A3A';
      ctx.beginPath();
      ctx.arc(ev.x - 24, ev.y - 6 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const remain = SKUNK_HITS_NEEDED - ev.taps;
      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 15px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Chồn Hôi! Bấm ${remain} lần để đuổi`, ev.x, ev.y + 44);
    } else if (ev.kind === 'thief') {
      const bob = Math.sin(performance.now() / 90) * 2;
      ctx.fillStyle = '#6E6259';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + bob, 24, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6E6259';
      ctx.beginPath();
      ctx.arc(ev.x - 20, ev.y - 10 + bob, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B08B5B';
      ctx.beginPath();
      ctx.arc(ev.x + 28, ev.y - 4 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const pct = Math.max(0, ev.hits / 8);
      ctx.strokeStyle = '#4A3F35';
      ctx.strokeRect(ev.x - 30, ev.y + 26, 60, 8);
      ctx.fillStyle = '#E86A5B';
      ctx.fillRect(ev.x - 28, ev.y + 28, 56 * pct, 4);
      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 15px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Kẻ Trộm! Bấm để chặn!', ev.x, ev.y + 50);
    }
    ctx.restore();
  }
}
