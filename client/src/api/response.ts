export interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export const unwrapApiResponse = <T>(payload: unknown, fallback?: T): T => {
  if (payload && typeof payload === "object" && "data" in (payload as Record<string, unknown>)) {
    const envelope = payload as ApiEnvelope<T>;
    if (envelope.data !== undefined) {
      return envelope.data;
    }
  }
  if (fallback !== undefined) {
    return fallback;
  }
  return payload as T;
};

