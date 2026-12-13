export const isDatabaseBusy = (error) => {
  let current = error;

  while (current) {
    const code = current.code;
    if (typeof code === "string" && (
      code.startsWith("SQLITE_BUSY") || code.startsWith("SQLITE_LOCKED") || code === "TRANSACTION_ACTIVE"
    )) {
      return true;
    }
    current = current.cause;
  }

  return false;
};

export const handleDatabaseError = (error, res, message) => {
  if (isDatabaseBusy(error)) {
    return res.set("Retry-After", "1").status(503).json({
      error: "Database is busy. Please try again."
    });
  }

  console.error(error);
  return res.status(500).json({ error: message });
};
