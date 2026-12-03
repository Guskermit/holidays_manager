import { NextResponse } from "next/server";

/** Lightweight healthcheck endpoint for Docker and reverse proxies. */
export function GET() {
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
