import Phaser from 'phaser';

export type PickupKind = 'coin' | 'heal';

export class Pickup extends Phaser.Physics.Arcade.Image {
  kind: PickupKind = 'coin';
  value = 1;
  lifeMs = 6000;
  magnetized = false;

  constructor(scene: Phaser.Scene, x = 0, y = 0) {
    super(scene, x, y, 'pickup-coin');
  }

  spawn(kind: PickupKind, value: number, x: number, y: number): void {
    this.kind = kind;
    this.value = value;
    this.lifeMs = kind === 'coin' ? 30000 : 10000;
    this.magnetized = false;
    this.setTexture(kind === 'coin' ? 'pickup-coin' : 'pickup-heal');
    this.setActive(true).setVisible(true);
    this.setAlpha(1);
    this.setScale(1);
    this.setDepth(8);

    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = true;
      body.reset(x, y);
    } else {
      this.setPosition(x, y);
    }
  }

  despawn(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = false;
      body.stop();
    }
    this.setActive(false).setVisible(false);
  }
}
