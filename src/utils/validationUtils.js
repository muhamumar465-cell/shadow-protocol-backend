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
