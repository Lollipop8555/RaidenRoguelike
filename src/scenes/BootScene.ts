import Phaser from 'phaser';
import { assertData } from '../data';
import { BOSSES, BOSS_ORDER } from '../data/bosses';
import { ART_SCALE } from '../config/gameConfig';
import { ENEMIES, ENEMY_IDS } from '../data/enemies';
import { WEAPON_IDS } from '../data/weapons';

type Pt = [number, number];

const V = (pts: Pt[]): Phaser.Math.Vector2[] => pts.map(([x, y]) => new Phaser.Math.Vector2(x, y));

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.makeTextures();
    try {
      assertData();
    } catch (err) {
      this.showError(err instanceof Error ? err.message : String(err));
      return;
    }
    this.scene.start('Battle');
  }

  private makeTextures(): void {
    const g = this.add.graphics();
    const emit = (key: string, w: number, h: number): void => {
      g.setScale(ART_SCALE);
      g.generateTexture(key, w * ART_SCALE, h * ART_SCALE);
      g.setScale(1);
    };

    const poly = (pts: Pt[], color: number, alpha = 1): void => {
      g.fillStyle(color, alpha);
      g.fillPoints(V(pts), true);
    };
    const outline = (pts: Pt[], color: number, width = 2, alpha = 0.55): void => {
      g.lineStyle(width, color, alpha);
      g.strokePoints(V(pts), true, true);
    };
    const circle = (x: number, y: number, r: number, color: number, alpha = 1): void => {
      g.fillStyle(color, alpha);
      g.fillCircle(x, y, r);
    };
    const roundRect = (x: number, y: number, w: number, h: number, r: number, color: number): void => {
      g.fillStyle(color, 1);
      g.fillRoundedRect(x, y, w, h, r);
    };

    // ---------------- 玩家机体：三层几何（机体 / 装甲 / 座舱 + 尾焰） ----------------
    // 突击型「锐」：尖锐三角，前掠翼
    g.clear();
    {
      const hull: Pt[] = [[26, 2], [44, 30], [38, 46], [26, 40], [14, 46], [8, 30]];
      poly(hull, 0x1c4f6e);
      poly([[26, 6], [40, 31], [34, 43], [26, 37], [18, 43], [12, 31]], 0x63d2ff);
      poly([[26, 10], [34, 30], [26, 33], [18, 30]], 0xd8f6ff);
      poly([[26, 33], [30, 47], [26, 44], [22, 47]], 0x9fe8ff);
      outline(hull, 0xffffff, 1.5, 0.35);
      circle(26, 40, 3, 0xfff2b0, 0.95);
      poly([[17, 47], [21, 54], [24, 47]], 0x2aa6d8, 0.85);
      poly([[35, 47], [31, 54], [28, 47]], 0x2aa6d8, 0.85);
      emit('ship-dart', 52, 56);
    }

    // 重装型「垒」：六边厚甲 + 侧舱
    g.clear();
    {
      const hull: Pt[] = [[26, 3], [43, 13], [46, 34], [36, 50], [16, 50], [6, 34], [9, 13]];
      poly(hull, 0x4a3208);
      poly([[26, 7], [40, 16], [42, 33], [34, 46], [18, 46], [10, 33], [12, 16]], 0xffd166);
      roundRect(16, 20, 20, 17, 4, 0x8a6420);
      poly([[26, 12], [33, 26], [26, 30], [19, 26]], 0xfff0c0);
      roundRect(4, 26, 8, 14, 3, 0xb98a2e);
      roundRect(40, 26, 8, 14, 3, 0xb98a2e);
      outline(hull, 0xffffff, 1.5, 0.3);
      circle(26, 40, 3, 0xfff2b0, 0.95);
      poly([[15, 46], [19, 54], [23, 46]], 0xd89a2a, 0.9);
      poly([[37, 46], [33, 54], [29, 46]], 0xd89a2a, 0.9);
      emit('ship-bulwark', 52, 56);
    }

    // 高速型「影」：细长箭形 + 薄翼
    g.clear();
    {
      const hull: Pt[] = [[26, 0], [33, 24], [29, 30], [26, 52], [23, 30], [19, 24]];
      poly(hull, 0x45102b);
      poly([[26, 5], [31, 24], [27, 29], [26, 46], [25, 29], [21, 24]], 0xff7ab6);
      poly([[26, 12], [30, 26], [26, 29], [22, 26]], 0xffe0ee);
      poly([[19, 26], [8, 44], [21, 36]], 0xff7ab6, 0.75);
      poly([[33, 26], [44, 44], [31, 36]], 0xff7ab6, 0.75);
      outline(hull, 0xffffff, 1.2, 0.4);
      circle(26, 42, 2.6, 0xfff2b0, 0.95);
      poly([[24, 46], [26, 55], [28, 46]], 0xff5aa0, 0.9);
      emit('ship-wisp', 52, 56);
    }

    // 炮击型「锥」：长机身 + 顶部炮管
    g.clear();
    {
      const hull: Pt[] = [[26, 2], [33, 16], [32, 34], [38, 46], [26, 41], [14, 46], [20, 34], [19, 16]];
      poly(hull, 0x14503c);
      poly([[26, 6], [31, 18], [30, 34], [33, 43], [26, 39], [19, 43], [22, 34], [21, 18]], 0x7ef0c0);
      roundRect(24.5, 0, 3, 16, 1.5, 0x14503c);
      roundRect(25.4, 2, 1.6, 13, 0.8, 0xd8fff0);
      poly([[26, 20], [30, 30], [26, 34], [22, 30]], 0xeafff6);
      outline(hull, 0xffffff, 1.2, 0.35);
      circle(26, 38, 2.4, 0xfff2b0, 0.9);
      poly([[20, 44], [23, 53], [26, 45]], 0x3fbf8f, 0.85);
      poly([[32, 44], [29, 53], [26, 45]], 0x3fbf8f, 0.85);
      emit('ship-lancer', 52, 56);
    }

    // 蜂群型「蜂」：双体舱 + 连接翼
    g.clear();
    {
      const left: Pt[] = [[14, 4], [22, 18], [22, 44], [14, 52], [6, 40], [6, 16]];
      const right: Pt[] = [[38, 4], [46, 16], [46, 40], [38, 52], [30, 44], [30, 18]];
      poly(left, 0x5a2a08);
      poly(right, 0x5a2a08);
      poly([[14, 8], [19, 20], [19, 42], [14, 47], [9, 38], [9, 18]], 0xffa45c);
      poly([[38, 8], [43, 18], [43, 38], [38, 47], [33, 42], [33, 20]], 0xffa45c);
      roundRect(22, 18, 8, 20, 3, 0x8a4a14);
      poly([[26, 8], [32, 20], [26, 26], [20, 20]], 0xffd9a8);
      outline(left, 0xffffff, 1, 0.3);
      outline(right, 0xffffff, 1, 0.3);
      circle(26, 36, 2.4, 0xfff2b0, 0.9);
      poly([[12, 46], [15, 54], [18, 46]], 0xd97a2e, 0.9);
      poly([[40, 46], [37, 54], [34, 46]], 0xd97a2e, 0.9);
      emit('ship-swarm', 52, 56);
    }

    // 迅击型「隼」：后掠翼
    g.clear();
    {
      const hull: Pt[] = [[26, 2], [32, 20], [44, 38], [30, 33], [26, 50], [22, 33], [8, 38], [20, 20]];
      poly(hull, 0x123a55);
      poly([[26, 6], [30, 22], [38, 34], [28, 30], [26, 44], [24, 30], [14, 34], [22, 22]], 0x8fd0ff);
      poly([[26, 12], [30, 26], [26, 29], [22, 26]], 0xe6f7ff);
      outline(hull, 0xffffff, 1, 0.3);
      circle(26, 36, 2.4, 0xfff2b0, 0.9);
      poly([[19, 42], [22, 53], [25, 45]], 0x4aa8d8, 0.85);
      poly([[33, 42], [30, 53], [27, 45]], 0x4aa8d8, 0.85);
      emit('ship-falcon', 52, 56);
    }

    // 狙击型「狙」：细机身 + 长炮管
    g.clear();
    {
      const hull: Pt[] = [[26, 2], [30, 14], [31, 40], [26, 52], [21, 40], [22, 14]];
      poly(hull, 0x1c2452);
      poly([[26, 6], [28.6, 16], [29.2, 39], [26, 47], [22.8, 39], [23.4, 16]], 0xb8c8ff);
      poly([[22, 22], [10, 38], [22, 33]], 0x6f82c9, 0.85);
      poly([[30, 22], [42, 38], [30, 33]], 0x6f82c9, 0.85);
      roundRect(25.2, 0, 1.8, 16, 0.9, 0xe8efff);
      circle(26, 20, 2.6, 0xffffff, 0.95);
      outline(hull, 0xffffff, 1, 0.3);
      poly([[24, 46], [26, 55], [28, 46]], 0x7f92d9, 0.9);
      emit('ship-sniper', 52, 56);
    }

    // 堡垒型「垣」：宽体 + 侧舱
    g.clear();
    {
      const hull: Pt[] = [[26, 10], [46, 18], [48, 38], [36, 52], [16, 52], [4, 38], [6, 18]];
      poly(hull, 0x4a3a14);
      poly([[26, 14], [42, 21], [43, 36], [33, 47], [19, 47], [9, 36], [10, 21]], 0xd8b26b);
      roundRect(19, 27, 14, 12, 3, 0x8a6f2e);
      poly([[26, 17], [32, 28], [26, 33], [20, 28]], 0xfff2c8);
      roundRect(2, 26, 8, 14, 3, 0xb08f3e);
      roundRect(42, 26, 8, 14, 3, 0xb08f3e);
      outline(hull, 0xffffff, 1.2, 0.28);
      circle(26, 42, 2.6, 0xfff2b0, 0.9);
      poly([[18, 47], [21, 55], [24, 47]], 0xc79c3a, 0.9);
      poly([[34, 47], [31, 55], [28, 47]], 0xc79c3a, 0.9);
      emit('ship-rampart', 52, 56);
    }

    // 散射型「扇」：宽幅蝠翼
    g.clear();
    {
      const hull: Pt[] = [[26, 6], [38, 18], [46, 44], [30, 38], [26, 48], [22, 38], [6, 44], [14, 18]];
      poly(hull, 0x4a1230);
      poly([[26, 10], [35, 21], [41, 40], [28, 35], [26, 43], [24, 35], [11, 40], [17, 21]], 0xff9ecb);
      poly([[26, 15], [32, 28], [26, 33], [20, 28]], 0xffe0f0);
      outline(hull, 0xffffff, 1, 0.3);
      circle(26, 36, 2.4, 0xfff2b0, 0.9);
      poly([[20, 42], [23, 53], [26, 45]], 0xd86aa0, 0.85);
      poly([[32, 42], [29, 53], [26, 45]], 0xd86aa0, 0.85);
      emit('ship-fan', 52, 56);
    }

    // 磁暴型「磁」：六边环
    g.clear();
    {
      const hull: Pt[] = [[26, 4], [44, 16], [44, 40], [26, 52], [8, 40], [8, 16]];
      poly(hull, 0x0e3f33);
      poly([[26, 9], [39, 18], [39, 38], [26, 47], [13, 38], [13, 18]], 0x7ee8c0);
      circle(26, 28, 8, 0x06251d, 0.95);
      poly([[26, 21], [32, 28], [26, 35], [20, 28]], 0xd8fff0);
      outline(hull, 0xffffff, 1.2, 0.3);
      circle(26, 44, 2.2, 0xfff2b0, 0.9);
      emit('ship-magnet', 52, 56);
    }

    // 脉冲型「脉」：三叉
    g.clear();
    {
      const hull: Pt[] = [[26, 2], [31, 16], [40, 24], [32, 28], [34, 50], [26, 42], [18, 50], [20, 28], [12, 24], [21, 16]];
      poly(hull, 0x2c1a4a);
      poly([[26, 6], [29.5, 18], [36, 25], [30, 28], [31, 44], [26, 38], [21, 44], [22, 28], [16, 25], [22.5, 18]], 0xc9a2ff);
      poly([[26, 12], [30, 26], [26, 30], [22, 26]], 0xf0e4ff);
      outline(hull, 0xffffff, 1, 0.28);
      circle(26, 34, 2.4, 0xfff2b0, 0.9);
      poly([[23, 44], [26, 54], [29, 44]], 0x9a72d8, 0.85);
      emit('ship-pulse', 52, 56);
    }

    // 突刺型「刺」：宽三角
    g.clear();
    {
      const hull: Pt[] = [[26, 4], [46, 42], [26, 34], [6, 42]];
      poly(hull, 0x4a2410);
      poly([[26, 9], [39, 38], [26, 31], [13, 38]], 0xffa06b);
      poly([[26, 14], [31, 34], [26, 30], [21, 34]], 0xffe0cc);
      outline(hull, 0xffffff, 1, 0.3);
      circle(26, 30, 2.4, 0xfff2b0, 0.9);
      poly([[18, 40], [21, 52], [24, 40]], 0xd97a3e, 0.9);
      poly([[34, 40], [31, 52], [28, 40]], 0xd97a3e, 0.9);
      emit('ship-sting', 52, 56);
    }

    // ---------------- 敌机：按机型给不同几何 ----------------
    for (const id of ENEMY_IDS) {
      const def = ENEMIES[id];
      const s = Math.max(def.size, 34);
      const c = def.color;
      const dark = Phaser.Display.Color.ValueToColor(c).darken(45).color;
      const light = Phaser.Display.Color.ValueToColor(c).lighten(35).color;
      g.clear();

      const k = s / 32;
      const P = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * k, y * k] as Pt);

      if (id === 'scout') {
        const hull = P([[16, 1], [30, 15], [16, 30], [2, 15]]);
        poly(hull, dark);
        poly(P([[16, 5], [26, 15], [16, 26], [6, 15]]), c);
        poly(P([[16, 9], [22, 15], [16, 21], [10, 15]]), light);
        circle(16 * k, 15 * k, 3.2 * k, 0x0b1020, 0.9);
        outline(hull, 0xffffff, 1, 0.25);
      } else if (id === 'interceptor') {
        const hull = P([[16, 30], [30, 3], [26, 16], [16, 11], [6, 16], [2, 3]]);
        poly(hull, dark);
        poly(P([[16, 26], [26, 6], [23, 15], [16, 12], [9, 15], [6, 6]]), c);
        poly(P([[16, 22], [21, 10], [16, 14], [11, 10]]), light);
        outline(hull, 0xffffff, 1, 0.28);
      } else if (id === 'ufo') {
        const hull = P([[16, 2], [29, 9], [29, 23], [16, 30], [3, 23], [3, 9]]);
        poly(hull, dark);
        poly(P([[16, 6], [25, 11], [25, 21], [16, 26], [7, 21], [7, 11]]), c);
        circle(16 * k, 16 * k, 7 * k, 0x0b1020, 0.85);
        circle(16 * k, 16 * k, 3.4 * k, light);
        circle(16 * k, 16 * k, 1.6 * k, 0xffffff, 0.9);
        circle(8 * k, 16 * k, 1.6 * k, light, 0.9);
        circle(24 * k, 16 * k, 1.6 * k, light, 0.9);
        outline(hull, 0xffffff, 1, 0.3);
      } else if (id === 'gunner') {
        const hull = P([[16, 2], [29, 8], [31, 20], [24, 28], [8, 28], [1, 20], [3, 8]]);
        poly(hull, dark);
        poly(P([[16, 5], [26, 10], [28, 19], [22, 25], [10, 25], [4, 19], [6, 10]]), c);
        roundRect(9 * k, 14 * k, 14 * k, 8 * k, 2 * k, 0x0b1020);
        circle(16 * k, 18 * k, 3 * k, light);
        roundRect(6 * k, 25 * k, 5 * k, 6 * k, 1.5 * k, dark);
        roundRect(21 * k, 25 * k, 5 * k, 6 * k, 1.5 * k, dark);
        outline(hull, 0xffffff, 1, 0.28);
      } else if (id === 'diver') {
        const hull = P([[16, 30], [30, 6], [22, 10], [16, 2], [10, 10], [2, 6]]);
        poly(hull, dark);
        poly(P([[16, 26], [25, 8], [20, 12], [16, 6], [12, 12], [7, 8]]), c);
        poly(P([[16, 22], [20, 10], [16, 14], [12, 10]]), light);
        outline(hull, 0xffffff, 1, 0.3);
      } else if (id === 'bomber') {
        const hull = P([[16, 2], [30, 10], [28, 26], [16, 30], [4, 26], [2, 10]]);
        poly(hull, dark);
        poly(P([[16, 6], [25, 12], [24, 24], [16, 27], [8, 24], [7, 12]]), c);
        roundRect(3 * k, 18 * k, 5 * k, 9 * k, 2 * k, dark);
        roundRect(24 * k, 18 * k, 5 * k, 9 * k, 2 * k, dark);
        circle(16 * k, 14 * k, 4 * k, light);
        circle(16 * k, 14 * k, 1.8 * k, 0x0b1020);
        outline(hull, 0xffffff, 1, 0.25);
      } else if (id === 'sniper') {
        const hull = P([[16, 1], [22, 12], [20, 28], [16, 31], [12, 28], [10, 12]]);
        poly(hull, dark);
        poly(P([[16, 5], [19, 13], [18, 27], [16, 29], [14, 27], [13, 13]]), c);
        poly(P([[11, 14], [4, 24], [13, 20]]), dark);
        poly(P([[21, 14], [28, 24], [19, 20]]), dark);
        circle(16 * k, 11 * k, 2.4 * k, light);
        circle(16 * k, 11 * k, 1 * k, 0xffffff);
        outline(hull, 0xffffff, 1, 0.24);
      } else if (id === 'weaver') {
        const hull = P([
          [16, 12],
          [27, 3],
          [30, 6],
          [21, 16],
          [30, 27],
          [27, 30],
          [16, 20],
          [5, 30],
          [2, 27],
          [11, 16],
          [2, 6],
          [5, 3],
        ]);
        poly(hull, dark);
        poly(
          P([
            [16, 14],
            [24, 7],
            [26, 8],
            [20, 16],
            [26, 24],
            [24, 25],
            [16, 18],
            [8, 25],
            [6, 24],
            [12, 16],
            [6, 8],
            [8, 7],
          ]),
          c,
          0.92,
        );
        circle(16 * k, 16 * k, 2.2 * k, light);
        outline(hull, 0xffffff, 1, 0.28);
      } else if (id === 'orbiter') {
        const hull = P([[16, 6], [26, 11], [26, 21], [16, 26], [6, 21], [6, 11]]);
        poly(hull, dark);
        poly(P([[16, 9], [23, 13], [23, 19], [16, 23], [9, 19], [9, 13]]), c);
        circle(8 * k, 16 * k, 3 * k, light);
        circle(24 * k, 16 * k, 3 * k, light);
        circle(16 * k, 16 * k, 2.6 * k, 0x0b1020);
        circle(16 * k, 16 * k, 1.2 * k, light);
        outline(hull, 0xffffff, 1, 0.26);
      } else if (id === 'darter') {
        const hull = P([[16, 1], [20, 16], [16, 31], [12, 16]]);
        poly(hull, dark);
        poly(P([[16, 5], [18, 16], [16, 27], [14, 16]]), c);
        poly(P([[13, 17], [4, 23], [12, 14]]), dark);
        poly(P([[19, 17], [28, 23], [20, 14]]), dark);
        circle(16 * k, 13 * k, 1.6 * k, light);
        outline(hull, 0xffffff, 1, 0.3);
      } else if (id === 'crusher') {
        const hull = P([[16, 3], [29, 8], [31, 20], [24, 30], [8, 30], [1, 20], [3, 8]]);
        poly(hull, dark);
        poly(P([[16, 7], [25, 11], [26, 19], [21, 26], [11, 26], [6, 19], [7, 11]]), c);
        roundRect(6 * k, 19 * k, 20 * k, 4 * k, 2 * k, 0x0b1020);
        poly(P([[9, 25], [16, 29], [23, 25], [16, 27]]), light);
        circle(16 * k, 14 * k, 3 * k, light);
        outline(hull, 0xffffff, 1, 0.26);
      } else if (id === 'mortar') {
        const hull = P([[16, 2], [27, 9], [27, 25], [16, 31], [5, 25], [5, 9]]);
        poly(hull, dark);
        poly(P([[16, 6], [22, 11], [22, 23], [16, 27], [10, 23], [10, 11]]), c);
        roundRect(12 * k, 1 * k, 8 * k, 13 * k, 3 * k, 0x0b1020);
        roundRect(14 * k, 3 * k, 4 * k, 9 * k, 2 * k, light);
        circle(16 * k, 22 * k, 2.6 * k, light);
        outline(hull, 0xffffff, 1, 0.26);
      } else if (id === 'shard') {
        const hull = P([[16, 2], [22, 16], [16, 30], [10, 16]]);
        poly(hull, dark);
        poly(P([[16, 6], [19, 16], [16, 26], [13, 16]]), c);
        circle(16 * k, 16 * k, 1.6 * k, light);
        outline(hull, 0xffffff, 1, 0.3);
      } else if (id === 'warden') {
        const hull = P([[16, 3], [27, 8], [29, 18], [23, 28], [9, 28], [3, 18], [5, 8]]);
        poly(hull, dark);
        poly(P([[16, 7], [23, 11], [24, 18], [20, 24], [12, 24], [8, 18], [9, 11]]), c);
        roundRect(1 * k, 14 * k, 6 * k, 10 * k, 2 * k, dark);
        roundRect(25 * k, 14 * k, 6 * k, 10 * k, 2 * k, dark);
        circle(16 * k, 15 * k, 3.4 * k, light);
        circle(16 * k, 15 * k, 1.4 * k, 0x0b1020);
        outline(hull, 0xffffff, 1, 0.26);
      } else if (id === 'hauler') {
        const hull = P([[6, 6], [26, 6], [30, 12], [30, 24], [26, 29], [6, 29], [2, 24], [2, 12]]);
        poly(hull, dark);
        poly(P([[7, 9], [25, 9], [27, 14], [27, 22], [24, 26], [8, 26], [5, 22], [5, 14]]), c);
        roundRect(8 * k, 12 * k, 7 * k, 8 * k, 1.5 * k, 0x0b1020);
        roundRect(18 * k, 12 * k, 7 * k, 8 * k, 1.5 * k, 0x0b1020);
        circle(16 * k, 23 * k, 2.4 * k, light);
        outline(hull, 0xffffff, 1, 0.26);
      } else {
        // 兜底：新增敌机但忘画贴图时，用一个通用箭头
        const hull = P([[16, 2], [30, 24], [16, 18], [2, 24]]);
        poly(hull, dark);
        poly(P([[16, 6], [25, 21], [16, 16], [7, 21]]), c);
        circle(16 * k, 14 * k, 2.2 * k, light);
        outline(hull, 0xffffff, 1, 0.25);
      }

      emit(`enemy-${id}`, s, s);
    }

    // ---------------- Boss：几何拼装 ----------------
    for (const id of BOSS_ORDER) {
      const boss = BOSSES[id];
      const w = boss.w;
      const h = boss.h;
      const c = boss.color;
      const dark = Phaser.Display.Color.ValueToColor(c).darken(50).color;
      const light = Phaser.Display.Color.ValueToColor(c).lighten(30).color;
      g.clear();

      const cut = Math.min(w, h) * 0.16;
      const hull: Pt[] = [
        [cut, 0],
        [w - cut, 0],
        [w, cut],
        [w, h - cut],
        [w - cut, h],
        [cut, h],
        [0, h - cut],
        [0, cut],
      ];
      poly(hull, dark);
      poly(
        [
          [cut * 1.4, cut * 0.5],
          [w - cut * 1.4, cut * 0.5],
          [w - cut * 0.5, h * 0.28],
          [w - cut * 0.5, h * 0.72],
          [w - cut * 1.4, h - cut * 0.5],
          [cut * 1.4, h - cut * 0.5],
          [cut * 0.5, h * 0.72],
          [cut * 0.5, h * 0.28],
        ],
        c,
      );

      if (id === 'fortress') {
        roundRect(w * 0.28, h * 0.2, w * 0.44, h * 0.6, 10, 0x0b1020);
        circle(w / 2, h / 2, h * 0.2, light);
        circle(w / 2, h / 2, h * 0.09, 0xffffff, 0.9);
        for (const fx of [0.16, 0.84]) {
          circle(w * fx, h * 0.5, h * 0.16, dark);
          circle(w * fx, h * 0.5, h * 0.1, light);
          roundRect(w * fx - 5, h * 0.62, 10, h * 0.3, 3, dark);
        }
      } else if (id === 'cruiser') {
        poly(
          [
            [w * 0.12, h * 0.3],
            [w * 0.5, 0],
            [w * 0.88, h * 0.3],
            [w * 0.88, h * 0.72],
            [w * 0.5, h],
            [w * 0.12, h * 0.72],
          ],
          light,
          0.35,
        );
        roundRect(w * 0.3, h * 0.24, w * 0.4, h * 0.52, 12, 0x0b1020);
        circle(w * 0.5, h * 0.42, h * 0.12, light);
        roundRect(w * 0.46, h * 0.55, w * 0.08, h * 0.36, 4, light);
        for (const fx of [0.2, 0.8]) {
          poly(
            [
              [w * fx, h * 0.18],
              [w * fx + (fx < 0.5 ? -w * 0.12 : w * 0.12), h * 0.46],
              [w * fx, h * 0.66],
            ],
            dark,
            0.9,
          );
        }
      } else if (id === 'hive') {
        const cx = w / 2;
        const cy = h / 2;
        // 六个对称尖刺：底边两点先在角度空间里取，再映射到椭圆半径上。
        // 尖端半径要小于绿色内盘的边缘（椭圆各方向半径不同），否则顶部/底部的尖峰会落到深色机身上而同色消失。
        const spikeOuter = 0.41;
        const spikeInner = 0.34;
        const spikeHalfAngle = 0.22;
        const at = (angle: number, radius: number): Pt => [
          cx + Math.cos(angle) * w * radius,
          cy + Math.sin(angle) * h * radius,
        ];
        for (let i = 0; i < 6; i += 1) {
          const a = (Math.PI / 3) * i + Math.PI / 6;
          poly([at(a, spikeOuter), at(a + spikeHalfAngle, spikeInner), at(a - spikeHalfAngle, spikeInner)], dark, 0.85);
        }
        circle(cx, cy, h * 0.34, 0x0b1020);
        circle(cx, cy, h * 0.24, c);
        circle(cx, cy, h * 0.13, light);
        circle(cx, cy, h * 0.06, 0xffffff, 0.95);
      } else if (id === 'bastion') {
        const cx = w / 2;
        const cy = h / 2;
        const d = Math.min(w, h) * 0.46;
        const diamond: Pt[] = [
          [cx, cy - d],
          [cx + d, cy],
          [cx, cy + d],
          [cx - d, cy],
        ];
        poly(diamond, 0x0b1020, 0.92);
        poly(
          [
            [cx, cy - d * 0.78],
            [cx + d * 0.78, cy],
            [cx, cy + d * 0.78],
            [cx - d * 0.78, cy],
          ],
          c,
        );
        poly(
          [
            [cx, cy - d * 0.46],
            [cx + d * 0.3, cy],
            [cx, cy + d * 0.46],
            [cx - d * 0.3, cy],
          ],
          light,
        );
        for (const [dx, dy] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ] as [number, number][]) {
          const px = cx + dx * d * 0.72;
          const py = cy + dy * d * 0.72;
          circle(px, py, h * 0.1, 0x0b1020);
          circle(px, py, h * 0.055, light);
        }
        circle(cx, cy, h * 0.13, 0x0b1020);
        circle(cx, cy, h * 0.06, 0xffffff, 0.92);
        outline(diamond, 0xffffff, 1.5, 0.3);
      } else if (id === 'scythe') {
        const cx = w / 2;
        const cy = h / 2;
        for (const dir of [-1, 1]) {
          const wing: Pt[] = [
            [cx + dir * w * 0.1, cy - h * 0.26],
            [cx + dir * w * 0.3, cy - h * 0.42],
            [cx + dir * w * 0.46, cy - h * 0.2],
            [cx + dir * w * 0.4, cy + h * 0.1],
            [cx + dir * w * 0.26, cy + h * 0.36],
            [cx + dir * w * 0.13, cy + h * 0.1],
          ];
          poly(wing, 0x0b1020, 0.9);
          poly(
            [
              [cx + dir * w * 0.14, cy - h * 0.18],
              [cx + dir * w * 0.3, cy - h * 0.26],
              [cx + dir * w * 0.37, cy + h * 0.02],
              [cx + dir * w * 0.26, cy + h * 0.2],
              [cx + dir * w * 0.18, cy + h * 0.04],
            ],
            c,
            0.95,
          );
          outline(wing, 0xffffff, 1.2, 0.28);
        }
        poly(
          [
            [cx, cy - h * 0.32],
            [cx + w * 0.1, cy],
            [cx, cy + h * 0.32],
            [cx - w * 0.1, cy],
          ],
          0x0b1020,
        );
        circle(cx, cy, h * 0.1, light);
        circle(cx, cy, h * 0.045, 0xffffff, 0.92);
      } else if (id === 'monolith') {
        const cx = w / 2;
        roundRect(cx - w * 0.27, h * 0.07, w * 0.54, h * 0.86, 12, 0x0b1020);
        roundRect(cx - w * 0.18, h * 0.13, w * 0.36, h * 0.74, 9, c);
        for (let i = 0; i < 3; i += 1) {
          roundRect(cx - w * 0.06, h * 0.26 + i * h * 0.18, w * 0.12, h * 0.025, 3, light);
        }
        poly(
          [
            [cx - w * 0.27, h * 0.2],
            [cx - w * 0.47, h * 0.35],
            [cx - w * 0.27, h * 0.44],
          ],
          dark,
        );
        poly(
          [
            [cx + w * 0.27, h * 0.2],
            [cx + w * 0.47, h * 0.35],
            [cx + w * 0.27, h * 0.44],
          ],
          dark,
        );
        circle(cx, h * 0.5, h * 0.075, 0x0b1020);
        circle(cx, h * 0.5, h * 0.035, 0xffffff, 0.92);
      } else if (id === 'reactor') {
        const cx = w / 2;
        const cy = h / 2;
        for (let i = 0; i < 6; i += 1) {
          const a0 = (Math.PI / 3) * i - 0.3;
          const seg: Pt[] = [];
          for (let k = 0; k <= 5; k += 1) {
            const a = a0 + (0.6 * k) / 5;
            seg.push([cx + Math.cos(a) * w * 0.44, cy + Math.sin(a) * h * 0.44]);
          }
          for (let k = 5; k >= 0; k -= 1) {
            const a = a0 + (0.6 * k) / 5;
            seg.push([cx + Math.cos(a) * w * 0.31, cy + Math.sin(a) * h * 0.31]);
          }
          poly(seg, 0x0b1020, 0.88);
          outline(seg, 0xffffff, 1, 0.16);
        }
        for (let i = 0; i < 6; i += 1) {
          const a = (Math.PI / 3) * i;
          const hw = 0.035;
          poly(
            [
              [cx + Math.cos(a - hw) * w * 0.3, cy + Math.sin(a - hw) * h * 0.3],
              [cx + Math.cos(a + hw) * w * 0.3, cy + Math.sin(a + hw) * h * 0.3],
              [cx + Math.cos(a + hw) * w * 0.16, cy + Math.sin(a + hw) * h * 0.16],
              [cx + Math.cos(a - hw) * w * 0.16, cy + Math.sin(a - hw) * h * 0.16],
            ],
            light,
            0.9,
          );
        }
        circle(cx, cy, h * 0.24, 0x0b1020);
        circle(cx, cy, h * 0.16, c);
        circle(cx, cy, h * 0.075, light);
        circle(cx, cy, h * 0.03, 0xffffff, 0.95);
      } else {
        // 兜底：数据里新增了 Boss 但忘了画贴图时，沿用蜂巢的圆形轮廓
        circle(w / 2, h / 2, Math.min(w, h) * 0.4, 0x0b1020);
        circle(w / 2, h / 2, Math.min(w, h) * 0.24, c);
        circle(w / 2, h / 2, Math.min(w, h) * 0.08, 0xffffff, 0.9);
      }

      outline(hull, 0xffffff, 2, 0.28);
      emit(`boss-${id}`, w, h);
    }

    // ---------------- 子弹 ----------------
    g.clear();
    {
      roundRect(1, 0, 8, 18, 4, 0x2b8fd6);
      roundRect(3, 2, 4, 14, 2, 0xd9f6ff);
      circle(5, 3, 2, 0xffffff, 0.95);
      g.generateTexture('bullet-player', 10, 18);
    }

    g.clear();
    {
      poly([[7, 0], [14, 7], [7, 14], [0, 7]], 0x8a1b1b);
      poly([[7, 2.5], [11.5, 7], [7, 11.5], [2.5, 7]], 0xff8f8f);
      circle(7, 7, 2, 0xffe0e0, 0.95);
      g.generateTexture('bullet-enemy', 14, 14);
    }

    // ---------------- 各武器子弹 + 机载模块（白色，由代码染色；UI 图标也用这套贴图） ----------------
    // 每个阶级单独出图：越大越亮、带光晕与侧翼，用“本身更威猛”表达段位。
    const drawBulletShape = (id: string): void => {
      switch (id) {
        case 'vulcan':
          poly([[10, 1], [14, 7], [12, 19], [8, 19], [6, 7]], 0xffffff);
          poly([[10, 4], [12, 9], [10, 16], [8, 9]], 0xcfefff);
          break;
        case 'spread':
          circle(10, 10, 6, 0xffffff);
          circle(10, 8, 2.4, 0xbfe8ff);
          break;
        case 'laser':
          roundRect(8, 0, 4, 20, 2, 0xffffff);
          roundRect(9, 3, 2, 14, 1, 0xbfe8ff);
          break;
        case 'homing':
          poly([[10, 1], [14, 8], [13, 17], [7, 17], [6, 8]], 0xffffff);
          poly([[6, 13], [2, 19], [6, 18]], 0xd8e8ff);
          poly([[14, 13], [18, 19], [14, 18]], 0xd8e8ff);
          circle(10, 8, 2, 0x9fe8ff);
          break;
        case 'orbit':
          circle(10, 10, 7, 0xffffff, 0.35);
          circle(10, 10, 5.6, 0xffffff);
          circle(10, 10, 2.6, 0xbfe8ff);
          break;
        case 'gatling':
          poly([[10, 3], [12.4, 10], [11, 18], [9, 18], [7.6, 10]], 0xffffff);
          poly([[10, 6], [11, 11], [10, 15], [9, 11]], 0xcfefff);
          break;
        case 'rail':
          roundRect(9, 0, 2.4, 20, 1.2, 0xffffff);
          roundRect(5.6, 4, 2, 13, 1, 0xd8e8ff);
          roundRect(12.4, 4, 2, 13, 1, 0xd8e8ff);
          break;
        case 'missile':
          poly([[10, 1], [13.4, 6], [13, 17], [7, 17], [6.6, 6]], 0xffffff);
          poly([[6.6, 12], [3, 17], [6.4, 16]], 0xd8e8ff);
          poly([[13.4, 12], [17, 17], [13.6, 16]], 0xd8e8ff);
          circle(10, 7, 1.8, 0x9fe8ff);
          break;
        case 'nova':
          poly([[10, 0], [16, 10], [10, 20], [4, 10]], 0xffffff);
          poly([[10, 4], [13.4, 10], [10, 16], [6.6, 10]], 0xbfe8ff);
          break;
        case 'helix':
          poly([[10, 1], [14.4, 6], [10, 11], [5.6, 6]], 0xffffff);
          poly([[10, 9], [14.4, 14], [10, 19], [5.6, 14]], 0xffffff);
          poly([[10, 4], [12.2, 6], [10, 8.4], [7.8, 6]], 0xd8e8ff);
          poly([[10, 12], [12.2, 14], [10, 16.4], [7.8, 14]], 0xd8e8ff);
          circle(10, 10, 1.6, 0x9fe8ff);
          break;
        case 'sentinel':
          circle(10, 10, 5.4, 0xffffff);
          roundRect(9, 2, 2, 16, 1, 0xd8e8ff);
          roundRect(2, 9, 16, 2, 1, 0xd8e8ff);
          circle(10, 10, 1.8, 0x9fe8ff);
          break;
        case 'aegis':
          circle(10, 10, 8.4, 0xffffff, 0.28);
          poly([[10, 3], [16, 7], [16, 13], [10, 17], [4, 13], [4, 7]], 0xffffff, 0.9);
          poly([[10, 6], [13, 8.5], [13, 11.5], [10, 14], [7, 11.5], [7, 8.5]], 0xd8f0ff);
          circle(10, 10, 2.2, 0xffffff);
          break;
        default:
          circle(10, 10, 5, 0xffffff);
          break;
      }
    };

    // 机载模块：非环绕武器会挂在机体周围
    const drawMountShape = (id: string): void => {
      const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [24 - x, y]);
      const wings = (l: Pt[]): void => {
        poly(l, 0xd8e8ff, 0.95);
        outline(l, 0x8fa8c8, 0.45, 0.6);
        poly(mirror(l), 0xd8e8ff, 0.95);
        outline(mirror(l), 0x8fa8c8, 0.45, 0.6);
      };
      const flame = (): void => poly([[10.5, 19], [12, 23.6], [13.5, 19]], 0xcfefff, 0.85);
      const fuselage = (): void => {
        const body: Pt[] = [[12, 1], [14.5, 7], [13.8, 13], [14.2, 18], [12, 21], [9.8, 18], [10.2, 13], [9.5, 7]];
        poly(body, 0xffffff);
        outline(body, 0x8fa8c8, 0.5, 0.75);
        poly([[9.5, 8], [6.6, 6], [9.2, 11]], 0xd8e8ff, 0.95);
        poly([[14.5, 8], [17.4, 6], [14.8, 11]], 0xd8e8ff, 0.95);
        poly([[10, 18], [6.2, 22], [9.4, 20]], 0xd8e8ff, 0.95);
        poly([[14, 18], [17.8, 22], [14.6, 20]], 0xd8e8ff, 0.95);
        roundRect(10.9, 11, 0.7, 5.5, 0.35, 0x8fa8c8);
        roundRect(12.4, 11, 0.7, 5.5, 0.35, 0x8fa8c8);
        poly([[12, 5], [13.6, 9], [12, 11], [10.4, 9]], 0xd8f0ff, 0.95);
        circle(12, 8, 1.2, 0xffffff);
      };
      switch (id) {
        case 'vulcan':
          flame();
          wings([[9, 10], [2.5, 16], [4.5, 18], [9, 15]]);
          fuselage();
          roundRect(9.4, 3, 1.4, 9, 0.7, 0xffffff);
          roundRect(13.2, 3, 1.4, 9, 0.7, 0xffffff);
          break;
        case 'spread':
          flame();
          wings([[9, 9.5], [1.5, 14], [3, 17], [9, 14]]);
          fuselage();
          roundRect(2.6, 14.5, 1.6, 5, 0.8, 0xffffff);
          roundRect(19.8, 14.5, 1.6, 5, 0.8, 0xffffff);
          roundRect(5.4, 16, 1.6, 4, 0.8, 0xffffff);
          roundRect(17, 16, 1.6, 4, 0.8, 0xffffff);
          break;
        case 'laser':
          flame();
          wings([[9, 9], [2.5, 4], [4, 7.5], [9, 12]]);
          fuselage();
          roundRect(11.4, 0, 1.2, 10, 0.6, 0xffffff);
          break;
        case 'homing':
          flame();
          wings([[9, 9.5], [2, 13], [3.5, 16], [9, 14]]);
          fuselage();
          roundRect(2.4, 14, 2, 6, 1, 0xffffff);
          roundRect(19.6, 14, 2, 6, 1, 0xffffff);
          break;
        case 'gatling':
          flame();
          wings([[9, 9.5], [2.5, 15], [4, 17.5], [9, 14]]);
          fuselage();
          for (const x of [10.1, 11.3, 12.5]) roundRect(x, 3, 1, 9, 0.5, 0xffffff);
          break;
        case 'rail':
          flame();
          wings([[9, 10], [3, 15], [4.5, 17], [9, 14]]);
          fuselage();
          roundRect(11.1, 0, 1.8, 11, 0.9, 0xffffff);
          break;
        case 'missile':
          flame();
          wings([[9, 9.5], [1.5, 13], [2.5, 16.5], [9, 14]]);
          fuselage();
          for (const x of [2.4, 4.8, 17.4, 19.8]) roundRect(x, 14, 1.8, 5.6, 0.9, 0xffffff);
          break;
        case 'nova':
          flame();
          circle(12, 12, 7.2, 0xffffff, 0.18);
          wings([[9, 9], [2.5, 3], [4, 6.5], [9, 12]]);
          fuselage();
          break;
        case 'helix':
          flame();
          wings([[9, 10], [2, 5], [3.5, 8], [9, 13]]);
          fuselage();
          roundRect(3, 13, 1.4, 4, 0.7, 0xffffff);
          roundRect(19.6, 13, 1.4, 4, 0.7, 0xffffff);
          break;
        case 'orbit':
          flame();
          circle(12, 12, 7, 0xffffff, 0.28);
          wings([[8, 12], [2, 14], [3, 16.5], [8, 14.5]]);
          circle(12, 12, 4.6, 0xffffff);
          poly([[12, 5], [13.4, 9], [12, 11], [10.6, 9]], 0xd8f0ff, 0.9);
          circle(12, 8, 1.1, 0xffffff);
          break;
        case 'sentinel':
          poly([[12, 4], [14.5, 11], [12, 18], [9.5, 11]], 0xffffff);
          roundRect(11.4, 8, 1.2, 8, 0.6, 0xffffff);
          circle(12, 3.2, 2.6, 0xffffff);
          circle(4.4, 17, 2.6, 0xffffff);
          circle(19.6, 17, 2.6, 0xffffff);
          circle(12, 9, 2.2, 0xd8f0ff);
          poly([[12, 16], [12.8, 19.5], [11.2, 19.5]], 0xcfefff, 0.85);
          break;
        case 'aegis':
          flame();
          wings([[9, 10], [2.5, 16], [4.5, 18], [9, 15]]);
          fuselage();
          poly([[12, 1], [16, 4.5], [16, 10], [12, 13], [8, 10], [8, 4.5]], 0xffffff, 0.4);
          break;
        default:
          fuselage();
          break;
      }
    };

    for (const id of WEAPON_IDS) {
      for (let tier = 1; tier <= 4; tier += 1) {
        g.clear();
        const grow = 1 + 0.12 * (tier - 1);
        if (tier >= 2) {
          poly([[6, 14], [2, 20], [7, 18]], 0xffffff, 0.35);
          poly([[14, 14], [18, 20], [13, 18]], 0xffffff, 0.35);
        }
        if (tier >= 3) circle(10, 10, 9.6, 0xffffff, 0.1 + 0.04 * tier);
        drawBulletShape(id);
        g.setScale(grow);
        g.generateTexture(`bullet-${id}-${tier}`, Math.round(20 * grow), Math.round(20 * grow));
        g.setScale(1);
      }

      for (let tier = 1; tier <= 4; tier += 1) {
        g.clear();
        const grow = 1 + 0.09 * (tier - 1);
        if (tier >= 3) circle(12, 12, 11.2, 0xffffff, 0.16);
        if (tier >= 4) circle(12, 12, 11.9, 0xffffff, 0.08);
        drawMountShape(id);
        g.setScale(grow);
        g.generateTexture(`mount-${id}-${tier}`, Math.round(24 * grow), Math.round(24 * grow));
        g.setScale(1);
      }
    }

    // ---------------- 掉落与箱子 ----------------
    g.clear();
    {
      poly([[7, 0], [14, 4], [14, 10], [7, 14], [0, 10], [0, 4]], 0x8a5a12);
      poly([[7, 2], [11.6, 4.9], [11.6, 9.1], [7, 12], [2.4, 9.1], [2.4, 4.9]], 0xffc46b);
      circle(7, 7, 2.4, 0xfff3cf);
      g.generateTexture('pickup-coin', 14, 14);
    }

    g.clear();
    {
      roundRect(5, 0, 4, 14, 2, 0x2f7a3f);
      roundRect(0, 5, 14, 4, 2, 0x2f7a3f);
      roundRect(5.7, 1.4, 2.6, 11.2, 1.3, 0x8ef0a6);
      roundRect(1.4, 5.7, 11.2, 2.6, 1.3, 0x8ef0a6);
      g.generateTexture('pickup-heal', 14, 14);
    }

    const crateColors = [0x6fb7ff, 0x9effa6, 0xffd166, 0xff7a7a];
    ['supply', 'upgrade', 'weapon', 'cursed'].forEach((kind, i) => {
      const c = crateColors[i];
      const dark = Phaser.Display.Color.ValueToColor(c).darken(45).color;
      g.clear();
      roundRect(0, 0, 28, 28, 7, dark);
      roundRect(2, 2, 24, 24, 6, c);
      poly([[14, 4], [24, 14], [14, 24], [4, 14]], 0x0b1020, 0.92);
      poly([[14, 8], [20, 14], [14, 20], [8, 14]], c);
      circle(14, 14, 2.5, dark);
      g.generateTexture(`crate-${kind}`, 28, 28);
    });

    // ---------------- 僚机 ----------------
    g.clear();
    {
      poly([[10, 0], [19, 18], [10, 14], [1, 18]], 0x5b3d8f);
      poly([[10, 3], [16, 15], [10, 12], [4, 15]], 0xc9a2ff);
      circle(10, 12, 2, 0xffffff, 0.9);
      g.generateTexture('drone', 20, 20);
    }

    // ---------------- 边界与入场特效 ----------------
    g.clear();
    poly([[15, 1], [28, 8.5], [28, 25.5], [15, 33], [2, 25.5], [2, 8.5]], 0x6fe3ff, 0.14);
    g.lineStyle(2, 0x9fe8ff, 0.95);
    g.strokePoints(V([[15, 1], [28, 8.5], [28, 25.5], [15, 33], [2, 25.5], [2, 8.5]]), true, true);
    g.generateTexture('hex-wall', 30, 34);

    g.clear();
    circle(32, 32, 30, 0x0a0714, 0.55);
    g.lineStyle(2, 0xb28cff, 0.9);
    g.strokeCircle(32, 32, 26);
    g.lineStyle(2, 0x6fe3ff, 0.7);
    g.strokeCircle(32, 32, 16);
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i;
      g.lineStyle(2, 0xb28cff, 0.9);
      g.lineBetween(32 + Math.cos(a) * 18, 32 + Math.sin(a) * 18, 32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26);
    }
    g.generateTexture('portal', 64, 64);

    // ---------------- 机体挂件 ----------------
    g.clear();
    poly([[7, 1], [13, 12], [1, 12]], 0xffffff);
    g.generateTexture('attach-pod', 14, 14);

    g.clear();
    circle(6, 6, 5, 0xffffff);
    circle(6, 6, 2.2, 0x0b1020);
    g.generateTexture('attach-orb', 12, 12);

    g.clear();
    poly([[4, 0], [8, 4], [4, 8], [0, 4]], 0xffffff);
    g.generateTexture('attach-mote', 8, 8);

    g.clear();
    g.lineStyle(2, 0xffffff, 0.9);
    g.strokeCircle(60, 60, 52);
    g.generateTexture('attach-shield', 120, 120);

    // ---------------- 星空背景 ----------------
    g.clear();
    g.fillStyle(0x05070e, 1);
    g.fillRect(0, 0, 256, 256);
    const stars: [number, number, number, number][] = [
      [18, 24, 1.4, 0.9],
      [70, 12, 1, 0.5],
      [120, 60, 1.8, 0.8],
      [200, 30, 1, 0.45],
      [40, 110, 1.2, 0.6],
      [160, 130, 1.6, 0.85],
      [240, 100, 1, 0.4],
      [90, 180, 1.3, 0.7],
      [210, 200, 1.1, 0.5],
      [30, 220, 1.7, 0.75],
      [140, 240, 1, 0.4],
      [250, 245, 1.4, 0.6],
    ];
    for (const [x, y, r, a] of stars) {
      circle(x, y, r, 0xbfe0ff, a);
    }
    g.generateTexture('bg-stars', 256, 256);

    g.destroy();
  }

  private showError(message: string): void {
    const div = document.createElement('div');
    div.style.cssText =
      'position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:#0a0e18;color:#ffb3b3;padding:24px;font:13px/1.6 monospace;white-space:pre-wrap;';
    div.textContent = message;
    document.body.appendChild(div);
  }
}
