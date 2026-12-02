import type { IPricingPlan } from "@/types/payment";

export const PRICING_PLANS: IPricingPlan[] = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    amount: 0,
    credits: 100,
    description: "Perfect for beginners starting interview preparation.",
    features: [
      "100 AI Interview Credits",
      "Basic Performance Report",
      "Voice Interview Access",
      "Limited History Tracking",
    ],
    default: true,
  },
  {
    id: "basic",
    name: "Starter Pack",
    price: "₹100",
    amount: 100,
    credits: 150,
    description: "Great for focused practice and skill improvement.",
    features: [
      "150 AI Interview Credits",
      "Detailed Feedback",
      "Performance Analytics",
      "Full Interview History",
    ],
  },
  {
    id: "pro",
    name: "Pro Pack",
    price: "₹500",
    amount: 500,
    credits: 650,
    description: "Best value for serious job preparation.",
    features: [
      "650 AI Interview Credits",
      "Advanced AI Feedback",
      "Skill Trend Analysis",
      "Priority AI Processing",
    ],
    badge: "Best Value",
  },
];

export function getPaidPlanById(planId: string): IPricingPlan | undefined {
  return PRICING_PLANS.find((plan) => plan.id === planId && plan.amount > 0);
}
