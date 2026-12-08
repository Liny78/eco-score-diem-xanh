import type { GameStateData } from '@/lib/gameTypes';

export type CustomerType = 'dog' | 'cat' | 'hedgehog' | 'sparrow' | 'rabbit';

export const CUSTOMER_TYPES: { type: CustomerType; label: string }[] = [
  { type: 'dog', label: 'Chó vàng' },
  { type: 'cat', label: 'Mèo mướp' },
  { type: 'hedgehog', label: 'Nhím' },
  { type: 'sparrow', label: 'Chim sẻ' },
  { type: 'rabbit', label: 'Thỏ' },
];

export const DISHES = [
  { id: 'pho', label: 'Phở', price: 12 },
  { id: 'bun', label: 'Bún', price: 15 },
  { id: 'banhmi', label: 'Bánh mì', price: 18 },
  { id: 'banhbao', label: 'Bánh bao', price: 22 },
] as const;

export type DishId = (typeof DISHES)[number]['id'];

export const STAFF_TYPES = [
  { id: 'waiter', label: 'Thú phục vụ', desc: 'Phục vụ món nhanh hơn 60%', cost: 120 },
  { id: 'cashier', label: 'Thú thu ngân', desc: 'Tip tăng 30%', cost: 180 },
  { id: 'cleaner', label: 'Thú dọn dẹp', desc: 'Tự gom Nón Lá trên sàn', cost: 150 },
] as const;

export type StaffId = (typeof STAFF_TYPES)[number]['id'];

