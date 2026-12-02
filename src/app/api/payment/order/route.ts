import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { getPaidPlanById } from "@/lib/plans";
import { getRazorpay } from "@/lib/razorpay";
import Payment from "@/models/Payment";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { planId } = (await req.json()) as { planId?: string };
    const plan = planId ? getPaidPlanById(planId) : undefined;

    if (!plan) {
      return NextResponse.json(
        { message: "Invalid plan selected" },
        { status: 400 }
      );
    }

    await connectDb();
    const razorpay = getRazorpay();

    const order = await razorpay.orders.create({
      amount: plan.amount * 100,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    await Payment.create({
      userId,
      planId: plan.id,
      amount: plan.amount,
      credits: plan.credits,
      razorpayOrderId: order.id,
      status: "created",
    });

    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to create Razorpay order: ${error}` },
      { status: 500 }
    );
  }
}
