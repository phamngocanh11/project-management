import client from "./client";
import type { User } from "../types";

interface LoginResponse {
  user: User;
  token: string;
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
    return data;
  },

  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await client.post("/auth/login", {
      userNameOrEmail: email,
      password,
    });
    return data;
  },

  verifyEmail: async (token: string): Promise<void> => {
    await client.post("/auth/verify-email", { token });
  },

  forgotPassword: async (email: string): Promise<void> => {
    await client.post("/auth/forgot-password", { email });
  },

  resetPassword: async (token: string, password: string): Promise<void> => {
    await client.post("/auth/reset-password", { token, newPassword: password });
  },

  getMe: async (): Promise<User> => {
    const { data } = await client.get("/auth/me");
    return data.user || data;
  },

  googleAuth: async (accessToken: string): Promise<LoginResponse> => {
    const { data } = await client.post("/auth/google", { accessToken });
    return data;
  },

  searchUsers: async (query: string): Promise<User[]> => {
    const { data } = await client.get(`/auth/users/search?q=${encodeURIComponent(query)}`);
    return data.data || [];
  },
};
