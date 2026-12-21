import axios, { type AxiosRequestConfig } from "axios";

export const DEFAULT_CLOUD_BASE_URL = "https://tbib-clinic-backend.vercel.app";
const CLOUD_URL_KEY = "tbib_cloud_base_url";

export function getCloudBaseUrl(): string {
  try {
    const saved = localStorage.getItem(CLOUD_URL_KEY)?.trim();
    return saved ? saved.replace(/\/+$/, "") : DEFAULT_CLOUD_BASE_URL;
  } catch {
    return DEFAULT_CLOUD_BASE_URL;
  }
}

export function setCloudBaseUrl(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, "");
    if (cleaned) {
      localStorage.setItem(CLOUD_URL_KEY, cleaned);
    } else {
      localStorage.removeItem(CLOUD_URL_KEY);
    }
  } catch {
    // ignore
  }
}

export const cloudClient = axios.create({
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

cloudClient.interceptors.request.use((config) => {
  config.baseURL = getCloudBaseUrl();
  return config;
});

export async function cloudRequest<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const res = await cloudClient.request<T>(config);
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const data = err.response?.data as { message?: string | string[] } | undefined;
      if (typeof data?.message === "string") {
        throw new Error(data.message);
      }
      if (Array.isArray(data?.message)) {
        throw new Error(data.message.join(", "));
      }
      const status = err.response?.status;
      const statusText = err.response?.statusText;
      throw new Error(
        status ? `HTTP ${status} ${statusText ?? ""}`.trim() : err.message
      );
    }
    throw err;
  }
}
