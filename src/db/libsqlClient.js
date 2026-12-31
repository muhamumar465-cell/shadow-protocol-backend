// Creates the libSQL client and preserves the transaction workaround.
import { createClient } from "@libsql/client";
import { isDatabaseBusy } from "./databaseErrors.js";

// Pause briefly before retrying a busy local database transaction.
const waitForWriter = () => new Promise((resolve) => setTimeout(resolve, 20));
const maxAttempts = 5;

// The installed local driver prepares BEGIN/COMMIT/ROLLBACK. If one fails with
// SQLITE_BUSY, its native statement can keep the file locked after rollback.
// Use the public executeMultiple API for those controls instead, while exposing
// the same transaction API to Drizzle. No installed dependency files are edited.
// https://github.com/tursodatabase/libsql-client-ts/issues/361
export const createDatabaseClient = (url) => {
  const client = createClient({ url });

  if (client.protocol !== "file") {
    return client;
  }

  const transaction = async (mode = "write") => {
    if (!["write", "read", "deferred"].includes(mode)) {
      throw new Error("Transaction mode must be write, read or deferred.");
    }

    let raw;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        // Deferred BEGIN takes no file lock. Reopen using unprepared SQL so a
        // blocked BEGIN IMMEDIATE cannot leave a failed prepared statement.
        raw = await client.transaction("deferred");
        if (mode === "write") {
          await raw.executeMultiple("ROLLBACK; BEGIN IMMEDIATE;");
        } else if (mode === "read") {
          await raw.executeMultiple("ROLLBACK; BEGIN TRANSACTION READONLY;");
        }
        break;
      } catch (error) {
        if (raw) {
          if (!raw.closed) {
            await raw.executeMultiple("ROLLBACK");
          }
          raw.close();
          raw = undefined;
        }
        if (!isDatabaseBusy(error) || attempt === maxAttempts) {
          throw error;
        }
        await waitForWriter();
      }
    }

    const finish = async (command) => {
      try {
        for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
          if (raw.closed) {
            return;
          }
          try {
            await raw.executeMultiple(command);
            return;
          } catch (error) {
            if (!isDatabaseBusy(error) || attempt === maxAttempts) {
              throw error;
            }
            await waitForWriter();
          }
        }
      } catch (error) {
        if (!raw.closed) {
          await raw.executeMultiple("ROLLBACK");
        }
        throw error;
      } finally {
        raw.close();
      }
    };

    return {
      execute: raw.execute.bind(raw),
      batch: raw.batch.bind(raw),
      executeMultiple: raw.executeMultiple.bind(raw),
      commit: () => finish("COMMIT"),
      rollback: () => finish("ROLLBACK"),
      close: () => finish("ROLLBACK"),
      get closed() { return raw.closed; }
    };
  };

  return {
    execute: client.execute.bind(client),
    executeMultiple: client.executeMultiple.bind(client),
    migrate: client.migrate.bind(client),
    sync: client.sync.bind(client),
    close: client.close.bind(client),
    reconnect: client.reconnect.bind(client),
    protocol: client.protocol,
    get closed() { return client.closed; },
    transaction,
    batch: async (statements, mode = "write") => {
      const tx = await transaction(mode);
      try {
        const result = await tx.batch(statements);
        await tx.commit();
        return result;
      } catch (error) {
        await tx.rollback();
        throw error;
      }
    }
  };
};
