// Defines Tutorial 0 prompts and encounter content.
// Tutorial 0 prompts, combat feedback, and the fixed final encounter.
export const tutorialContent = {
  prompts: {
    briefing: "Welcome to Shadow Protocol. Practise attacking, dodging, and using the Tether Launcher before your first fight.",
    attackPractice: "Use a basic attack to hit the target.",
    dodgePractice: "The enemy raises its arm. A strike is coming on your next action. Dodge now.",
    launcherPractice: "Good dodge! Now use the Tether Launcher on the practice target.",
    launcherPracticeAgain: "The practice target is still standing. Use the Tether Launcher again.",
    finisherPractice: "The launcher target is down. Build 5 combo and 50 focus by attacking the bulky practice target, then use a finisher.",
    finisherReady: "You have 5 combo and 50 focus. Use finisher on the bulky practice target.",
    finisherComplete: "Finisher practice complete. ",
    finalFight: "Practice complete. Health and launcher charges are restored. The enemies signal a 20-damage strike for your next action. Attack, use the Tether Launcher, or dodge.",
    incomingStrike: "The enemies signal a 20-damage strike for your next action. Dodge to avoid it.",
    recoveringEnemies: "The enemies recover. No strike is coming on your next action.",
    defeat: "You were defeated. Start Tutorial 0 again to retry.",
    firstClear: "Tutorial complete! You earned your first-clear rewards. Explore the hub before Mission 1.",
    replay: "Tutorial replay complete. Replays award no credits or XP."
  },
  feedback: {
    launcher: "Tether Launcher deals 10 damage. ",
    noCharges: "The Tether Launcher has no charges. Attack or dodge.",
    dodge: "You dodge. ",
    strikeMissed: "The signalled strike misses. ",
    strikeHit: "The enemy strike deals 20 damage. ",
    invalidFightAction: "Attack, use the Tether Launcher, dodge, or use a finisher when ready."
  },
  practiceTarget: { enemyId: "tutorial_practice_target", enemyType: "standard", health: 25 },
  finisherTarget: { enemyId: "tutorial_finisher_target", enemyType: "brute", health: 80 },
  finalFight: {
    launcherDamage: 10,
    enemyStrikeDamage: 20,
    enemies: [
      { enemyId: "tutorial_enemy_1", enemyType: "standard", health: 15 },
      { enemyId: "tutorial_enemy_2", enemyType: "standard", health: 15 },
      { enemyId: "tutorial_enemy_3", enemyType: "standard", health: 15 },
      { enemyId: "tutorial_enemy_4", enemyType: "standard", health: 15 },
      { enemyId: "tutorial_bulky_enemy", enemyType: "brute", health: 80 }
    ]
  }
};
