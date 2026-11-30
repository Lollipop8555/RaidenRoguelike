import Phaser from 'phaser';
import { CRATE, GAME_H, GAME_W, MARGIN } from '../config/gameConfig';
import { crateMagnetStep } from '../systems/CrateSystem';
import type { CrateKind } from '../types/game';

export interface CrateMagnetTarget {
  x: number;
  y: number;
  range: number;
}

export class Crate extends Phaser.Physics.Arcade.Image {
  kind: CrateKind = 'supply';
  vx = 0;
  vy = 0;
  lifeMs = CRATE.lifeMs;

  constructor(scene: Phaser.Scene, x = 0, y = 0) {
    super(scene, x, y, 'crate-supply');
  }

  spawn(kind: CrateKind, x: number, angle: number, speed: number): void {
    this.kind = kind;
    this.lifeMs = CRATE.lifeMs;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    this.setTexture(`crate-${kind}`);
    this.setActive(true).setVisible(true);
    this.setAlpha(1);
    this.setDepth(9);

    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = true;
      body.reset(x, CRATE.minDropY);
    } else {
      this.setPosition(x, CRATE.minDropY);
    }
  }

  /** 速度 + 四边反弹；进入拾取范围后改为向玩家靠拢。永不离开竞技场。 */
  physicsStep(dtMs: number, target?: CrateMagnetTarget): void {
    const dt = dtMs / 1000;
    this.lifeMs -= dtMs;
    let x = this.x;
    let y = this.y;
    const magnet = target ? crateMagnetStep(x, y, target.x, target.y, target.range, dtMs) : null;

    if (magnet?.pulled) {
      x = magnet.x;
      y = magnet.y;
    } else {
      x += this.vx * dt;
      y += this.vy * dt;
    }

    const half = this.width / 2;
    const left = MARGIN + half;
    const right = GAME_W - MARGIN - half;
    const top = MARGIN + half;
    const bottom = GAME_H - MARGIN - half;

    if (x < left) {
      x = left;
      this.vx = Math.abs(this.vx);
    } else if (x > right) {
      x = right;
      this.vx = -Math.abs(this.vx);
    }
    if (y < top) {
      y = top;
      this.vy = Math.abs(this.vy);
    } else if (y > bottom) {
      y = bottom;
      this.vy = -Math.abs(this.vy);
    }

    this.setPosition(x, y);
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    body?.reset(x, y);

    if (this.lifeMs < 2000) {
      this.setAlpha(0.35 + 0.65 * (Math.floor(this.lifeMs / 120) % 2));
    }
  }

  despawn(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = false;
      body.stop();
    }
    this.setActive(false).setVisible(false);
    this.setAlpha(1);
  }
}
