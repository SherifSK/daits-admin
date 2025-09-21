import { NextResponse } from "next/server";
import { createPresignedUploadKey } from "@/lib/s3";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { filename, contentType } = body;
    if (!filename || !contentType) return NextResponse.json({ error: "filename & contentType required" }, { status: 400 });
    const key = `kyc/${Date.now()}_${filename}`;
    const { url, key: objectKey } = await createPresignedUploadKey(key, contentType);
    return NextResponse.json({ uploadUrl: url, objectKey });
  } catch (err) {
    console.error("presign error", err);
    return NextResponse.json({ error: "presign failed" }, { status: 500 });
  }
}