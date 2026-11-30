import type { RunMode, SaveData } from '../types/game';
import { TOTAL_STAGES } from '../config/gameConfig';

export interface RunRecordInput {
  mode: RunMode;
  stage: number;
  section: number;
  kills: number;
  score: number;
}

export interface RecordResult {
  /** 只包含该模式自己的字段，保证两种战绩互不污染。 */
  patch: Partial<SaveData>;
  /** 普通：刷新最高分；无尽：刷新最高关卡。 */
  isNewBest: boolean;
  /** 普通：历史最高分；无尽：无尽最高分 */
  bestScore: number;
  /** 无尽：历史最高关卡（普通模式不使用） */
  bestStage: number;
}

/**
 * 两种模式分别统计：
 * - 普通模式看「单局最高得分」（最远关卡 / 击杀只作为附带记录）。
 * - 无尽模式看「到达的最高关卡」。
 */
export function applyRecords(prev: SaveData, run: RunRecordInput, win: boolean): RecordResult {
  if (run.mode === 'endless') {
    const bestStage = Math.max(prev.endlessBestStage, run.stage);
    const bestScore = Math.max(prev.endlessBestScore, run.score);
    return {
      patch: {
        endlessBestStage: bestStage,
        endlessBestScore: bestScore,
        endlessTotalRuns: prev.endlessTotalRuns + 1,
      },
      isNewBest: run.stage > prev.endlessBestStage,
      bestScore,
      bestStage,
    };
  }

  const bestStage = win ? Math.max(prev.bestStage, TOTAL_STAGES) : Math.max(prev.bestStage, run.stage);
  const bestScore = Math.max(prev.bestScore, run.score);
  return {
    patch: {
      bestStage,
      bestSection: Math.max(prev.bestSection, run.section),
      bestKills: Math.max(prev.bestKills, run.kills),
      bestScore,
      totalRuns: prev.totalRuns + 1,
    },
    isNewBest: run.score > prev.bestScore,
    bestScore,
    bestStage,
  };
}
