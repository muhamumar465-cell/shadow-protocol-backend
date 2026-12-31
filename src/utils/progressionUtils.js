// Calculates player level from accumulated XP.
import { gameBalance, xpThresholds } from "../data/data.js";

// Convert total XP to a level, capped at the configured maximum.
export const calculateLevel = (xp) => {
  let level = 1;

  for (let index = 0; index < xpThresholds.length; index += 1) {
    if (xp >= xpThresholds[index]) {
      level = index + 1;
    }
  }

  return Math.min(level, gameBalance.maxLevel);
};
