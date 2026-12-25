import { connection } from "next/server";
import { paperBuild } from "../../../lib/paperBuild";

export async function GET() {
  await connection();
  return Response.json({ build: paperBuild() }, { headers: { "Cache-Control": "no-store" } });
}
