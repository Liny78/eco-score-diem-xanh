import type { GameStateData } from '@/lib/gameTypes';

export type CustomerType = 'dog' | 'cat' | 'hedgehog' | 'sparrow' | 'rabbit' | 'panda';

export const CUSTOMER_TYPES: { type: CustomerType; label: string }[] = [
  { type: 'dog', label: 'Chó vàng' },
  { type: 'cat', label: 'Mèo mướp' },
  { type: 'hedgehog', label: 'Nhím' },
  { type: 'sparrow', label: 'Chim sẻ' },
  { type: 'rabbit', label: 'Thỏ' },
  { type: 'panda', label: 'Gấu trúc' },
];

export const DISHES = [
  { id: 'pho', label: 'Phở Bò', price: 12, unlockLv: 1, cost: 0 },
  { id: 'bun', label: 'Bún Chả', price: 16, unlockLv: 2, cost: 45 },
  { id: 'banhmi', label: 'Bánh Mì', price: 20, unlockLv: 4, cost: 80 },
  { id: 'banhbao', label: 'Bánh Bao', price: 25, unlockLv: 6, cost: 120 },
  { id: 'comtam', label: 'Cơm Tấm', price: 32, unlockLv: 9, cost: 180 },
  { id: 'banhxeo', label: 'Bánh Xèo', price: 40, unlockLv: 12, cost: 250 },
  { id: 'goicuon', label: 'Gỏi Cuốn Xanh', price: 48, unlockLv: 16, cost: 340 },
  { id: 'caolau', label: 'Cao Lầu Hội An', price: 58, unlockLv: 20, cost: 450 },
  { id: 'bunbo', label: 'Bún Bò Huế', price: 70, unlockLv: 25, cost: 600 },
  { id: 'chesen', label: 'Chè Hạt Sen', price: 84, unlockLv: 30, cost: 780 },
  { id: 'caphe', label: 'Cà Phê Sữa Đá', price: 100, unlockLv: 36, cost: 980 },
  { id: 'launam', label: 'Lẩu Nấm Rừng Xanh', price: 125, unlockLv: 42, cost: 1250 },
] as const;

export type DishId = (typeof DISHES)[number]['id'];

export const STAFF_TYPES = [
  { id: 'waiter', label: 'Thú phục vụ', desc: 'Bưng món nhanh hơn 60%', cost: 120, unlockLv: 1 },
  { id: 'cleaner', label: 'Thú dọn dẹp', desc: 'Tự gom Nón Lá rơi trên sàn', cost: 160, unlockLv: 3 },
  { id: 'cashier', label: 'Thú thu ngân', desc: 'Tăng 35% tiền tip mỗi bàn', cost: 220, unlockLv: 6 },
  { id: 'chef_panda', label: 'Đầu bếp Gấu Trúc', desc: 'Tăng 30% giá trị mọi món ăn', cost: 350, unlockLv: 12 },
  { id: 'guard_dog', label: 'Bảo vệ Cún Vàng', desc: 'Tự động đuổi Trộm & Chồn Hôi', cost: 480, unlockLv: 18 },
  { id: 'musician', label: 'Nhạc công Sóc Nhỏ', desc: 'Tự động mời khách mới mỗi 7 giây', cost: 650, unlockLv: 25 },
] as const;

export type StaffId = (typeof STAFF_TYPES)[number]['id'];