export const UPGRADES = [
  { id: 'tablesLevel', label: 'Bàn gỗ tre', costs: [80, 160], desc: 'Thêm khách & tip cao hơn' },
  { id: 'counterLevel', label: 'Quầy thu ngân', costs: [100, 200], desc: 'Phục vụ nhanh hơn' },
  { id: 'kitchenLevel', label: 'Gian bếp', costs: [120, 240], desc: 'Nấu món đắt hơn' },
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

// ----- Random events -----
export type EventKind = 'tycoon' | 'skunk' | 'thief';

interface GameEvent {
  kind: EventKind;
  x: number;
  y: number;
  timer: number; // remaining seconds
  taps: number; // taps so far
  hits: number; // hits needed (skunk) or thief hp
  speed: number;
  fleeing: boolean;
  sparkleTimer: number;
  direction: 1 | -1;
  targetXSafe?: number;
}

export const TYCOON_TAP_TIME = 10;
export const SKUNK_HITS_NEEDED = 3;

const TABLE_POSITIONS = [
  { x: 110, y: 250 },
  { x: 280, y: 250 },
  { x: 450, y: 250 },
  { x: 110, y: 340 },
  { x: 280, y: 340 },
  { x: 450, y: 340 },
];

const CANVAS_W = 640;
const CANVAS_H = 420;
const FLOOR_Y = 415;

export interface GameCallbacks {
  onCoins: (n: number) => void;
  onStars: (n: number) => void;
  onEvent?: (kind: EventKind) => void;
  onEventEnd?: (kind: EventKind, resolved: 'success' | 'fail') => void;
  getServedCount?: () => number;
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

  /** Spawn the thief manually — driven by CO2 overage from Page 1 */
  spawnThief(overByKg: number) {
    if (this.activeEvent) return;
    // faster the more you're over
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
    const roll = Math.random();
    const kind: EventKind = roll < 0.45 ? 'tycoon' : 'skunk';
    if (kind === 'tycoon') {
      this.activeEvent = {
        kind,
        x: -50,
        y: 240,
        timer: 0,
        taps: 0,
        hits: 0,
        speed: 80,
        fleeing: false,
        sparkleTimer: 0,
        direction: 1,
      };
      // enters to a random x then stays
      this.activeEvent.targetXSafe = 320;
    } else {
      this.activeEvent = {
        kind,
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
    }
    this.cb.onEvent?.(kind);
  }

  /** Player tapped canvas at canvas coords — returns handled event kind or null */
  handleTap(x: number, y: number): { kind: EventKind; hit: boolean } | null {
    const ev = this.activeEvent;
    if (!ev || ev.fleeing) return null;
    const radius = ev.kind === 'tycoon' ? 48 : 34;
    const dx = x - ev.x;
    const dy = y - ev.y;
    if (Math.hypot(dx, dy) > radius) return { kind: ev.kind, hit: false };

    if (ev.kind === 'tycoon') {
      ev.taps++;
      ev.sparkleTimer = 0.2;
      // coin shower
      for (let i = 0; i < 3; i++) {
        this.coins.push({
          x: ev.x + (Math.random() * 60 - 30),
          y: ev.y + 20,
          vy: -150 - Math.random() * 80,
          vx: Math.random() * 60 - 30,
          value: 5 + Math.floor(Math.random() * 8),
          collected: false,
          big: true,
        });
      }
      if (ev.taps % 6 === 0) {
        this.cb.onStars(1);
      }
      return { kind: 'tycoon', hit: true };
    }
    if (ev.kind === 'skunk') {
      ev.taps++;
      if (ev.taps >= ev.hits) {
        this.resolveEvent('success');
      }
      return { kind: 'skunk', hit: true };
    }
    if (ev.kind === 'thief') {
      ev.taps++;
      ev.hits--;
      if (ev.hits <= 0) {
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
      // big farewell bonus
      this.coins.push({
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

  invite() {
    const taken = new Set(this.customers.filter((c) => c.state !== 'leaving').map((c) => c.seatedTable));
    const freeTable = TABLE_POSITIONS.findIndex((_, i) => !taken.has(i));
    if (freeTable === -1) return false;
    const types: CustomerType[] = ['dog', 'cat', 'hedgehog', 'sparrow', 'rabbit'];
    const type = types[Math.floor(Math.random() * types.length)];
    const st = this.cb.getState();
    const dish = st.unlockedDishes[Math.floor(Math.random() * st.unlockedDishes.length)] as DishId;
    const tp = TABLE_POSITIONS[freeTable];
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
      speed: 70 + Math.random() * 40,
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
    const speedMul = (st.penalty ? 0.55 : 1) * (1 + (st.counterLevel - 1) * 0.2);

    // random event spawner (never while thief is around)
    this.eventCooldown -= dt;
    if (this.eventCooldown <= 0 && !this.activeEvent && !st.penalty) {
      this.spawnRandomEvent();
    }

    // ----- event updates -----
    if (this.activeEvent) this.updateEvent(dt);

    for (const c of this.customers) {
      if (c.state === 'entering') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          c.state = 'ordering';
          c.bubbleText = `Cho 1 ${DISHES.find((d) => d.id === c.dish)!.label}!`;
          c.bubbleTimer = 999;
        } else {
          c.x += (dx / dist) * c.speed * dt;
          c.y += (dy / dist) * c.speed * dt;
        }
      } else if (c.state === 'ordering') {
        c.orderTimer += dt * speedMul * (hasWaiter ? 1.6 : 1);
        if (c.orderTimer > 3) {
          c.state = 'eating';
          c.bubbleText = null;
          c.eatTimer = 4 + Math.random() * 3;
        }
      } else if (c.state === 'eating') {
        c.eatTimer -= dt * speedMul * (hasWaiter ? 1.3 : 1);
        if (c.eatTimer <= 0) {
          c.state = 'leaving';
          c.bubbleText = 'Ngon quá!';
          c.bubbleTimer = 2;
          const dish = DISHES.find((d) => d.id === c.dish)!;
          const tipMul =
            (hasCashier ? 1.3 : 1) *
            (1 + (st.tablesLevel - 1) * 0.15) *
            (st.penalty ? 0.5 : 1);
          const value = Math.max(1, Math.round(dish.price * tipMul));
          this.coins.push({
            x: c.x + (Math.random() * 24 - 12),
            y: c.y + 30,
            vy: -60,
            vx: 0,
            value,
            collected: false,
          });
          this.servedTotal++;
        }
      } else if (c.state === 'leaving' || c.state === 'fleeing') {
        c.bubbleTimer -= dt;
        if (c.bubbleTimer <= 0) c.bubbleText = null;
        c.x -= c.speed * (c.state === 'fleeing' ? 3 : 1.5) * dt;
        if (c.state === 'fleeing') c.bubbleText = c.bubbleText ?? 'Trốn thôi!';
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
      this.smokes.push({ x: 585 + Math.random() * 20, y: 140, r: 3 + Math.random() * 4, alpha: 0.6, color: '#EDE5D5' });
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
      if (this.cleanerTimer > 5) {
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
        // walk in first, then stand still while the clock runs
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
      // sparkles aura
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
        // wander into the middle, stink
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
        // scare nearby customers after 2s of stink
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
        // moves right, grabs coins when passing them
        ev.x += ev.speed * dt;
        ev.y = 300 + Math.sin(ev.x / 40) * 30;
        // steal nearby coins
        for (const coin of this.coins) {
          if (!coin.collected && Math.hypot(coin.x - ev.x, coin.y - ev.y) < 30) {
            coin.collected = true;
            coin.x = ev.x;
            coin.y = ev.y - 20;
            coin.vy = 0;
          }
        }
        // escaped with coins?
        if (ev.x > CANVAS_W + 40) {
          const stolen = this.coins.filter((c) => c.collected).reduce((s, c) => s + c.value, 0);
          this.coins = this.coins.filter((c) => !c.collected);
          if (stolen > 0) {
            this.cb.onCoins(-stolen);
          }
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
    this.drawBackground();
    this.drawKitchen(st.kitchenLevel);
    this.drawCounter(st.counterLevel);
    this.drawTables(st.tablesLevel);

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

  private drawEvent(ev: GameEvent) {
    const ctx = this.ctx!;
    ctx.save();
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;

    if (ev.kind === 'tycoon') {
      // fancy pig — "Đại gia Phú Ông"
      const wobble = Math.sin(performance.now() / 100) * 3;
      // body
      ctx.fillStyle = '#F4B6C2';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + wobble, 44, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // head
      ctx.fillStyle = '#F9C9D4';
      ctx.beginPath();
      ctx.arc(ev.x + 34, ev.y - 18 + wobble, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // snout
      ctx.fillStyle = '#E8919F';
      ctx.beginPath();
      ctx.ellipse(ev.x + 52, ev.y - 14 + wobble, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // eyes with monocle
      ctx.fillStyle = '#4A3F35';
      ctx.beginPath();
      ctx.arc(ev.x + 30, ev.y - 24 + wobble, 2.5, 0, Math.PI * 2);
      ctx.arc(ev.x + 44, ev.y - 24 + wobble, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B8860B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ev.x + 44, ev.y - 24 + wobble, 7, 0, Math.PI * 2);
      ctx.moveTo(ev.x + 51, ev.y - 24 + wobble);
      ctx.lineTo(ev.x + 56, ev.y - 16 + wobble);
      ctx.stroke();
      ctx.strokeStyle = '#4A3F35';
      // gold hat
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.moveTo(ev.x + 18, ev.y - 38 + wobble);
      ctx.lineTo(ev.x + 34, ev.y - 58 + wobble);
      ctx.lineTo(ev.x + 50, ev.y - 38 + wobble);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // ears
      ctx.fillStyle = '#F4B6C2';
      ctx.beginPath();
      ctx.moveTo(ev.x + 16, ev.y - 34 + wobble);
      ctx.lineTo(ev.x + 8, ev.y - 46 + wobble);
      ctx.lineTo(ev.x + 24, ev.y - 42 + wobble);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // timer ring + label
      const remain = Math.max(0, TYCOON_TAP_TIME - ev.timer);
      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 15px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Phú Ông — Bấm! ⏱${remain.toFixed(0)}s`, ev.x, ev.y + 62);
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 13px "Quicksand", sans-serif';
      ctx.fillText(`+${ev.taps * 3} Nón Lá`, ev.x, ev.y + 78);
    } else if (ev.kind === 'skunk') {
      // skunk
      const bob = Math.sin(performance.now() / 150) * 2;
      ctx.fillStyle = '#3A3A3A';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + bob, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // white stripe
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ev.x - 4, ev.y - 6 + bob, 18, 4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // head
      ctx.fillStyle = '#3A3A3A';
      ctx.beginPath();
      ctx.arc(ev.x - 24, ev.y - 6 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // tail up
      ctx.beginPath();
      ctx.ellipse(ev.x + 30, ev.y - 14 + bob, 12, 9, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ev.x + 32, ev.y - 16 + bob, 6, 3, 0.6, 0, Math.PI * 2);
      ctx.fill();
      // eyes
      ctx.fillStyle = '#E86A5B';
      ctx.beginPath();
      ctx.arc(ev.x - 28, ev.y - 9 + bob, 2, 0, Math.PI * 2);
      ctx.arc(ev.x - 20, ev.y - 9 + bob, 2, 0, Math.PI * 2);
      ctx.fill();
      // hit counter
      const remain = SKUNK_HITS_NEEDED - ev.taps;
      ctx.fillStyle = '#4A3F35';
      ctx.font = 'bold 15px "Patrick Hand", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Chồn Hôi! Bấm ${remain} lần để đuổi`, ev.x, ev.y + 44);
    } else if (ev.kind === 'thief') {
      // sneaky raccoon thief with sack
      const bob = Math.sin(performance.now() / 90) * 2;
      ctx.fillStyle = '#6E6259';
      ctx.beginPath();
      ctx.ellipse(ev.x, ev.y + bob, 24, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // mask
      ctx.fillStyle = '#2E2A26';
      ctx.beginPath();
      ctx.ellipse(ev.x - 10, ev.y - 8 + bob, 12, 5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // head
      ctx.fillStyle = '#6E6259';
      ctx.beginPath();
      ctx.arc(ev.x - 20, ev.y - 10 + bob, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // eyes (white in mask)
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(ev.x - 24, ev.y - 11 + bob, 3, 0, Math.PI * 2);
      ctx.arc(ev.x - 16, ev.y - 11 + bob, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4A3F35';
      ctx.beginPath();
      ctx.arc(ev.x - 24, ev.y - 11 + bob, 1.5, 0, Math.PI * 2);
      ctx.arc(ev.x - 16, ev.y - 11 + bob, 1.5, 0, Math.PI * 2);
      ctx.fill();
      // stolen sack
      ctx.fillStyle = '#B08B5B';
      ctx.beginPath();
      ctx.arc(ev.x + 28, ev.y - 4 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#8B5A2B';
      ctx.beginPath();
      ctx.moveTo(ev.x + 22, ev.y - 12 + bob);
      ctx.lineTo(ev.x + 34, ev.y - 12 + bob);
      ctx.stroke();
      // health bar
      const maxHits = 8;
      const pct = Math.max(0, ev.hits / maxHits);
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

  private drawBackground() {
    const ctx = this.ctx!;
    ctx.fillStyle = '#F5E6C8';
    ctx.fillRect(0, 0, CANVAS_W, 200);
    ctx.fillStyle = '#DCA75E';
    ctx.fillRect(0, 200, CANVAS_W, CANVAS_H - 200);
    ctx.strokeStyle = '#C78F49';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 200 + i * 38);
      ctx.lineTo(CANVAS_W, 200 + i * 38);
      ctx.stroke();
    }
    // bamboo decor
    ctx.fillStyle = '#B8CE8A';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(25 + i * 16, 40, 7, 115);
      ctx.strokeRect(25 + i * 16, 40, 7, 115);
    }
    // lantern
    ctx.fillStyle = '#E86A5B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(70, 10);
    ctx.lineTo(70, 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(70, 45, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // sign
    ctx.fillStyle = '#8B5A2B';
    ctx.fillRect(210, 12, 220, 38);
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(210, 12, 220, 38);
    ctx.fillStyle = '#FFF3DC';
    ctx.font = 'bold 20px "Patrick Hand", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QUÁN ĂN VIỆT NAM', 320, 38);
  }

  private drawCounter(level: number) {
    const ctx = this.ctx!;
    ctx.fillStyle = '#A97142';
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
    if (level >= 3) {
      ctx.fillStyle = '#A7D58A';
      ctx.fillRect(508, 135, 18, 18);
      ctx.strokeRect(508, 135, 18, 18);
    }
  }

  private drawKitchen(level: number) {
    const ctx = this.ctx!;
    ctx.fillStyle = '#E8D5B0';
    ctx.strokeStyle = '#4A3F35';
    ctx.lineWidth = 2.5;
    ctx.fillRect(575, 85, 65, 125);
    ctx.strokeRect(575, 85, 65, 125);
    ctx.fillStyle = '#6E5C4A';
    ctx.fillRect(585, 178, 50, 30);
    ctx.strokeRect(585, 178, 50, 30);
    ctx.fillStyle = '#8B8B8B';
    ctx.beginPath();
    ctx.arc(610, 176, 13, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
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
    if (level >= 2) {
      ctx.fillStyle = '#F5C97B';
      ctx.beginPath();
      ctx.arc(630, 170, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawTables(level: number) {
    const ctx = this.ctx!;
    const colors = ['#C08A4A', '#A97142', '#8B5A2B'][level - 1] ?? '#C08A4A';
    for (const tp of TABLE_POSITIONS) {
      ctx.fillStyle = colors;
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
        ctx.fillStyle = '#E86A5B';
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y - 2, 30, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawCustomer(c: Customer) {
    const ctx = this.ctx!;
    const bodyColor = {
      dog: '#E8B04A',
      cat: '#9B8B7B',
      hedgehog: '#B08B5B',
      sparrow: '#7BA8C9',
      rabbit: '#F0E4D0',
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
      ctx.roundRect(bx - 42, hy - 58, 84, 24, 8);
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
