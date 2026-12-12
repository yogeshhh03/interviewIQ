import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import Payment from "@/models/Payment";
import User from "@/models/User";

export const runtime = "nodejs";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

export async function POST(req: NextRequest) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json(
        { message: "Webhook secret is not configured." },
        { status: 500 }
      );
    }

    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json(
        { message: "Missing Razorpay signature header." },
        { status: 400 }
      );
    }

    const rawBody = await req.text();
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (expectedSignature !== signature) {
      return NextResponse.json(
        { message: "Invalid webhook signature." },
        { status: 400 }
      );
    }

    const eventData = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const event = eventData.event;

    if (event !== "payment.captured" && event !== "order.paid") {
      return NextResponse.json({ received: true, ignored: true });
    }

    const paymentEntity = eventData.payload?.payment?.entity;
    const orderId =
      paymentEntity?.order_id || eventData.payload?.order?.entity?.id;
    const paymentId = paymentEntity?.id;

    if (!orderId) {
      return NextResponse.json(
        { message: "Order ID missing in webhook payload." },
        { status: 400 }
      );
    }

    await connectDb();
    const updatedPayment = await Payment.findOneAndUpdate(
      { razorpayOrderId: orderId, status: { $ne: "paid" } },
      {
        $set: {
          status: "paid",
          ...(paymentId ? { razorpayPaymentId: paymentId } : {}),
        },
      },
      { new: true }
    );

    if (!updatedPayment) {
      return NextResponse.json({ received: true, alreadyProcessed: true });
    }

    await User.findByIdAndUpdate(updatedPayment.userId, {
      $inc: { credits: updatedPayment.credits },
    });

    return NextResponse.json({ received: true, credited: true });
  } catch (error) {
    return NextResponse.json(
      { message: `Webhook error: ${error}` },
      { status: 500 }
    );
  }
}
