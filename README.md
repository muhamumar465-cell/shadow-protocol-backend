# Shadow Protocol

## Game Theme Description

Shadow Protocol is a turn-based action game where Strider protects the city using gadgets, abilities, and rooftop traversal. A rescue takes an unexpected turn when a false dispatch record blames Ren, the dispatcher who helped three buses escape a fire zone. Strider fights enemies and follows the evidence across the city, closing in on a mysterious broadcast. The CA1 build includes Tutorial 0 and Mission 1, "A City on Edge." Strider starts with the Original Suit and Tether Launcher.

## Setup & Run Instructions

### 1. Install Node.js

Install **Node.js** (LTS recommended), which includes npm. Open a new PowerShell window and check both versions. [Download Node.js](https://nodejs.org/)

```powershell
node --version
npm.cmd --version
```

### 2. Get the project

On GitHub, select **Code → Download ZIP** and extract it. If you received the CA1 submission ZIP, extract that and open the project folder inside it. Open PowerShell in the folder containing `package.json`. [GitHub repository](https://github.com/muhamumar465-cell/BED-CA1-2619437-DCSFT1B07)

If you have Git installed, you can clone the repository instead.

```powershell
git clone https://github.com/muhamumar465-cell/BED-CA1-2619437-DCSFT1B07.git
cd BED-CA1-2619437-DCSFT1B07
```

> **Submission folder name:** When zipping for Brightspace, name the project folder `BED-CA1-P<studentID>-<class>` (for example, `BED-CA1-P2619437-DCSFT1B07`). Exclude the `node_modules` folder — it is restored with `npm install` on the tutor's end.

### 3. Install the project dependencies

From the folder containing `package.json`, run:

```powershell
npm.cmd install
```

npm installs Express, libSQL (`@libsql/client`), Drizzle ORM, Drizzle Kit, and nodemon into `node_modules` using the project’s dependency list.

### 4. Set up the local database

```powershell
npm.cmd run db:push
npm.cmd run db:seed
```

The first command creates the tables in `local.db`. The second loads the game catalogue and sample players.

### 5. Start and check the server

```powershell
npm.cmd start
```

Open `http://localhost:3000/` in your browser or send `GET /` in Bruno or Postman. The server responds with `Hello, World!`

## Assumptions

- Tutorial 0 and Mission 1 are the playable CA1 missions. Missions 2–8 have catalogue records and are outside the playable scope. Clients such as Bruno or Postman drive gameplay through requests. Rooftop traversal is represented by arrival actions.
- A user is identified by the route’s `userId` for this local CA1 API. The `users` table includes a password column for future authentication. The API has no login or authentication flow.
- An accepted action advances the turn number. A player can have one active mission at a time. Pause and resume preserve the current state. Mission 1 defeat restores the latest checkpoint, or the starting snapshot if no checkpoint was reached. Tutorial defeat ends the attempt.
- Tutorial equipment is fixed. Mission 1 saves a snapshot of the player’s loadout when the attempt starts. Victory records the result and applies progression. Campaign replays earn the configured replay rewards, the optional credit bonus can be claimed once per mission, and Rising Challenge grants an achievement without extra credits or XP.

## API Reference

Send `Content-Type: application/json` when a request has a JSON body. Replace `:userId` with the `user_id` returned when creating a player. Route IDs such as `:gadgetId` and `:missionId` are catalogue IDs, not names or codes.

### Server and players

| Method and route | Body or query example | Result |
| --- | --- | --- |
| `GET /` | No body | `200` returns `Hello, World!`. |
| `POST /users` | `{"username":"strider_demo"}` | `201` creates a player with starter equipment and Tutorial 0 access. `400` for an invalid username, `409` if taken. |
| `GET /users` | `?username=strider_demo` or `?sortBy=level&order=desc` | `200` returns player summaries. `400` for an invalid query, `404` if a username filter finds no match. |
| `GET /users/:userId` | Optional `?field=level`, `gadgets`, `abilities` or `achievements` | `200` returns player data or the requested profile field. `400` for an unsupported field; `404` if the player is missing. |
| `PATCH /users/:userId` | `{"username":"strider_updated"}` | `200` updates the username. `400` for invalid input, `404` if missing, `409` if taken. |
| `DELETE /users/:userId` | No body | `204` deletes the player and returns an empty response. `404` if missing. |
| `GET /users/:userId/stats` | No body | `200` returns player statistics. `404` if the player is missing. |

### Missions and hub onboarding

| Method and route | Body example | Result |
| --- | --- | --- |
| `GET /missions` | No body | `200` lists the mission catalogue. |
| `GET /missions/:missionId` | No body | `200` returns one mission definition; `404` if it is missing. |
| `GET /users/:userId/missions` | No body | `200` lists missions with the player's progress; `404` if the player is missing. |
| `GET /users/:userId/missions/:missionId` | No body | `200` returns the definition, progress, past results and `currentAttempt` when active or paused. Use `currentAttempt.attempt_id` if you lost the ID; `404` if the player or mission is missing. |
| `POST /users/:userId/missions/:missionId/start` | `{}` or no body for Tutorial 0; `{"difficulty":"normal"}` for Mission 1 (`easy` and `hard` also work) | `201` returns the new `attempt_id`, starting `turn_number` and gameplay fields. `400` for an invalid body; `409` if locked, active, paused or unsupported. |
| `POST /users/:userId/missions/:missionId/actions` | `{"attempt_id":"<ID>","turn_number":0,"action":"continue"}` | `200` returns the updated state and next expected `turn_number`. Mission 1 combat may include `"target_id":"raider_2"`. `400` for an invalid action; `409` for a stale turn or attempt conflict. |
| `POST /users/:userId/missions/:missionId/pause` | `{"attempt_id":"<ID>"}` | `200` pauses the attempt without changing its current turn or checkpoint state; `409` if the attempt cannot be paused. |
| `POST /users/:userId/missions/:missionId/resume` | `{"attempt_id":"<ID>"}` | `200` resumes the same saved attempt and loadout; `409` if it cannot be resumed. |
| `GET /users/:userId/hub-onboarding` | No body | `200` returns the saved hub step, or `status: "locked"` before Tutorial 0 is complete. |
| `GET /users/:userId/hub-onboarding/:step` | No body | `200` revisits a step the player has reached; `400` for a step outside 0–6; `409` for a future step. Revisiting does not change `saved_step`. |
| `POST /users/:userId/hub-onboarding/advance` | `{"expected_step":0}` | `200` advances one step when `expected_step` matches `saved_step`; `409` if onboarding is locked, the step changed, or it is complete. |

### Gadgets, suits, abilities and achievements

| Method and route | Query example | Result |
| --- | --- | --- |
| `GET /gadgets` | None | `200` lists the gadget catalogue. |
| `GET /gadgets/:gadgetId` | None | `200` returns gadget details. |
| `GET /users/:userId/gadgets` | None | `200` lists only owned gadgets, with each player's `upgrade_level` and the catalogue gadget data. |
| `POST /users/:userId/gadgets/:gadgetId/purchase` | None | `201` purchases a gadget and returns the remaining credits. |
| `POST /users/:userId/gadgets/:gadgetId/upgrade` | None | `200` buys the next upgrade and returns its level, effect description and remaining credits. |
| `GET /suits` | None | `200` lists the suit catalogue. |
| `GET /suits/:suitId` | None | `200` returns suit details. |
| `GET /users/:userId/suits` | None | `200` lists only owned suits and marks the equipped one with `is_equipped`. |
| `POST /users/:userId/suits/:suitId/purchase` | None | `201` purchases a suit and returns the suit and remaining credits. |
| `PUT /users/:userId/suits/:suitId/equip` | None | `200` equips an owned suit. |
| `GET /abilities` | `?branch=combat&type=active` | `200` lists abilities with optional branch and type filters. |
| `GET /abilities/:abilityId` | None | `200` returns ability details. |
| `GET /users/:userId/abilities` | `?status=available` | `200` returns the player's ability tree and unlock status. Also accepts `branch` and `type`. |
| `POST /users/:userId/abilities/:abilityId/unlock` | None | `201` spends ability points to unlock an eligible ability. |
| `GET /achievements` | None | `200` lists the achievement catalogue. |
| `GET /users/:userId/achievements` | None | `200` lists the player's unlocked achievements. |
| `PUT /users/:userId/achievements/:achievementId/equip` | None | `200` equips an owned achievement as a title. `403` if the player does not own it. |

Equipment, ability and achievement requests in this table use the IDs in the URL and require no JSON body. Purchased gadget upgrades are combined into effective charges, cooldowns and effect codes when a **new campaign attempt starts**; `GET /users/:userId/gadgets` shows ownership and upgrade level, not that attempt snapshot.

### Leaderboards

| Method and route | Query example | Result |
| --- | --- | --- |
| `GET /leaderboards/players` | `?sortBy=level&order=desc&limit=10` | `200` ranks players by level or achievement count. |
| `GET /leaderboards/missions/:missionId` | `?difficulty=normal&limit=10&offset=0` | `200` returns ranked mission results for the selected difficulty. |

Common errors include `400` for invalid input, `404` for a missing record, and `409` when the current state prevents an operation, such as a stale turn or an ineligible purchase. The API returns an `error` field on failure. An unfinished combat effect may return `501` and leave the turn unchanged.

## Play a mission

Use the `user_id` from `POST /users` wherever you see `:userId`. After starting either mission, save the returned `attempt_id` and send the latest returned `turn_number` with the next action. This number is the turn the server expects **now**; do not add one yourself. The first action uses turn `0`. Only Tutorial 0 and Mission 1 have turn resolvers in this CA1 build. Mission IDs 2–8 exist in the catalogue but cannot be started yet.

### Mission 0 — Tutorial

1. **Start the attempt.** Send `POST /users/:userId/missions/0/start` with an empty JSON object (`{}`).
2. **Continue from the briefing.** Send `POST /users/:userId/missions/0/actions` with the Tutorial attempt ID, which you can find from the attempt ID field of the returned JSON response .

   ```json
   {
     "attempt_id": "<Tutorial attempt ID>",
     "turn_number": 0,
     "action": "continue"
   }
   ```

3. **Complete practice and win the final fight.** Follow `prompt` and `available_actions` in each response. Your first victory unlocks Mission 1.

**Try a validation case.** After the first action succeeds, resend it with turn `0`. The API returns `409` with `error: "invalid_turn"`, the saved scene, and `expected_turn_number`. If the turn is current but the action is unavailable, it returns `400` with `error: "invalid_action"`, `feedback`, the saved scene and `available_actions`. Rejected actions do not advance the saved turn.

### Mission 1 — A City on Edge

1. **Start the attempt.** Send `POST /users/:userId/missions/1/start` with `{"difficulty":"normal"}`. You can also choose `easy` or `hard`.
2. **Advance dialogue and reach the rooftops.** Send actions to `POST /users/:userId/missions/1/actions` with the new attempt ID. Use `continue` for dialogue, then `arrive_approach_roof` or `arrive_relay_roof` when the scene calls for it.
3. **Fight the rooftop enemies.** You can include a `target_id` in a combat action. Replace turn `24` in this example with the latest turn number from your own attempt.

   ```json
   {
     "attempt_id": "<Mission 1 attempt ID>",
     "turn_number": 24,
     "action": "attack",
     "target_id": "raider_2"
   }
   ```

4. **Finish the mission.** To complete the optional objective, defeat the technician and use `recover_tablet` while the jammer is still online. Clear both rooftops, destroy the jammer, and use `continue` through the closing dialogue.

The Mission 1 response includes `available_actions` and `target_ids` from the current state. `target_id` is optional in combat; without it, attacks choose the first living enemy. A combat action also returns `combatSummary.incomingStrikes`, listing living enemies currently signalling their **next** strike. Dialogue cues triggered by that action appear separately in `events`. During a dialogue scene, `back` can revisit an earlier line in the same scene when it appears in `available_actions`; it does not undo combat or cross into an earlier scene.

If you submit a wrong turn or an unavailable action, the response includes the saved Mission 1 state, `expected_turn_number` and `available_actions` so you can retry. A campaign defeat restores the last checkpoint within the attempt; use the returned turn number after recovery.

### Pause, resume, or find your attempt

Replace `:missionId` with `0` or `1`.

- **Pause:** `POST /users/:userId/missions/:missionId/pause` with `{"attempt_id":"<attempt ID>"}`.
- **Resume:** `POST /users/:userId/missions/:missionId/resume` with the same body. Use the turn number from the response for your next action.
- **Find your attempt:** `GET /users/:userId/missions/:missionId` shows progress and past results. If you have a current attempt you want to resume, its ID is in `currentAttempt.attempt_id`.

