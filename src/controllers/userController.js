import { handleDatabaseError } from "../middlewares/errorHandler.js";
import {
  createUserAccount,
  getUsers,
  findUserById,
  updateUsername,
  deleteUserById,
  getUserStats
} from "../services/userService.js";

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
