import {
  createUserAccount,
  getUsers,
  findUserById,
  updateUsername,
  deleteUserById
} from "../services/userService.js";

export const createUser = async (req, res) => {
  const username = req.body.username.trim();

  try {
    const result = await createUserAccount(username);

    if (result.status === "duplicate") {
      return res.status(409).json({ error: "Username is already taken." });
    }

    return res.status(201).json(result.user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to create user." });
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
      return res.status(404).json({ error: "User not found." });
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to retrieve users." });
  }
};

export const getUserById = async (req, res) => {
  const { userId } = req.params;

  try {
    const result = await findUserById(userId, req.userFields);

    if (!result) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to retrieve user." });
  }
};

export const updateUser = async (req, res) => {
  const { userId } = req.params;
  const username = req.body.username.trim();

  try {
    const result = await updateUsername(userId, username);

    if (result.status === "not_found") {
      return res.status(404).json({ error: "User not found." });
    }

    if (result.status === "duplicate") {
      return res.status(409).json({ error: "Username is already taken." });
    }

    return res.status(200).json(result.user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to update user." });
  }
};

export const deleteUser = async (req, res) => {
  const { userId } = req.params;

  try {
    const deleted = await deleteUserById(userId);

    if (!deleted) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.status(204).send();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to delete user." });
  }
};
