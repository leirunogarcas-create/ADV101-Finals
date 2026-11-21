import type { RowDataPacket } from "mysql2";
import { requireUser } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { apiError, readJson } from "@/lib/http";
import { parseDate, parseHabitFields } from "@/lib/habit-validation";

type HabitRow = RowDataPacket & {
  id: number;
  name: string;
  description: string;
  frequency: string;
  target: number;
  categoryId: number | null;
  category: string | null;
  completed: number;
  weekCount: number;
};

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const date = parseDate(url.searchParams.get("date"));
    const [habits] = await getPool().execute<HabitRow[]>(
      `SELECT h.id, h.name, h.description, h.frequency, h.target,
              h.category_id AS categoryId, c.name AS category,
              EXISTS(
                SELECT 1 FROM habit_logs today
                WHERE today.habit_id = h.id AND today.completed_on = ?
              ) AS completed,
              (
                SELECT COUNT(*) FROM habit_logs week
                WHERE week.habit_id = h.id
                  AND week.completed_on BETWEEN DATE_SUB(?, INTERVAL 6 DAY) AND ?
              ) AS weekCount
       FROM habits h
       LEFT JOIN categories c ON c.id = h.category_id
       WHERE h.user_id = ? AND h.archived_at IS NULL
       ORDER BY h.created_at DESC`,
      [date, date, date, user.id],
    );
    return Response.json({ habits });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const fields = parseHabitFields(await readJson(request));
    const [result] = await getPool().execute<import("mysql2").ResultSetHeader>(
      `INSERT INTO habits (user_id, category_id, name, description, frequency, target)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        fields.categoryId,
        fields.name,
        fields.description,
        fields.frequency,
        fields.target,
      ],
    );
    return Response.json({ id: result.insertId }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
