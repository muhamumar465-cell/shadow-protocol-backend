// Defines the text and steps shown in the hub guide.
export const hubOnboardingSteps = [
  {
    status: "not_started",
    section: null,
    prompt: "Your hub guide is ready. Start to explore Shadow Protocol's game systems."
  },
  {
    status: "in_progress",
    section: "missions",
    prompt: "Missions unlock as you progress, and completed missions can be replayed. Main missions will offer Easy, Normal and Hard difficulty, with scores and ranks based on completion, damage avoided, turn efficiency and optional objectives. Pause and resume keep your current turn; defeat restores the latest campaign checkpoint. Tutorial 0 has no difficulty, score, rank or checkpoint."
  },
  {
    status: "in_progress",
    section: "gadgets",
    prompt: "Missions award credits to spend on equipment. You already own the Tether Launcher. Gadgets use charges during combat; the shop lists their costs, unlock requirements and upgrades. You can browse without buying or upgrading anything."
  },
  {
    status: "in_progress",
    section: "suits",
    prompt: "Your loadout shows your equipped suit. Each suit lists its ability and effect. Other suits become available to purchase as you progress, and you can equip suits you own. You can continue this guide without buying or changing a suit."
  },
  {
    status: "in_progress",
    section: "abilities",
    prompt: "Missions award XP. Gaining levels gives you ability points. Abilities cost points and may require a certain level or another ability first. Review your available and locked abilities; spending a point is optional."
  },
  {
    status: "in_progress",
    section: "achievements",
    prompt: "Achievements mark gameplay milestones. First Steps recognises your Tutorial 0 victory. Unlocked achievements can be equipped as cosmetic titles. Equipping one is optional; continue to finish the hub guide."
  },
  {
    status: "completed",
    section: null,
    prompt: null
  }
];

export const finalHubOnboardingStep = hubOnboardingSteps.length - 1;
