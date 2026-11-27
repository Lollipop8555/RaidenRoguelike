import { MAX_ALIVE, SECTION_CLEANUP_MS, SECTION_HARD_CAP_MS } from '../config/gameConfig';
import type { BossId, FormationDef, SectionDef } from '../types/game';
import { FORMATIONS } from '../data/formations';
import type { Rng } from '../core/rng';
import { pickFormation } from './FormationSystem';

export type StageEvent =
  | { kind: 'spawn'; formation: FormationDef }
  | { kind: 'boss'; bossId: BossId }
  | { kind: 'end'; escaped: number };

export type StagePhase = 'spawn' | 'cleanup' | 'boss' | 'done';

export class StageSystem {
  readonly def: SectionDef;
  readonly quotaMax: number;
  quota: number;
  elapsedMs = 0;
  phase: StagePhase = 'spawn';
  private spawnTimer = 500;
  private cleanupMs = 0;
  private rng: Rng;

  constructor(def: SectionDef, rng: Rng) {
    this.def = def;
    this.quota = def.quota;
    this.quotaMax = def.quota;
    this.rng = rng;
  }

  get bossPhase(): boolean {
    return this.phase === 'boss';
  }

  update(dtMs: number, aliveCount: number): StageEvent | null {
    if (this.phase === 'done') return null;
    this.elapsedMs += dtMs;

    if (this.phase === 'spawn' && this.elapsedMs >= SECTION_HARD_CAP_MS) {
      this.quota = 0;
    }

    if (this.phase === 'spawn') {
      if (this.quota > 0) {
        if (aliveCount >= MAX_ALIVE) return null;
        this.spawnTimer -= dtMs;
        if (this.spawnTimer > 0) return null;
        const picked = pickFormation(this.def.formationPool, FORMATIONS, this.quota, this.rng);
        if (!picked) {
          this.quota = 0;
          return null;
        }
        this.quota = Math.max(0, this.quota - picked.cost);
        this.spawnTimer = this.def.spawnIntervalMs;
        return { kind: 'spawn', formation: picked.def };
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
