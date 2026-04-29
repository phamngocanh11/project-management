import client from "./client";
import type { User } from "../types";

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
}

export const profileAPI = {
  getProfile: async (): Promise<User> => {
    const { data } = await client.get("/profile");
    const envelope = data as ApiEnvelope<User>;
    return envelope.data || (data as User);
  },

  updateProfile: async (payload: Partial<User>): Promise<User> => {
    const { data } = await client.put("/profile", payload);
    const envelope = data as ApiEnvelope<User>;
    return envelope.data || (data as User);
  },

  uploadAvatar: async (file: File): Promise<{ avatarUrl: string }> => {
    const formData = new FormData();
    formData.append("avatar", file);
    const { data } = await client.post("/profile/avatar", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    const payload = data as
      | { avatarUrl?: string; data?: { avatarUrl?: string } }
      | undefined;

    const avatarUrl = payload?.avatarUrl || payload?.data?.avatarUrl;
    if (!avatarUrl) {
      throw new Error("Avatar URL not found in upload response");
    }

    return { avatarUrl };
  },

  changePassword: async (
    oldPassword: string,
    newPassword: string
  ): Promise<void> => {
    await client.post("/profile/change-password", { oldPassword, newPassword });
  },
};
