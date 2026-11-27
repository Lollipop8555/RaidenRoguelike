import Phaser from 'phaser';
import type { EnemyDef, PathParams } from '../types/game';
import { motionOf } from '../systems/PathSystem';
import { ART_SCALE } from '../config/gameConfig';

let nextId = 1;

export class Enemy extends Phaser.Physics.Arcade.Image {
  uid = 0;
  def!: EnemyDef;
  hp = 1;
  maxHp = 1;
  rewardMul = 1;
  elapsed = 0;
  lifeMs = 6000;
  spawnX = 0;
  spawnY = 0;
  pathId = 'straight';
  pathParams: PathParams = {};
  attackCd = 0;
  rot = 0;
  leaving = false;

  constructor(scene: Phaser.Scene, x = 0, y = 0) {
    super(scene, x, y, 'enemy-scout');
  }

  spawn(def: EnemyDef, hpMul: number, rewardMul: number, x: number, y: number): void {
    this.uid = nextId;
    nextId += 1;
    this.def = def;
    this.hp = def.hp * hpMul;
    this.maxHp = this.hp;
    this.rewardMul = rewardMul;
    this.pathId = def.pathId;
    this.pathParams = { ...def.pathParams };
    this.lifeMs = def.pathParams.durationMs ?? 6000;
    this.elapsed = 0;
    this.spawnX = x;
    this.spawnY = y;
    this.attackCd = 600 + Math.floor(Math.random() * 400);
    this.leaving = false;

    this.setTexture(`enemy-${def.id}`);
    this.setActive(true).setVisible(true);
    this.setAlpha(1);
    this.clearTint();
    this.setScale(1 / ART_SCALE);
    this.setDepth(10);
    this.setPosition(x, y);

    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = true;
      body.reset(x, y);
      const r = (def.size / 2) * ART_SCALE;
      body.setCircle(r, this.width / 2 - r, this.height / 2 - r);
    }
  }

  applyMotion(rot: number): void {
    const t = Math.min(1, this.elapsed / this.lifeMs);
    const m = motionOf(this.pathId, this.pathParams, t);
    const x = this.spawnX + m.x;
    const y = this.spawnY + m.y;
    this.setPosition(x, y);
    this.setRotation(rot);
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    body?.reset(x, y);
  }

  advance(dtMs: number): void {
    this.elapsed += dtMs;
  }

  get expired(): boolean {
    return this.elapsed >= this.lifeMs;
  }

  hurt(amount: number): boolean {
    this.hp -= amount;
    this.setTint(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (this.active) this.clearTint();
    });
    if (this.hp <= 0) {
      this.despawn();
      return true;
    }
    return false;
  }

  despawn(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = false;
      body.stop();
    }
    this.setActive(false).setVisible(false);
    this.setAlpha(1);
    this.clearTint();
  }
}
