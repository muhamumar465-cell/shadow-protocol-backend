// Handles suit listing, purchase, and equip HTTP responses.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import { getSuits, getSuitById, getPlayerSuits, purchaseSuit, equipPlayerSuit } from "../services/suitService.js";

// Return catalogue suits.
export const listSuits = async (req, res) => {
  try {
    const suits = await getSuits();
    res.status(200).json(suits);
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve suits.");
  }
};

// Return one suit, or 404 when its ID is missing.
export const showSuit = async (req, res) => {
  try {
    const suit = await getSuitById(req.suitId);
    if (suit === null) {
      res.status(404).json({ error: "Suit not found." });
    } else {
      res.status(200).json(suit);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve suit.");
  }
};

// Return this player's owned suits and equipped marker.
export const listPlayerSuits = async (req, res) => {
  try {
    const suits = await getPlayerSuits(req.params.userId);
    if (suits === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(suits);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve player suits.");
  }
};

// Pass a suit purchase request to the service and map its result to HTTP.
export const buySuit = async (req, res) => {
  try {
    const result = await purchaseSuit(req.params.userId, req.suitId);
    if (result.status === "purchased") {
      res.status(201).json({ suit: result.suit, credits: result.credits });
    } else if (result.status === "user_not_found" || result.status === "suit_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to purchase suit.");
  }
};

// Pass a suit equip request to the service and map its result to HTTP.
export const equipSuit = async (req, res) => {
  try {
    const result = await equipPlayerSuit(req.params.userId, req.suitId);
    if (result.status === "equipped") {
      res.status(200).json(result.suit);
    } else if (result.status === "user_not_found" || result.status === "suit_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to equip suit.");
  }
};
