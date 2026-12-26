import { gameBalance } from "../data/data.js";

// Calculate the score of a successful campaign attempt from its saved combat statistics.
// targetTurns is supplied by the mission so different encounters can have different targets.
export const calculateMissionScore = (damageReceived, maxHealth, turnsTaken, targetTurns, optionalObjectiveMet) => {
  const weights = gameBalance.score;

  // Losing an amount equal to maximum health costs all damage avoidance points.
  const damageAvoided = Math.max(0, 1 - damageReceived / maxHealth);
  const damagePoints = Math.round(damageAvoided * weights.damageAvoidanceMax);

  // Clearing within the turn target earns full points. Slower clears earn proportionally fewer.
  const turnEfficiency = Math.min(1, targetTurns / Math.max(1, turnsTaken));
  const turnPoints = Math.round(turnEfficiency * weights.turnEfficiencyMax);

  const optionalPoints = optionalObjectiveMet ? weights.optionalObjective : 0;
  const score = weights.completion + damagePoints + turnPoints + optionalPoints;

  // Find the rank whose configured score range includes this result.
  for (const rank of Object.keys(gameBalance.ranks)) {
    const [minimum, maximum] = gameBalance.ranks[rank];
    if (score >= minimum && score <= maximum) {
      return { score, rank };
    }
  }
};
