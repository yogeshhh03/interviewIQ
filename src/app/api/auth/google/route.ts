import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { generateAuthToken } from "@/lib/auth";
import User from "@/models/User";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { name?: string; email?: string };
    const name = body.name?.trim();
    const email = body.email?.trim();

    if (!name || !email) {
      return NextResponse.json(
        { message: "Name and email are required" },
        { status: 400 }
      );
    }

    await connectDb();

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email });
    }

    const token = generateAuthToken(user._id.toString());
    const response = NextResponse.json(user, { status: 200 });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("Google auth error:", error);
    return NextResponse.json(
      { message: `Google auth error: ${error}` },
      { status: 500 }
    );
  }
}
