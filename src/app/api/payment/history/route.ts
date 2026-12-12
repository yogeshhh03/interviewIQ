import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import Payment from "@/models/Payment";

export const runtime = "nodejs";

export async function GET() {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectDb();
    const payments = await Payment.find({ userId })
      .sort({ createdAt: -1 })
      .select("planId amount credits razorpayOrderId razorpayPaymentId status createdAt");

    return NextResponse.json(payments, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to load payment history: ${error}` },
      { status: 500 }
    );
  }
}
