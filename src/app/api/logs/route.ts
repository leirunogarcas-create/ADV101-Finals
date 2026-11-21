import type { RowDataPacket } from "mysql2";
import { requireUser } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { apiError, HttpError } from "@/lib/http";
import { parseDate } from "@/lib/habit-validation";

type LogRow = RowDataPacket & {
  completedOn: string;
  habitName: string;
  category: string | null;
};

type DayRow = RowDataPacket & { completedOn: string; count: number };

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const to = parseDate(url.searchParams.get("to"));
    const from = parseDate(url.searchParams.get("from"));

    if (from > to)
      throw new HttpError("Start date must be on or before end date.", 400);
    const span =
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86400000;
    if (span > 30)
      throw new HttpError("Date range cannot exceed 31 days.", 400);

    const [logs] = await getPool().execute<LogRow[]>(
      `SELECT DATE_FORMAT(l.completed_on, '%Y-%m-%d') AS completedOn,
              h.name AS habitName, c.name AS category
       FROM habit_logs l
       INNER JOIN habits h ON h.id = l.habit_id
       LEFT JOIN categories c ON c.id = h.category_id
       WHERE h.user_id = ? AND l.completed_on BETWEEN ? AND ?
       ORDER BY l.completed_on DESC, l.completed_at DESC`,
      [user.id, from, to],
    );
    const [days] = await getPool().execute<DayRow[]>(
      `SELECT DATE_FORMAT(l.completed_on, '%Y-%m-%d') AS completedOn,
              COUNT(*) AS count
       FROM habit_logs l
       INNER JOIN habits h ON h.id = l.habit_id
       WHERE h.user_id = ? AND l.completed_on BETWEEN ? AND ?
       GROUP BY l.completed_on ORDER BY l.completed_on`,
      [user.id, from, to],
    );

    return Response.json({ logs, days });
  } catch (error) {
    return apiError(error);
  }
}
