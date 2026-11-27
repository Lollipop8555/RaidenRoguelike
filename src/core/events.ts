export interface GameEventMap {
  'run:start': { shipId: string; seed: number };
  'stage:start': { stage: number };
  'section:start': { stage: number; section: number; quota: number };
  'section:end': { stage: number; section: number; escaped: number };
  'formation:spawned': { formationId: string; count: number };
  'enemy:killed': { enemyId: string; x: number; y: number; coins: number; score: number };
  'enemy:escaped': { enemyId: string };
  'player:hit': { damage: number; hp: number };
  'player:pickup': { kind: 'coin' | 'heal'; amount: number };
  'crate:spawn': { crateId: string; x: number; y: number };
  'crate:open': { crateId: string; reward: string };
  'weapon:merged': { id: string; tier: number };
  'weapon:acquired': { id: string; tier: number };
  'item:acquired': { id: string; stacks: number };
  'boss:spawn': { bossId: string; stage: number };
  'boss:phase': { index: number };
  'boss:dead': { bossId: string };
  'shop:open': { section: number };
  'shop:close': Record<string, never>;
  'run:end': { win: boolean };
}

type AnyHandler = (payload: unknown) => void;

export class EventBus {
  private handlers = new Map<string, Set<AnyHandler>>();

  on<K extends keyof GameEventMap>(key: K, fn: (payload: GameEventMap[K]) => void): () => void {
    const set = this.handlers.get(key as string) ?? new Set<AnyHandler>();
    set.add(fn as AnyHandler);
    this.handlers.set(key as string, set);
    return () => {
      set.delete(fn as AnyHandler);
    };
  }

  emit<K extends keyof GameEventMap>(key: K, payload: GameEventMap[K]): void {
    const set = this.handlers.get(key as string);
    if (!set) return;
    for (const fn of set) fn(payload);
  }

  clear(): void {
    this.handlers.clear();
  }
}

export const bus = new EventBus();
