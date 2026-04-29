import client from "./client";
import { unwrapApiResponse } from "./response";

interface UploadResponse {
  success: boolean;
  data: any;
  error?: string;
}

export const uploadAPI = {
  // Upload single file
  uploadFile: async (
    file: File,
    options?: { taskId?: string; projectId?: string }
  ): Promise<any> => {
    const formData = new FormData();
    formData.append("file", file);
    if (options?.taskId) formData.append("taskId", options.taskId);
    if (options?.projectId) formData.append("projectId", options.projectId);

    const { data } = await client.post<UploadResponse>("/api/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return unwrapApiResponse<any>(data);
  },

  // Upload multiple files
  uploadMultiple: async (
    files: File[],
    options?: { taskId?: string; projectId?: string }
  ): Promise<any[]> => {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    if (options?.taskId) formData.append("taskId", options.taskId);
    if (options?.projectId) formData.append("projectId", options.projectId);

    const { data } = await client.post<UploadResponse>(
      "/api/upload/multiple",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return unwrapApiResponse<any[]>(data, []);
  },

  // Delete file
  deleteFile: async (id: string): Promise<void> => {
    await client.delete(`/api/upload/${id}`);
  },

  // Get attachments
  getAttachments: async (options: {
    taskId?: string;
    projectId?: string;
  }): Promise<any[]> => {
    const params = new URLSearchParams();
    if (options.taskId) params.append("taskId", options.taskId);
    if (options.projectId) params.append("projectId", options.projectId);

    const { data } = await client.get<UploadResponse>(
      `/api/upload/attachments?${params.toString()}`
    );

    return unwrapApiResponse<any[]>(data, []);
  },
};
