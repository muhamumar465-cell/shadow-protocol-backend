// Handles gadget listing, purchase, and upgrade HTTP responses.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import { getGadgets, getGadgetById, getPlayerGadgets, purchaseGadget, upgradeGadget } from "../services/gadgetService.js";

// Return catalogue gadgets.
export const listGadgets = async (req, res) => {
  try {
    const result = await getGadgets();
    res.status(200).json(result);
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve gadgets.");
  }
};

// Return one gadget with its upgrades, or 404 if missing.
export const showGadget = async (req, res) => {
  try {
    const result = await getGadgetById(req.gadgetId);
    if (result) {
      res.status(200).json(result);
    } else {
      res.status(404).json({ error: "Gadget not found." });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve gadget.");
  }
};

// Return this player's owned gadgets.
export const listPlayerGadgets = async (req, res) => {
  try {
    const result = await getPlayerGadgets(req.params.userId);
    if (result === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(result);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve player gadgets.");
  }
};

// Send a purchase request to the gadget service and map its result to HTTP.
export const buyGadget = async (req, res) => {
  try {
    const result = await purchaseGadget(req.params.userId, req.gadgetId);
    if (result.status === "purchased") {
      res.status(201).json({ credits: result.credits });
    } else if (result.status === "user_not_found" || result.status === "gadget_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to purchase gadget.");
  }
};

// Send an upgrade request to the gadget service and map its result to HTTP.
export const improveGadget = async (req, res) => {
  try {
    const result = await upgradeGadget(req.params.userId, req.gadgetId);
    if (result.status === "upgraded") {
      res.status(200).json({ upgraded_function: result.upgraded_function, upgraded_level: result.upgraded_level, credits: result.credits });
    } else if (result.status === "user_not_found" || result.status === "gadget_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to upgrade gadget.");
  }
};
