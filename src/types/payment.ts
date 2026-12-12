export type PlanId = "free" | "basic" | "pro";

export interface IPricingPlan {
  id: PlanId;
  name: string;
  price: string;
  amount: number;
  credits: number;
  description: string;
  features: string[];
  default?: boolean;
  badge?: string;
}

export interface IRazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
}

export interface IRazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface IPaymentHistoryItem {
  _id: string;
  planId: string;
  amount: number;
  credits: number;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: "created" | "paid" | "failed";
  createdAt: string;
}
