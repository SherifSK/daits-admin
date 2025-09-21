import { NextResponse } from "next/server";
import prisma from "@/lib/db";

function cryptoRandomHex(bytes = 32) {
  return [...Array(bytes)]
    .map(() => Math.floor(Math.random() * 256).toString(16).padStart(2, "0"))
    .join("");
}

export async function GET() {
  const raw = cryptoRandomHex(32);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  const record = await prisma.nonce.create({
    data: {
      nonce: raw,
      expiresAt,
    },
  });
  return NextResponse.json({ nonce: raw, expiresAt: record.expiresAt });
}