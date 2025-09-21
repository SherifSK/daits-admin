import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { proposeSafeTransaction } from "@/lib/safe";
import { ethers } from "ethers";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { registrationId } = body;
    if (!registrationId) return NextResponse.json({ error: "registrationId required" }, { status: 400 });

    const reg = await prisma.registration.findUnique({ where: { id: registrationId } });
    if (!reg) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (!reg.verified) return NextResponse.json({ error: "Registration not verified" }, { status: 400 });

    const whitelistAddr = process.env.WHITELIST_CONTRACT_ADDRESS!;
    const iface = new ethers.Interface([
      "function addToWhitelist(address _addr)"
    ]);
    const data = iface.encodeFunctionData("addToWhitelist", [reg.walletAddress]);

    const result = await proposeSafeTransaction(whitelistAddr, data, { title: "Whitelist address", description: `Approve registration ${registrationId}` });

    await prisma.registration.update({
      where: { id: registrationId },
      data: { txHash: result.safeTxHash, status: "approved" },
    });

    return NextResponse.json({ success: true, safeTxHash: result.safeTxHash });
  } catch (err) {
    console.error("approve error", err);
    return NextResponse.json({ error: "approve failed" }, { status: 500 });
  }
}