import { gameBalance, xpThresholds } from "../data/data.js";

export const calculateLevel = (xp) => {
    let level = 1;

    for (let index = 0; index < xpThresholds.length; index += 1) {
        if (xp >= xpThresholds[index]) {
            level = index + 1;
        }
    }

    return Math.min(level, gameBalance.maxLevel);
};
