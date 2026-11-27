import Phaser from 'phaser';
import { POOL } from '../config/gameConfig';
import { Projectile } from './Projectile';
import { Enemy } from './Enemy';
import { Pickup } from './Pickup';
import { Crate } from './Crate';

export interface Pools {
  playerBullets: Phaser.Physics.Arcade.Group;
  enemyBullets: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  pickups: Phaser.Physics.Arcade.Group;
  crates: Phaser.Physics.Arcade.Group;
}

export function createPools(scene: Phaser.Scene): Pools {
  const group = (classType: unknown, maxSize: number): Phaser.Physics.Arcade.Group =>
    scene.physics.add.group({
      classType: classType as never,
      maxSize,
      runChildUpdate: false,
      allowGravity: false,
    });

  return {
    playerBullets: group(Projectile, POOL.playerBullets),
    enemyBullets: group(Projectile, POOL.enemyBullets),
    enemies: group(Enemy, POOL.enemies),
    pickups: group(Pickup, POOL.pickups),
    crates: group(Crate, POOL.crates),
  };
}
