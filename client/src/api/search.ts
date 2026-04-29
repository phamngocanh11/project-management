import client from "./client";
import { unwrapApiResponse } from "./response";

export interface SearchResult {
  id: string;
  type: "task" | "project" | "user" | "workspace";
  title: string;
  subtitle?: string;
  url: string;
}

interface SearchResponse {
  success: boolean;
  data: SearchResult[];
  error?: string;
}

export const searchAPI = {
  // Global search across tasks, projects, workspaces, and users
  search: async (query: string): Promise<SearchResult[]> => {
    if (!query.trim()) return [];
    
    const { data } = await client.get<SearchResponse>(
      `/api/search?q=${encodeURIComponent(query)}`
    );
    return unwrapApiResponse<SearchResult[]>(data, []);
  },
};

