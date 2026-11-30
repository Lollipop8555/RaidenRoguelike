import Phaser from 'phaser';
import { ART_SCALE, GAME_H, GAME_W, MARGIN } from '../config/gameConfig';

export class Player extends Phaser.Physics.Arcade.Image {
  invulnMs = 0;
  flashMs = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, GAME_W / 2, GAME_H - 180, 'ship-dart');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(20);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(false);
  }

  configure(texture: string, hitbox: number): void {
    this.setTexture(texture);
    this.setScale(1 / ART_SCALE);
    this.setRotation(0);
    this.setActive(true).setVisible(true);
    this.setPosition(GAME_W / 2, GAME_H - 180);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(GAME_W / 2, GAME_H - 180);
    const w = this.width;
    const h = this.height;
    const r = hitbox * ART_SCALE;
    body.setCircle(r, w / 2 - r, h / 2 - r);
  }

  clampPosition(): void {
    const half = 14;
    this.x = Phaser.Math.Clamp(this.x, MARGIN + half, GAME_W - MARGIN - half);
    this.y = Phaser.Math.Clamp(this.y, MARGIN + half, GAME_H - MARGIN - half);
  }

  setInvulnerable(ms: number): void {
    this.invulnMs = Math.max(this.invulnMs, ms);
  }

  tickTimers(dtMs: number): void {
    this.invulnMs = Math.max(0, this.invulnMs - dtMs);
    this.flashMs = Math.max(0, this.flashMs - dtMs);
    if (this.invulnMs > 0) {
      this.setAlpha(Math.floor(this.invulnMs / 80) % 2 === 0 ? 0.35 : 1);
    } else {
      this.setAlpha(1);
    }
  }

  hitFlash(): void {
    this.flashMs = 120;
    this.setTint(0xff5555);
    this.scene.time.delayedCall(120, () => {
      if (this.active) this.clearTint();
    });
  }
}