export const UPGRADES = [
  {
    id: 'tablesLevel',
    label: 'Bàn gỗ tre & Khăn lụa',
    costs: [70, 130, 210, 310, 440, 600, 800, 1050, 1350],
    desc: 'Mở rộng thêm bàn ăn & tăng 15% tip/cấp',
  },
  {
    id: 'counterLevel',
    label: 'Quầy thu ngân & Hũ lộc',
    costs: [90, 160, 250, 370, 520, 700, 920],
    desc: 'Tăng 20% tốc độ phục vụ & thanh toán/cấp',
  },
  {
    id: 'kitchenLevel',
    label: 'Gian bếp & Nồi đồng',
    costs: [110, 190, 300, 440, 610, 820, 1080, 1380, 1750],
    desc: 'Nấu món đậm đà, tăng 18% giá món/cấp',
  },
  {
    id: 'decorLevel',
    label: 'Đèn lồng & Tranh Đông Hồ',
    costs: [85, 150, 240, 360, 500, 680, 900],
    desc: 'Trang trí quán rực rỡ, hút thêm Phú Ông',
  },
  {
    id: 'gardenLevel',
    label: 'Vườn rau hữu cơ & Hồ sen',
    costs: [100, 180, 280, 410, 580, 780],
    desc: 'Tăng tỉ lệ rơi Điểm Sao Xanh khi thu hoạch',
  },
  {
    id: 'teaStationLevel',
    label: 'Trạm trà sen & Chè mát',
    costs: [95, 170, 265, 390, 540, 730],
    desc: 'Khách thưởng trà tặng thêm Nón Lá mỗi lượt',
  },
] as const;

export type UpgradeId = (typeof UPGRADES)[number]['id'];

interface Customer {
  id: number;
  type: CustomerType;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  state: 'entering' | 'ordering' | 'eating' | 'fleeing' | 'leaving';
  dish: DishId;
  eatTimer: number;
  orderTimer: number;
  bubbleTimer: number;
  bubbleText: string | null;
  speed: number;
  seatedTable: number;
}

interface Coin {
  x: number;
  y: number;
  vy: number;
  vx: number;
  value: number;
  collected: boolean;
  big?: boolean;
}

interface Smoke {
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

const ALL_TABLE_POSITIONS = [
  { x: 115, y: 245 },
  { x: 275, y: 245 },
  { x: 435, y: 245 },
  { x: 115, y: 340 },
  { x: 275, y: 340 },
  { x: 435, y: 340 },
];

const CANVAS_W = 640;
const CANVAS_H = 420;
const FLOOR_Y = 412;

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
  private customers: Customer[] = [];
  private coins: Coin[] = [];
  private smokes: Smoke[] = [];
  private sparkles: Sparkle[] = [];
  private nextId = 1;
  private cleanerTimer = 0;
  private musicianTimer = 0;
  private guardTimer = 0;
  private eventCooldown = 8;
  public servedTotal = 0;
  public activeEvent: GameEvent | null = null;
  public onTapFeedback: ((msg: string) => void) | null = null;

  constructor(private cb: GameCallbacks) {}

