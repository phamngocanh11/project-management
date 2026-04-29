import client from "./client";
import type { User } from "../types";

interface LoginResponse {
  user: User;
  token: string;
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
}

interface SignupPayload {
  userName: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export const authAPI = {
  signup: async (payload: SignupPayload): Promise<LoginResponse> => {
    const { data } = await client.post("/auth/register", payload);
    const envelope = data as ApiEnvelope<LoginResponse> & LoginResponse;
    return envelope.data || ({ user: envelope.user, token: envelope.token } as LoginResponse);
  },

  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await client.post("/auth/login", {
      userNameOrEmail: email,
      password,
    });
    const envelope = data as ApiEnvelope<LoginResponse> & LoginResponse;
    return envelope.data || ({ user: envelope.user, token: envelope.token } as LoginResponse);
  },

  forgotPassword: async (email: string): Promise<void> => {
    await client.post("/auth/forgot-password", { email });
  },

  resetPassword: async (token: string, password: string): Promise<void> => {
    await client.post("/auth/reset-password", { token, newPassword: password });
  },

  getMe: async (): Promise<User> => {
    const { data } = await client.get("/auth/me");
    const envelope = data as ApiEnvelope<User> & { user?: User };
    return envelope.data || envelope.user || (data as User);
  },

  googleAuth: async (accessToken: string): Promise<LoginResponse> => {
    const { data } = await client.post("/auth/google", { accessToken });
    const envelope = data as ApiEnvelope<LoginResponse> & LoginResponse;
    return envelope.data || ({ user: envelope.user, token: envelope.token } as LoginResponse);
  },

  searchUsers: async (query: string): Promise<User[]> => {
    const { data } = await client.get(`/auth/users/search?q=${encodeURIComponent(query)}`);
    return data.data || [];
  },
};
