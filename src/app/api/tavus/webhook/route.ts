import { NextRequest, NextResponse } from "next/server";

// Minimal Tavus webhook receiver.
// Tavus uses `callback_url` during/after conversation creation; returning 2xx
// prevents Tavus from treating the webhook as invalid.
export async function POST(request: NextRequest) {
  try {
    const payload = await request.json().catch(() => null);
    console.log("Tavus webhook received:", payload);
  } catch (e) {
    console.log("Tavus webhook received (non-JSON):", e);
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}