  attach(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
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

  private getActiveTables(tablesLevel: number) {
    const count = Math.min(ALL_TABLE_POSITIONS.length, 3 + Math.floor((tablesLevel - 1) / 2));
    return ALL_TABLE_POSITIONS.slice(0, count);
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

  private spawnRandomEvent() {
    if (this.activeEvent) return;
    const st = this.cb.getState();
    const tycoonChance = Math.min(0.75, 0.45 + (st.decorLevel - 1) * 0.04);
    const kind: EventKind = Math.random() < tycoonChance ? 'tycoon' : 'skunk';
    if (kind === 'tycoon') {
      this.activeEvent = {
        kind,
        x: -50,
        y: 235,
        timer: 0,
        taps: 0,
        hits: 0,
        speed: 85,
        fleeing: false,
        sparkleTimer: 0,
        direction: 1,
        targetXSafe: 320,
      };
    } else {
      this.activeEvent = {
        kind,
        x: -40,
        y: 265,
        timer: 0,
        taps: 0,
        hits: SKUNK_HITS_NEEDED,
        speed: 60,
        fleeing: false,
        sparkleTimer: 0,
        direction: 1,
      };
    }
    this.cb.onEvent?.(kind);
  }

  handleTap(x: number, y: number): { kind: EventKind; hit: boolean } | null {
    const ev = this.activeEvent;
    if (!ev || ev.fleeing) return null;
    const radius = ev.kind === 'tycoon' ? 52 : 38;
    const dx = x - ev.x;
    const dy = y - ev.y;
    if (Math.hypot(dx, dy) > radius) return { kind: ev.kind, hit: false };

    if (ev.kind === 'tycoon') {
      ev.taps++;
      ev.sparkleTimer = 0.2;
      const st = this.cb.getState();
      const bonus = 5 + Math.floor(st.level * 0.4);
      for (let i = 0; i < 3; i++) {
        this.coins.push({
          x: ev.x + (Math.random() * 60 - 30),
          y: ev.y + 20,
          vy: -150 - Math.random() * 80,
          vx: Math.random() * 60 - 30,
          value: bonus + Math.floor(Math.random() * 6),
          collected: false,
          big: true,
        });
      }
      if (ev.taps % 5 === 0) {
        this.cb.onStars(1);
      }
      return { kind: 'tycoon', hit: true };
    }
    if (ev.kind === 'skunk') {
      ev.taps++;
      if (ev.taps >= ev.hits) {
        this.cb.onXp?.(20);
        this.resolveEvent('success');
      }
      return { kind: 'skunk', hit: true };
    }
    if (ev.kind === 'thief') {
      ev.taps++;
      ev.hits--;
      if (ev.hits <= 0) {
        this.cb.onXp?.(25);
        this.resolveEvent('success');
      }
      return { kind: 'thief', hit: true };
    }
    return null;
  }

  private resolveEvent(resolved: 'success' | 'fail') {
    const ev = this.activeEvent;
    if (!ev) return;
    this.cb.onEventEnd?.(ev.kind, resolved);
    ev.fleeing = true;
    if (ev.kind === 'tycoon') {
      const st = this.cb.getState();
      this.coins.push({
        x: ev.x,
        y: ev.y + 20,
        vy: -200,
        vx: 0,
        value: 60 + st.level * 4,
        collected: false,
        big: true,
      });
      this.cb.onXp?.(30);
      this.sparkles.push({ x: ev.x, y: ev.y, life: 1, size: 32 });
    }
  }

  private clearEvent() {
    this.activeEvent = null;
    this.eventCooldown = 13 + Math.random() * 9;
  }

  invite() {
    const st = this.cb.getState();
    const tables = this.getActiveTables(st.tablesLevel);
    const taken = new Set(
      this.customers.filter((c) => c.state !== 'leaving').map((c) => c.seatedTable),
    );
    const freeTable = tables.findIndex((_, i) => !taken.has(i));
    if (freeTable === -1) return false;
    const types: CustomerType[] = ['dog', 'cat', 'hedgehog', 'sparrow', 'rabbit', 'panda'];
    const type = types[Math.floor(Math.random() * types.length)];
    const pool = st.unlockedDishes.length > 0 ? st.unlockedDishes : ['pho'];
    const dish = pool[Math.floor(Math.random() * pool.length)] as DishId;
    const tp = tables[freeTable];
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
      orderTimer: 0,
      bubbleTimer: 0,
      bubbleText: null,
      speed: 75 + Math.random() * 40,
      seatedTable: freeTable,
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

  private update(dt: number) {
    const st = this.cb.getState();
    const hasWaiter = st.staff.includes('waiter');
    const hasCleaner = st.staff.includes('cleaner');
    const hasCashier = st.staff.includes('cashier');
    const hasPandaChef = st.staff.includes('chef_panda');
    const hasGuard = st.staff.includes('guard_dog');
    const hasMusician = st.staff.includes('musician');

    const speedMul = (st.penalty ? 0.55 : 1) * (1 + (st.counterLevel - 1) * 0.2);

    this.eventCooldown -= dt;
    if (this.eventCooldown <= 0 && !this.activeEvent && !st.penalty) {
      this.spawnRandomEvent();
    }

    if (this.activeEvent) {
      this.updateEvent(dt);
      // Guard dog automatically helps chase off skunk/thief!
      if (
        hasGuard &&
        !this.activeEvent.fleeing &&
        (this.activeEvent.kind === 'skunk' || this.activeEvent.kind === 'thief')
      ) {
        this.guardTimer += dt;
        if (this.guardTimer >= 0.7) {
          this.guardTimer = 0;
          this.handleTap(this.activeEvent.x, this.activeEvent.y);
        }
      }
    }

    for (const c of this.customers) {
      if (c.state === 'entering') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          c.state = 'ordering';
          const dishObj = DISHES.find((d) => d.id === c.dish) ?? DISHES[0];
          c.bubbleText = `1 ${dishObj.label}!`;
          c.bubbleTimer = 999;
        } else {
          c.x += (dx / dist) * c.speed * dt;
          c.y += (dy / dist) * c.speed * dt;
        }
      } else if (c.state === 'ordering') {
        c.orderTimer += dt * speedMul * (hasWaiter ? 1.6 : 1);
        if (c.orderTimer > 2.8) {
          c.state = 'eating';
          c.bubbleText = null;
          c.eatTimer = 3.8 + Math.random() * 2.5;
        }
      } else if (c.state === 'eating') {
        c.eatTimer -= dt * speedMul * (hasWaiter ? 1.3 : 1);
        if (c.eatTimer <= 0) {
          c.state = 'leaving';
          c.bubbleText = 'Tuyệt cú mèo!';
          c.bubbleTimer = 2;
          const dish = DISHES.find((d) => d.id === c.dish) ?? DISHES[0];
          const kitchenMul = 1 + (st.kitchenLevel - 1) * 0.18 + (hasPandaChef ? 0.3 : 0);
          const tipMul =
            (hasCashier ? 1.35 : 1) *
            (1 + (st.tablesLevel - 1) * 0.15) *
            (st.penalty ? 0.5 : 1);
          const teaBonus = (st.teaStationLevel - 1) * 3;
          const value = Math.max(1, Math.round(dish.price * kitchenMul * tipMul + teaBonus));
          this.coins.push({
            x: c.x + (Math.random() * 24 - 12),
            y: c.y + 30,
            vy: -65,
            vx: 0,
            value,
            collected: false,
          });
          this.servedTotal++;
          this.cb.onXp?.(12 + Math.floor(dish.price * 0.25));
        }
      } else if (c.state === 'leaving' || c.state === 'fleeing') {
        c.bubbleTimer -= dt;
        if (c.bubbleTimer <= 0) c.bubbleText = null;
        c.x -= c.speed * (c.state === 'fleeing' ? 3 : 1.5) * dt;
        if (c.state === 'fleeing') c.bubbleText = c.bubbleText ?? 'Chạy mau!';
      }
      if (c.bubbleText && c.state !== 'ordering') {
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

    if (Math.random() < dt * 2.5) {
      this.smokes.push({
        x: 585 + Math.random() * 20,
        y: 135,
        r: 3 + Math.random() * 4,
        alpha: 0.6,
        color: '#EDE5D5',
      });
    }
    for (const s of this.smokes) {
      s.y -= 22 * dt;
      s.r += 9 * dt;
      s.alpha -= 0.3 * dt;
    }
    this.smokes = this.smokes.filter((s) => s.alpha > 0);

    for (const sp of this.sparkles) {
      sp.life -= dt * 1.4;
      sp.size += 40 * dt;
    }
    this.sparkles = this.sparkles.filter((sp) => sp.life > 0);

    if (hasCleaner) {
      this.cleanerTimer += dt;
      if (this.cleanerTimer > 4.5) {
        this.cleanerTimer = 0;
        const total = this.collectCoins();
        if (total > 0) this.cb.onCoins(total);
      }
    }

    if (hasMusician) {
      this.musicianTimer += dt;
      if (this.musicianTimer > 7) {
        this.musicianTimer = 0;
        this.invite();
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
        if (ev.timer > TYCOON_TAP_TIME) {
          this.resolveEvent('fail');
        }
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
            x: ev.x + Math.random() * 20 - 10,
            y: ev.y - 10,
            r: 6 + Math.random() * 6,
            alpha: 0.5,
            color: '#8BC48A',
          });
        }
        if (ev.timer > 2.2) {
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
          if (!coin.collected && Math.hypot(coin.x - ev.x, coin.y - ev.y) < 30) {
            coin.collected = true;
            coin.x = ev.x;
            coin.y = ev.y - 20;
            coin.vy = 0;
          }
        }
        if (ev.x > CANVAS_W + 40) {
          const stolen = this.coins
            .filter((c) => c.collected)
            .reduce((s, c) => s + c.value, 0);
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
    this.drawBackground(st.decorLevel, st.level);
    this.drawGardenAndTea(st.gardenLevel, st.teaStationLevel);
    this.drawKitchen(st.kitchenLevel);
    this.drawCounter(st.counterLevel);
    this.drawTables(st.tablesLevel);
    this.drawStaffBadges(st.staff);

    const sorted = [...this.customers].sort((a, b) => a.y - b.y);
    for (const c of sorted) this.drawCustomer(c);
    for (const coin of this.coins) if (!coin.collected) this.drawCoin(coin);

    if (this.activeEvent) this.drawEvent(this.activeEvent);

    for (const s of this.smokes) {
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
  }

  private drawBackground(decorLevel: number, gameLevel: number) {
    const ctx = this.ctx!;
    // Wall & wooden floor evolve as level grows
    ctx.fillStyle = gameLevel >= 25 ? '#F9EDD2' : '#F5E6C8';
    ctx.fillRect(0, 0, CANVAS_W, 200);
    ctx.fillStyle = gameLevel >= 30 ? '#C98A42' : '#DCA75E';
    ctx.fillRect(0, 200, CANVAS_W, CANVAS_H - 200);
    ctx.strokeStyle = '#B87D38';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 200 + i * 38);
      ctx.lineTo(CANVAS_W, 200 + i * 38);
      ctx.stroke();
    }

    // Bamboo screen
    ctx.fillStyle = '#B8CE8A';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 1.5;
    const stalks = Math.min(7, 4 + Math.floor(decorLevel / 2));
    for (let i = 0; i < stalks; i++) {
      ctx.fillRect(18 + i * 14, 42, 7, 115);
      ctx.strokeRect(18 + i * 14, 42, 7, 115);
    }

    // Red lanterns (more lanterns as decorLevel grows)
    const lanternCount = Math.min(4, 1 + Math.floor(decorLevel / 2));
    for (let i = 0; i < lanternCount; i++) {
      const lx = i === 0 ? 68 : i === 1 ? 155 : i === 2 ? 465 : 535;
      ctx.strokeStyle = '#4A3F35';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 10);
      ctx.lineTo(lx, 28);
      ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#E86A5B' : '#F5B841';
      ctx.beginPath();
      ctx.ellipse(lx, 43, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Dong Ho folk painting on wall at decorLevel >= 3
    if (decorLevel >= 3) {
      ctx.fillStyle = '#FFFDF6';
      ctx.strokeStyle = '#8B5A2B';
      ctx.lineWidth = 2.5;
      ctx.fillRect(130, 68, 54, 44);
      ctx.strokeRect(130, 68, 54, 44);
      ctx.fillStyle = '#E86A5B';
      ctx.beginPath();
      ctx.arc(157, 90, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Apricot blossom tree in pot at decorLevel >= 5
    if (decorLevel >= 5) {
      ctx.fillStyle = '#B05B3A';
      ctx.strokeStyle = '#4A3F35';
      ctx.fillRect(190, 165, 24, 22);
      ctx.strokeRect(190, 165, 24, 22);
      ctx.fillStyle = '#FFD166';
      for (const [bx, by] of [
        [195, 152],
        [208, 148],
        [202, 138],
        [214, 156],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Restaurant Signboard (upgrades with level)
    ctx.fillStyle = gameLevel >= 35 ? '#7A3E1D' : '#8B5A2B';
    ctx.fillRect(205, 12, 230, 40);
    ctx.strokeStyle = gameLevel >= 20 ? '#FFD700' : '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(205, 12, 230, 40);
    ctx.fillStyle = '#FFF3DC';
    ctx.font = 'bold 18px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`QUÁN ĂN VIỆT NAM · LV.${gameLevel}`, 320, 38);
  }

  private drawGardenAndTea(gardenLevel: number, teaLevel: number) {
    const ctx = this.ctx!;
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2;

    // Organic herb planters on left wall
    if (gardenLevel >= 2) {
      ctx.fillStyle = '#A97142';
      ctx.fillRect(16, 174, 68, 22);
      ctx.strokeRect(16, 174, 68, 22);
      ctx.fillStyle = '#6FB95C';
      for (let i = 0; i < Math.min(5, gardenLevel); i++) {
        ctx.beginPath();
        ctx.arc(26 + i * 12, 170, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Lotus tub at gardenLevel >= 4
    if (gardenLevel >= 4) {
      ctx.fillStyle = '#7EC4CF';
      ctx.beginPath();
      ctx.ellipse(54, 212, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F79AC0';
      ctx.beginPath();
      ctx.arc(54, 210, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tea & Sweet Soup station next to counter
    if (teaLevel >= 2) {
      ctx.fillStyle = '#D9B382';
      ctx.fillRect(382, 162, 52, 42);
      ctx.strokeRect(382, 162, 52, 42);
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      ctx.arc(398, 154, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (teaLevel >= 4) {
        ctx.fillStyle = '#A7D58A';
        ctx.beginPath();
        ctx.arc(420, 155, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  private drawCounter(level: number) {
    const ctx = this.ctx!;
    ctx.fillStyle = level >= 5 ? '#8B5A2B' : '#A97142';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.fillRect(445, 155, 90, 55);
    ctx.strokeRect(445, 155, 90, 55);
    const jarX = 560;
    ctx.fillStyle = 'rgba(223,240,245,0.9)';
    ctx.beginPath();
    ctx.roundRect(jarX - 15, 128, 30, 34, 5);
    ctx.fill();
    ctx.stroke();
    const coinsInJar = Math.min(5, this.coins.length);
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
      ctx.fillRect(485, 140, 15, 13);
      ctx.strokeRect(485, 140, 15, 13);
    }
    if (level >= 4) {
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(516, 144, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawKitchen(level: number) {
    const ctx = this.ctx!;
    ctx.fillStyle = level >= 6 ? '#F3DFBA' : '#E8D5B0';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.fillRect(575, 85, 65, 125);
    ctx.strokeRect(575, 85, 65, 125);
    ctx.fillStyle = '#6E5C4A';
    ctx.fillRect(585, 178, 50, 30);
    ctx.strokeRect(585, 178, 50, 30);
    ctx.fillStyle = level >= 5 ? '#D49B35' : '#8B8B8B';
    ctx.beginPath();
    ctx.arc(610, 176, 13, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    // Chef bear
    ctx.fillStyle = '#C08A4A';
    ctx.beginPath();
    ctx.arc(600, 150, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(591, 141, 4.5, 0, Math.PI * 2);
    ctx.arc(609, 141, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4A3F35';
    ctx.beginPath();
    ctx.arc(596, 149, 1.8, 0, Math.PI * 2);
    ctx.arc(604, 149, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(600, 134, 9, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    if (level >= 3) {
      ctx.fillStyle = '#F5C97B';
      ctx.beginPath();
      ctx.arc(630, 170, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (level >= 7) {
      ctx.fillStyle = '#E86A5B';
      ctx.fillRect(584, 96, 12, 16);
      ctx.strokeRect(584, 96, 12, 16);
    }
  }

  private drawTables(level: number) {
    const ctx = this.ctx!;
    const tables = this.getActiveTables(level);
    const woodColor = level >= 7 ? '#7A3E1D' : level >= 4 ? '#9C6234' : '#C08A4A';
    for (const tp of tables) {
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
        ctx.fillStyle = level >= 6 ? '#FFD166' : '#E86A5B';
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y - 2, 28, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawStaffBadges(staff: string[]) {
    if (staff.length === 0) return;
    const ctx = this.ctx!;
    const icons: Record<string, string> = {
      waiter: '🐱',
      cleaner: '🦔',
      cashier: '🐰',
      chef_panda: '🐼',
      guard_dog: '🐕',
      musician: '🐿️',
    };
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'left';
    staff.forEach((id, idx) => {
      ctx.fillText(icons[id] ?? '🐾', 235 + idx * 26, 74);
    });
  }

  private drawCustomer(c: Customer) {
    const ctx = this.ctx!;
    const bodyColor = {
      dog: '#E8B04A',
      cat: '#9B8B7B',
      hedgehog: '#B08B5B',
      sparrow: '#7BA8C9',
      rabbit: '#F0E4D0',
      panda: '#FFFFFF',
    }[c.type];
    const sitting = c.state === 'ordering' || c.state === 'eating';
    const bx = c.x;
    const by = sitting ? c.y + 16 : c.y + 20;

    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(bx, by, 17, sitting ? 13 : 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const hy = sitting ? by - 20 : by - 27;
    ctx.beginPath();
    ctx.arc(bx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (c.type === 'dog') {
      ctx.beginPath();
      ctx.ellipse(bx - 10, hy - 3, 4.5, 8, 0.3, 0, Math.PI * 2);
      ctx.ellipse(bx + 10, hy - 3, 4.5, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.type === 'cat') {
      ctx.beginPath();
      ctx.moveTo(bx - 11, hy - 6);
      ctx.lineTo(bx - 6, hy - 15);
      ctx.lineTo(bx - 2, hy - 6);
      ctx.closePath();
      ctx.moveTo(bx + 11, hy - 6);
      ctx.lineTo(bx + 6, hy - 15);
      ctx.lineTo(bx + 2, hy - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (c.type === 'panda') {
      ctx.fillStyle = '#3A3A3A';
      ctx.beginPath();
      ctx.arc(bx - 9, hy - 10, 4.5, 0, Math.PI * 2);
      ctx.arc(bx + 9, hy - 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.type === 'hedgehog') {
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(bx + i * 6, hy - 7);
        ctx.lineTo(bx + i * 6 + 3, hy - 17 - (2 - Math.abs(i)) * 2);
        ctx.lineTo(bx + i * 6 + 6, hy - 7);
      }
      ctx.fill();
      ctx.stroke();
    } else if (c.type === 'sparrow') {
      ctx.fillStyle = '#E8A04A';
      ctx.beginPath();
      ctx.moveTo(bx - 11, hy + 1);
      ctx.lineTo(bx - 18, hy + 4);
      ctx.lineTo(bx - 11, hy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (c.type === 'rabbit') {
      ctx.beginPath();
      ctx.ellipse(bx - 6, hy - 19, 4, 11, -0.2, 0, Math.PI * 2);
      ctx.ellipse(bx + 6, hy - 19, 4, 11, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#4A3F35';
    ctx.beginPath();
    ctx.arc(bx - 4.5, hy - 2, 2, 0, Math.PI * 2);
    ctx.arc(bx + 4.5, hy - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, hy + 3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (c.state === 'eating') {
      ctx.fillStyle = '#FFF3DC';
      ctx.beginPath();
      ctx.ellipse(bx, c.y + 26, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E8A04A';
      ctx.beginPath();
      ctx.ellipse(bx, c.y + 24, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (c.bubbleText) {
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - 46, hy - 58, 92, 24, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 5, hy - 34);
      ctx.lineTo(bx, hy - 26);
      ctx.lineTo(bx + 5, hy - 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A3F35';
      ctx.font = '13px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.bubbleText, bx, hy - 41);
    }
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
      ctx.fillText(`Phú Ông — Bấm! ⏱${remain.toFixed(0)}s`, ev.x, ev.y + 58);
    } else if (ev.kind === 'skunk') {
      const bob = Math.sin(performance.now() / 150) * 2;
      ctx.fillStyle = '#3A3A3A';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + bob, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const remain = SKUNK_HITS_NEEDED - ev.taps;
      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 15px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Chồn Hôi! Bấm ${remain} lần để đuổi`, ev.x, ev.y + 42);
    } else if (ev.kind === 'thief') {
      const bob = Math.sin(performance.now() / 90) * 2;
      ctx.fillStyle = '#6E6259';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + bob, 24, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 15px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Kẻ Trộm! Bấm để chặn!', ev.x, ev.y + 46);
    }
    ctx.restore();
  }

  private drawCoin(coin: Coin) {
    const ctx = this.ctx!;
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2;
    const scale = coin.big ? 1.4 : 1;
    ctx.fillStyle = '#D9A05B';
    ctx.beginPath();
    ctx.moveTo(coin.x - 11 * scale, coin.y);
    ctx.lineTo(coin.x, coin.y - 14 * scale);
    ctx.lineTo(coin.x + 11 * scale, coin.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(coin.x, coin.y, 11 * scale, 3.5 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#C8904A';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF3DC';
    ctx.font = `bold ${Math.round(9 * scale)}px "Quicksand", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(coin.value), coin.x, coin.y - 3);
  }
}

export { CANVAS_W, CANVAS_H };
