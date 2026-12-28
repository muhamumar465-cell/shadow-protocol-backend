// Input validation

export const parseInteger = (value, minimum) => {
  if (typeof value !== "string") {
    return null;
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < minimum || String(number) !== value) {
    return null;
  }

  return number;
};

// Sorting

export const userSummarySortFields = [
    "credits",
    "gadgets",
    "level",
    "achievements"
];
