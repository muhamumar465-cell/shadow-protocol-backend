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
