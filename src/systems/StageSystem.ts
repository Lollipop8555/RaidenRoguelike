import { MAX_ALIVE, SECTION_CLEANUP_MS } from '../config/gameConfig';
import type { BossId, FormationDef, SectionDef } from '../types/game';
import { FORMATIONS } from '../data/formations';
import type { Rng } from '../core/rng';
import { pickFormation } from './FormationSystem';

export type StageEvent =
  | { kind: 'spawn'; formation: FormationDef }
  | { kind: 'spawnWave'; formations: FormationDef[] }
  | { kind: 'boss'; bossId: BossId }
  | { kind: 'end'; escaped: number };

export type StagePhase = 'spawn' | 'cleanup' | 'boss' | 'done';

export class StageSystem {
  readonly def: SectionDef;
  readonly quotaMax: number;
  readonly durationMs: number;
  quota: number;
  elapsedMs = 0;
  phase: StagePhase = 'spawn';
  private spawnAcc = 0;
  private cleanupMs = 0;
  private rng: Rng;

  constructor(def: SectionDef, rng: Rng) {
    this.def = def;
    this.quota = def.quota;
    this.quotaMax = def.quota;
    this.durationMs = Math.max(1000, def.spawnDurationMs);
    this.rng = rng;
  }

  get bossPhase(): boolean {
    return this.phase === 'boss';
  }

  /** 0..1，按已消耗的刷怪权重推进；满员导致时间拉长不会影响该进度 */
  get progress(): number {
    return this.quotaMax > 0 ? Math.min(1, 1 - this.quota / this.quotaMax) : 1;
  }

  update(dtMs: number, aliveCount: number, maxAlive = MAX_ALIVE): StageEvent | null {
    if (this.phase === 'done') return null;
    this.elapsedMs += dtMs;

    if (this.phase === 'spawn') {
      if (this.quota > 0) {
        // 参考窗口只决定权重释放速度（密度）；阶段本身要等权重刷完才结算
        const rate = this.quotaMax / this.durationMs;
        this.spawnAcc += rate * dtMs;

        if (aliveCount >= maxAlive) {
          // 同屏满员时暂缓释放；权重仍保留，解封后继续刷，从而拉长战斗时间
          this.spawnAcc = Math.min(this.spawnAcc, 8);
          return null;
        }

        const wave: FormationDef[] = [];
        let room = maxAlive - aliveCount;
        let guard = 0;
        while (room > 0 && this.quota > 0 && guard < 6) {
          const picked = pickFormation(this.def.formationPool, FORMATIONS, this.quota, this.rng);
          if (!picked) {
            this.quota = 0;
            break;
          }
          if (picked.cost > this.quota) {
            this.quota = 0;
            break;
          }
          if (picked.cost > this.spawnAcc) break;
          this.spawnAcc -= picked.cost;
          this.quota -= picked.cost;
          wave.push(picked.def);
          room -= picked.def.count;
          guard += 1;
        }

        if (wave.length > 0) {
          return wave.length === 1
            ? { kind: 'spawn', formation: wave[0] }
            : { kind: 'spawnWave', formations: wave };
        }
        return null;
      }

      if (this.def.bossId) {
        this.phase = 'boss';
        return { kind: 'boss', bossId: this.def.bossId };
      }
      this.phase = 'cleanup';
      this.cleanupMs = 0;
    }

    if (this.phase === 'cleanup') {
      this.cleanupMs += dtMs;
      if (aliveCount === 0) {
        this.phase = 'done';
        return { kind: 'end', escaped: 0 };
      }
      if (this.cleanupMs >= SECTION_CLEANUP_MS) {
        this.phase = 'done';
        return { kind: 'end', escaped: aliveCount };
      }
    }

    return null;
  }

  bossDefeated(): StageEvent {
    this.phase = 'done';
    return { kind: 'end', escaped: 0 };
  }
}
