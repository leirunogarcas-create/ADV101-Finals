import type { RowDataPacket } from "mysql2";
import { requireUser } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { apiError, HttpError, readJson } from "@/lib/http";
import {
  parseDate,
  parseHabitFields,
  parseHabitId,
} from "@/lib/habit-validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const habitId = parseHabitId(id);
    const fields = parseHabitFields(await readJson(request));
    const [result] = await getPool().execute<import("mysql2").ResultSetHeader>(
      `UPDATE habits
       SET category_id = ?, name = ?, description = ?, frequency = ?, target = ?
       WHERE id = ? AND user_id = ? AND archived_at IS NULL`,
      [
        fields.categoryId,
        fields.name,
        fields.description,
        fields.frequency,
        fields.target,
        habitId,
        user.id,
      ],
    );
    if (result.affectedRows === 0) throw new HttpError("Habit not found.", 404);
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const [result] = await getPool().execute<import("mysql2").ResultSetHeader>(
      "DELETE FROM habits WHERE id = ? AND user_id = ?",
      [parseHabitId(id), user.id],
    );
    if (result.affectedRows === 0) throw new HttpError("Habit not found.", 404);
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const habitId = parseHabitId(id);
    const body = await readJson(request);
    const date = parseDate(
      typeof body.completedOn === "string" ? body.completedOn : null,
    );
    const completed = body.completed === true;

    if (completed) {
      const [result] = await getPool().execute<
        import("mysql2").ResultSetHeader
      >(
        `INSERT INTO habit_logs (habit_id, completed_on)
         SELECT id, ? FROM habits WHERE id = ? AND user_id = ? AND archived_at IS NULL
         ON DUPLICATE KEY UPDATE completed_at = CURRENT_TIMESTAMP`,
        [date, habitId, user.id],
      );
      if (result.affectedRows === 0) {
        const [rows] = await getPool().execute<
          Array<RowDataPacket & { id: number }>
        >(
          "SELECT id FROM habits WHERE id = ? AND user_id = ? AND archived_at IS NULL",
          [habitId, user.id],
        );
        if (!rows.length) throw new HttpError("Habit not found.", 404);
      }
    } else {
      const [result] = await getPool().execute<
        import("mysql2").ResultSetHeader
      >(
        `DELETE FROM habit_logs
         WHERE habit_id = ? AND completed_on = ?
           AND habit_id IN (SELECT id FROM habits WHERE user_id = ?)`,
        [habitId, date, user.id],
      );
      if (result.affectedRows === 0) {
        const [rows] = await getPool().execute<
          Array<RowDataPacket & { id: number }>
        >(
          "SELECT id FROM habits WHERE id = ? AND user_id = ? AND archived_at IS NULL",
          [habitId, user.id],
        );
        if (!rows.length) throw new HttpError("Habit not found.", 404);
      }
    }

    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
