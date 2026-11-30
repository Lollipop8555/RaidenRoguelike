import { describe, expect, it } from 'vitest';
import { ITEM_LIST } from '../src/data/items';
import { WEAPON_IDS } from '../src/data/weapons';
import { SHIP_ORDER } from '../src/data/ships';
import { ENEMY_IDS } from '../src/data/enemies';
import { BOSS_ORDER } from '../src/data/bosses';
import { BOSS_CODEX, ENEMY_CODEX, ITEM_CODEX, SHIP_CODEX, WEAPON_CODEX } from '../src/data/codex';

function expectCopy(copy: { lead: string; lines: string[] } | undefined, id: string): void {
  expect(copy, `图鉴缺少条目: ${id}`).toBeTruthy();
  expect(copy?.lead.length, `图鉴缺一句话定位: ${id}`).toBeGreaterThan(0);
  expect(copy?.lines.length, `图鉴缺机制说明: ${id}`).toBeGreaterThan(0);
  for (const line of copy?.lines ?? []) expect(line.length).toBeGreaterThan(0);
}

describe('图鉴覆盖', () => {
  it('所有道具都有图鉴与机制说明', () => {
    for (const item of ITEM_LIST) expectCopy(ITEM_CODEX[item.id], item.id);
  });

  it('所有武器都有图鉴', () => {
    for (const id of WEAPON_IDS) expectCopy(WEAPON_CODEX[id], id);
  });

  it('所有战机都有图鉴', () => {
    for (const id of SHIP_ORDER) expectCopy(SHIP_CODEX[id], id);
  });

  it('所有敌机都有图鉴', () => {
    for (const id of ENEMY_IDS) expectCopy(ENEMY_CODEX[id], id);
  });

  it('所有 Boss 都有图鉴', () => {
    for (const id of BOSS_ORDER) expectCopy(BOSS_CODEX[id], id);
  });
});
