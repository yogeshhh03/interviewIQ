import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose", "pdfjs-dist", "razorpay"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
