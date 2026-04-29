const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const normalizeMongoId = (value: unknown): string | null => {
  if (typeof value === "string") {
    return objectIdRegex.test(value) ? value : null;
  }

  if (!value || typeof value !== "object") return null;

  const maybeObj = value as { id?: unknown; _id?: unknown; toString?: unknown };

  const idCandidate =
    typeof maybeObj._id === "string"
      ? maybeObj._id
      : typeof maybeObj.id === "string"
        ? maybeObj.id
        : null;

  if (idCandidate && objectIdRegex.test(idCandidate)) {
    return idCandidate;
  }

  // Handles mongoose ObjectId instances (ObjectId.toString() => hex string)
  if (typeof maybeObj.toString === "function") {
    const str = (maybeObj.toString as () => string)();
    if (objectIdRegex.test(str)) return str;
  }

  return null;
};

