import Phaser from 'phaser';
import type { BossDef, BossId } from '../types/game';
import { BOSSES } from '../data/bosses';
import { ART_SCALE, GAME_H, GAME_W } from '../config/gameConfig';

export class Boss extends Phaser.Physics.Arcade.Image {
  def!: BossDef;
  hp = 1;
  maxHp = 1;
  phaseIndex = 0;
  phaseElapsed = 0;
  cursor = 0;
  t = 0;
  entering = true;
  enterProgress = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, GAME_W / 2, -200, 'boss-fortress');
  }

  spawn(id: BossId, stageMul: number, finalForm = false): void {
    const base = BOSSES[id];
    this.def = finalForm
      ? {
          ...base,
          phases: [
            ...base.phases,
            {
              hpPct: 0.15,
              script: [
                { atMs: 0, attackId: 'b-ring' },
                { atMs: 900, attackId: 'b-laser' },
                { atMs: 2000, attackId: 'b-burst' },
                { atMs: 3000, attackId: 'b-spread' },
                { atMs: 4000, attackId: 'b-aimed' },
              ],
            },
          ],
        }
      : base;
    this.hp = this.def.hp * stageMul;
    this.maxHp = this.hp;
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.cursor = 0;
    this.t = 0;
    this.entering = true;
    this.enterProgress = 0;

    this.setTexture(`boss-${id}`);
    this.setScale(1 / ART_SCALE);
    this.setActive(true).setVisible(true);
    this.setAlpha(1);
    this.clearTint();
    this.setDepth(15);
    this.setPosition(GAME_W / 2, -200);

    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.enable = true;
      body.setSize(this.def.w * ART_SCALE, this.def.h * ART_SCALE, true);
      body.reset(GAME_W / 2, -200);
    }
  }

  get hoverY(): number {
    return 260;
  }

  tick(dtMs: number): string[] {
    this.t += dtMs;
    if (this.entering) {
      this.enterProgress += dtMs;
      const k = Math.min(1, this.enterProgress / 1400);
      this.setPosition(GAME_W / 2, -200 + (this.hoverY + 200) * (1 - Math.pow(1 - k, 3)));
      if (k >= 1) this.entering = false;
      return [];
    }

    const motion = this.def.motion ?? { amp: 150, speed: 0.0006 };
    this.setPosition(GAME_W / 2 + Math.sin(this.t * motion.speed) * motion.amp, this.hoverY);
    this.phaseElapsed += dtMs;

    const phase = this.def.phases[this.phaseIndex];
    const due: string[] = [];
    if (!phase) return due;

    for (;;) {
      const step = phase.script[this.cursor];
      if (!step || this.phaseElapsed < step.atMs) break;
      due.push(step.attackId);
      this.cursor += 1;
    }

    const cycle = Math.max(...phase.script.map((s) => s.atMs)) + 1600;
    if (this.phaseElapsed >= cycle) {
      this.phaseElapsed = 0;
      this.cursor = 0;
    }

    return due;
  }

  advancePhase(): boolean {
    const pct = this.hp / this.maxHp;
    let changed = false;
    while (this.phaseIndex + 1 < this.def.phases.length) {
      const next = this.def.phases[this.phaseIndex + 1];
      if (pct <= next.hpPct) {
        this.phaseIndex += 1;
        this.phaseElapsed = 0;
        this.cursor = 0;
        changed = true;
      } else {
        break;
      }
    }
    return changed;
  }

  hurt(amount: number): boolean {
    this.hp -= amount;
    this.setTint(0xffffff);
    this.scene.time.delayedCall(60, () => {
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
    this.setPosition(GAME_W / 2, -300);
  }

  get bulletOriginY(): number {
    return Math.min(GAME_H - 40, this.y + this.def.h / 2);
  }
}
