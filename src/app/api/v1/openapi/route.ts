import { readFile } from "node:fs/promises";
import path from "node:path";
import { options } from "@/server/http";

export const runtime = "nodejs";
export function OPTIONS() { return options(); }

export async function GET() {
  const text = await readFile(path.join(process.cwd(), "openapi.json"), "utf8");
  return new Response(text, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
