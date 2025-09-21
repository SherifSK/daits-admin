import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyEIP712 } from "@/lib/eip712";
import { z } from "zod";

const payloadSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  investorType: z.string(),
  dob: z.string().optional(),
  idDocumentUrl: z.string().optional(),
  sourceOfFunds: z.string().optional(),
  companyName: z.string().optional(),
  registrationDocsUrl: z.string().optional(),
  signatoryIdUrl: z.string().optional(),
  ownershipUrl: z.string().optional(),
  walletAddress: z.string(),
  signature: z.string(),
  domain: z.any(),
  types: z.any(),
  value: z.any(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = payloadSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.format() }, { status: 400 });
    const payload = parsed.data;

    const nonce = payload.value?.nonce;
    if (!nonce) return NextResponse.json({ error: "Missing nonce in signed value" }, { status: 400 });

    // validate nonce record
    const dbNonce = await prisma.nonce.findUnique({ where: { nonce } });
    if (!dbNonce) return NextResponse.json({ error: "Invalid nonce" }, { status: 400 });
    if (dbNonce.used) return NextResponse.json({ error: "Nonce already used" }, { status: 400 });
    if (new Date() > dbNonce.expiresAt) return NextResponse.json({ error: "Nonce expired" }, { status: 400 });

    // timestamp check (optional)
    const ts = payload.value?.timestamp;
    if (typeof ts === "number") {
      const now = Math.floor(Date.now() / 1000);
      if (Math.abs(now - ts) > 600) return NextResponse.json({ error: "Signature timestamp outside allowed window" }, { status: 400 });
    }

    // verify signature
    const recovered = verifyEIP712(payload.domain, payload.types, payload.value, payload.signature);
    if (recovered.toLowerCase() !== payload.walletAddress.toLowerCase()) {
      return NextResponse.json({ error: "Signature does not match wallet address" }, { status: 400 });
    }

    // mark nonce used
    await prisma.nonce.update({ where: { id: dbNonce.id }, data: { used: true } });

    // save registration
    const rec = await prisma.registration.create({
      data: {
        name: payload.name,
        email: payload.email,
        investorType: payload.investorType,
        dob: payload.dob ?? null,
        idDocumentUrl: payload.idDocumentUrl ?? null,
        sourceOfFunds: payload.sourceOfFunds ?? null,
        companyName: payload.companyName ?? null,
        registrationDocsUrl: payload.registrationDocsUrl ?? null,
        signatoryIdUrl: payload.signatoryIdUrl ?? null,
        ownershipUrl: payload.ownershipUrl ?? null,
        walletAddress: payload.walletAddress,
        signature: payload.signature,
        domainJson: payload.domain,
        typesJson: payload.types,
        valueJson: payload.value,
        verified: true,
        status: "pending",
      },
    });

    return NextResponse.json({ success: true, registrationId: rec.id });
  } catch (err) {
    console.error("register error", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}