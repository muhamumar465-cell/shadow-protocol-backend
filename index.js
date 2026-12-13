import express from "express";
import userRoutes from "./src/routes/userRoutes.js";
import missionRoutes from "./src/routes/missionRoutes.js";
import gadgetRoutes from "./src/routes/gadgetRoutes.js";
import suitRoutes from "./src/routes/suitRoutes.js";
import achievementRoutes from "./src/routes/achievementRoutes.js";
import leaderboardRoutes from "./src/routes/leaderboardRoutes.js";
import abilityRoutes from "./src/routes/abilityRoutes.js";

const app = express();
app.use(express.json());
app.use("/users", userRoutes);
app.use("/missions", missionRoutes);
app.use("/gadgets", gadgetRoutes);
app.use("/suits", suitRoutes);
app.use(achievementRoutes);
app.use("/leaderboards", leaderboardRoutes);
app.use("/abilities", abilityRoutes);

app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }
  next(error);
});

app.get("/", (req, res) => {
  res.send("Hello, World!");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
