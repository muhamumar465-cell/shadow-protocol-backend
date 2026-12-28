import express from "express";
import { port } from "./src/config/index.js";
import userRoutes from "./src/routes/userRoutes.js";
import missionRoutes from "./src/routes/missionRoutes.js";
import gadgetRoutes from "./src/routes/gadgetRoutes.js";
import suitRoutes from "./src/routes/suitRoutes.js";
import achievementRoutes from "./src/routes/achievementRoutes.js";
import leaderboardRoutes from "./src/routes/leaderboardRoutes.js";
import abilityRoutes from "./src/routes/abilityRoutes.js";
import { handleRequestError } from "./src/middlewares/errorHandler.js";

const app = express();
app.use(express.json());

// User accounts and player data
app.use("/users", userRoutes);

// Game catalogues
app.use("/missions", missionRoutes);
app.use("/gadgets", gadgetRoutes);
app.use("/suits", suitRoutes);
app.use("/achievements", achievementRoutes);
app.use("/abilities", abilityRoutes);

// Leaderboards
app.use("/leaderboards", leaderboardRoutes);

app.get("/", (req, res) => {
  res.send("Hello, World!");
});

// Error handlers run after the request routes.
app.use(handleRequestError);

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
