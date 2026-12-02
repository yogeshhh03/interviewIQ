import apiClient from "./axiosInstance";
import type { IUser } from "@/types/user";

export const getCurrentUserApi = () =>
  apiClient.get<IUser>("/api/user/current-user");
