import { getGadgets, getGadgetById, getPlayerGadgets, purchaseGadget, upgradeGadget } from "../services/gadgetService.js";

export const listGadgets = async (req, res) => {
  try {
    const result = await getGadgets();
    res.status(200).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve gadgets." });
  }
};

export const showGadget = async (req, res) => {
  try {
    const result = await getGadgetById(req.gadgetId);
    if (result) {
      res.status(200).json(result);
    } else {
      res.status(404).json({ error: "Gadget not found." });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve gadget." });
  }
};

export const listPlayerGadgets = async (req, res) => {
  try {
    const result = await getPlayerGadgets(req.params.userId);
    if (result === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(result);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve player gadgets." });
  }
};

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
    console.error(error);
    res.status(500).json({ error: "Failed to purchase gadget." });
  }
};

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
    console.error(error);
    res.status(500).json({ error: "Failed to upgrade gadget." });
  }
};
