import apiClient from "./axiosInstance";
import type { IUser } from "@/types/user";

export const googleAuthApi = (payload: { name: string; email: string }) =>
  apiClient.post<IUser>("/api/auth/google", payload);

export const logoutApi = () =>
  apiClient.get<{ message: string }>("/api/auth/logout");
