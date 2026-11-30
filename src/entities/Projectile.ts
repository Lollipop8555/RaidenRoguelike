import Phaser from 'phaser';

export interface ProjectileSpawn {
  x: number;
  y: number;
  angle: number;
  speed: number;
  damage: number;
  pierce: number;
  homing: boolean;
  color: number;
  radius: number;
  isEnemy: boolean;
  lifeMs?: number;
  /** 子弹贴图（不同武器不同外观），缺省按敌我使用通用贴图 */
  texture?: string;
  tier?: number;
}

export class Projectile extends Phaser.Physics.Arcade.Image {
  damage = 0;
  pierceLeft = 0;
  homing = false;
  isEnemy = false;
  lifeMs = 2000;
  turnRate = 4.2;

  constructor(scene: Phaser.Scene, x = 0, y = 0) {
    super(scene, x, y, 'bullet-player');
  }

  spawn(cfg: ProjectileSpawn): void {
    this.setTexture(cfg.texture ?? (cfg.isEnemy ? 'bullet-enemy' : 'bullet-player'));
    this.damage = cfg.damage;
    this.pierceLeft = cfg.pierce;
    this.homing = cfg.homing;
    this.isEnemy = cfg.isEnemy;
    this.lifeMs = cfg.lifeMs ?? 2600;
    this.setActive(true).setVisible(true);
    this.setTint(cfg.color);
    // 玩家子弹统一用小号弹体（武器差异交给僚机外观），敌弹保持原尺寸
    const baseScale = cfg.isEnemy ? Math.max(0.6, cfg.radius / 8) : Math.max(0.4, cfg.radius / 12);
    this.setScale(baseScale);
    this.setDepth(cfg.isEnemy ? 12 : 14);

    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = true;
      body.reset(cfg.x, cfg.y);
    } else {
      this.setPosition(cfg.x, cfg.y);
    }
    this.setRotation(cfg.angle + Math.PI / 2);
    this.setVelocity(Math.cos(cfg.angle) * cfg.speed, Math.sin(cfg.angle) * cfg.speed);
  }

  despawn(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = false;
      body.stop();
    }
    this.setVelocity(0, 0);
    this.setActive(false).setVisible(false);
  }

  turnToward(tx: number, ty: number, dtMs: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    if (speed <= 0) return;
    const target = Math.atan2(ty - this.y, tx - this.x);
    const current = Math.atan2(body.velocity.y, body.velocity.x);
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const maxTurn = this.turnRate * (dtMs / 1000);
    const next = current + Math.max(-maxTurn, Math.min(maxTurn, diff));
    this.setVelocity(Math.cos(next) * speed, Math.sin(next) * speed);
    this.setRotation(next + Math.PI / 2);
  }
}
