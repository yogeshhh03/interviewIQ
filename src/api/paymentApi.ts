import apiClient from "./axiosInstance";
import type {
  IPaymentHistoryItem,
  IRazorpayHandlerResponse,
  IRazorpayOrderResponse,
  PlanId,
} from "@/types/payment";
import type { IUser } from "@/types/user";

export const createOrderApi = (payload: { planId: PlanId }) =>
  apiClient.post<IRazorpayOrderResponse>("/api/payment/order", payload);

export const verifyPaymentApi = (payload: IRazorpayHandlerResponse) =>
  apiClient.post<{ success: boolean; message: string; user: IUser }>(
    "/api/payment/verify",
    payload
  );

export const getPaymentHistoryApi = () =>
  apiClient.get<IPaymentHistoryItem[]>("/api/payment/history");
