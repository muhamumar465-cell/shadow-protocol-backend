// Handles user account and profile HTTP responses.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import {
  createUserAccount,
  getUsers,
  findUserById,
  updateUsername,
  deleteUserById,
  getUserStats
} from "../services/userService.js";

// Trim the validated username, create the account, and send the new user.
export const createUser = async (req, res) => {
  const username = req.body.username.trim();

  try {
    const result = await createUserAccount(username);

    if (result.status === "duplicate") {
      res.status(409).json({ error: "Username is already taken." });
    } else {
      res.status(201).json(result.user);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to create user.");
  }
};

// Return user summaries with the validated filter and sort options.
export const getAllUsers = async (req, res) => {
  const { username, sortBy, order } = req.query;
  let cleanedUsername = username;

  if (username) {
    cleanedUsername = username.trim();
  }

  try {
    const result = await getUsers(cleanedUsername, sortBy, order);

    if (username && result.length === 0) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(result);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve users.");
  }
};

// Return a public user row or requested profile field.
export const getUserById = async (req, res) => {
  const { userId } = req.params;

  try {
    const result = await findUserById(userId, req.userField);

    if (!result) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(result);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve user.");
  }
};

// Trim and save a new username, mapping missing or duplicate names to HTTP errors.
export const updateUser = async (req, res) => {
  const { userId } = req.params;
  const username = req.body.username.trim();

  try {
    const result = await updateUsername(userId, username);

    if (result.status === "not_found") {
      res.status(404).json({ error: "User not found." });
    } else if (result.status === "duplicate") {
      res.status(409).json({ error: "Username is already taken." });
    } else {
      res.status(200).json(result.user);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to update user.");
  }
};

// Delete one user account and send the service outcome.
export const deleteUser = async (req, res) => {
  const { userId } = req.params;

  try {
    const deleted = await deleteUserById(userId);

    if (!deleted) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(204).send();
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to delete user.");
  }
};

// Return aggregated player statistics, or 404 when the user is missing.
export const showUserStats = async (req, res) => {
  try {
    const stats = await getUserStats(req.params.userId);
    if (stats === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(stats);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve user statistics.");
  }
};
