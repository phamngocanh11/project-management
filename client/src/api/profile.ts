import client from "./client";
import type { User } from "../types";

export const profileAPI = {
  getProfile: async (): Promise<User> => {
    const { data } = await client.get("/profile");
    return data;
  },

  updateProfile: async (payload: Partial<User>): Promise<User> => {
    const { data } = await client.put("/profile", payload);
    return data;
  },

  uploadAvatar: async (file: File): Promise<{ avatarUrl: string }> => {
    const formData = new FormData();
    formData.append("avatar", file);
    const { data } = await client.post("/profile/avatar", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return data;
  },

  changePassword: async (
    oldPassword: string,
    newPassword: string
  ): Promise<void> => {
    await client.post("/profile/change-password", { oldPassword, newPassword });
  },
};
