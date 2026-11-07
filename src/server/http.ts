import { NextResponse } from "next/server";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: cors });
}

export function fail(error: string, status = 400) {
  return json({ error }, status);
}

export function options() {
  return new NextResponse(null, { status: 204, headers: cors });
}

export async function readJson(request: Request) {
  const text = await request.text();
  if (!text) return {};
  return JSON.parse(text) as unknown;
}
