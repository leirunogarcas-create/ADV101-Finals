import type { RowDataPacket } from "mysql2";
import { requireUser } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { apiError } from "@/lib/http";

type CategoryRow = RowDataPacket & { id: number; name: string };

export async function GET() {
  try {
    await requireUser();
    const [categories] = await getPool().query<CategoryRow[]>(
      "SELECT id, name FROM categories ORDER BY name",
    );
    return Response.json({ categories });
  } catch (error) {
    return apiError(error);
  }
}
