// Tutorial completion gates access to hub onboarding.
// Reading an earlier step never changes saved progress; advancing uses a transaction.
import { db } from "../db/index.js";
import { eq, and } from "drizzle-orm";
import { users, missionResults } from "../db/schema.js";
import { finalHubOnboardingStep, hubOnboardingSteps } from "../data/hubOnboarding.js";

// Read the player's saved step and confirm they have completed Tutorial 0.
// Use the supplied database or transaction so advancing can validate and write atomically.
const loadHubProgress = async (userId, connection) => {
  const userRows = await findHubStep(userId, connection);

  if (userRows.length === 0) {
    return { status: "user_not_found" };
  }

  const tutorialResult = await findTutorialResult(userId, connection);

  if (tutorialResult.length === 0) {
    return { status: "onboarding_locked" };
  }

  return { status: "ready", savedStep: userRows[0].hub_onboarding_step };
};

// Read the saved onboarding step. Only players with a completed tutorial can access the guide.
export const getHubOnboarding = async (userId, requestedStep) => {
  const progress = await loadHubProgress(userId);
  if (progress.status === "onboarding_locked") {
    return { status: "found", onboarding: { status: "locked", step: null, saved_step: null } };
  }
  if (progress.status !== "ready") return progress;

  const savedStep = progress.savedStep;

  if (!Number.isInteger(savedStep) || savedStep < 0 || savedStep > finalHubOnboardingStep) {
    return { status: "invalid_state" };
  }

  let step = savedStep;
  // Previously reached steps can be opened for review without changing the player's saved progress.
  if (requestedStep !== undefined) {
    if (!Number.isInteger(requestedStep) || requestedStep < 0 || requestedStep > finalHubOnboardingStep) {
      return { status: "invalid_step" };
    }
    if (requestedStep > savedStep) {
      return { status: "step_not_reached" };
    }
    step = requestedStep;
  }

  return {
    status: "found",
    onboarding: {
      step,
      saved_step: savedStep,
      ...hubOnboardingSteps[step]
    }
  };
};

// Advance once when the requested step matches the player's saved step.
export const advanceHubOnboarding = async (userId, expectedStep) => {
  return db.transaction(async (tx) => {
    const progress = await loadHubProgress(userId, tx);
    if (progress.status !== "ready") return progress;

    const step = progress.savedStep;
    if (step !== expectedStep) {
      return { status: "step_conflict" };
    }
    if (step === finalHubOnboardingStep) {
      return { status: "already_completed" };
    }

    const nextStep = step + 1;
    // Match the requested step in the update to reject duplicate advance requests.
    const updated = await advanceSavedHubStep(userId, expectedStep, nextStep, tx);

    if (updated.length === 0) {
      return { status: "step_conflict" };
    }

    return {
      status: nextStep === finalHubOnboardingStep ? "completed" : "advanced",
      onboarding: {
        step: nextStep,
        saved_step: nextStep,
        ...hubOnboardingSteps[nextStep]
      }
    };
  });
};

// Database queries used by the service functions above.

const findHubStep = (userId, connection = db) => {
  return connection.select({
    hub_onboarding_step: users.hub_onboarding_step
  }).from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

const findTutorialResult = (userId, connection = db) => {
  return connection.select({ attempt_id: missionResults.attempt_id })
    .from(missionResults)
    .where(and(
      eq(missionResults.user_id, userId),
      eq(missionResults.mission_id, 0)
    ))
    .limit(1);
};

const advanceSavedHubStep = (userId, expectedStep, nextStep, tx) => {
  return tx.update(users)
    .set({ hub_onboarding_step: nextStep })
    .where(and(
      eq(users.user_id, userId),
      eq(users.hub_onboarding_step, expectedStep)
    ))
    .returning({ hub_onboarding_step: users.hub_onboarding_step });
};
