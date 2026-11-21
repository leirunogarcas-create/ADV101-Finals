import { HttpError } from "@/lib/http";

export type HabitFields = {
  name: string;
  description: string;
  frequency: string;
  target: number;
  categoryId: number | null;
};

export function parseHabitFields(body: Record<string, unknown>): HabitFields {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const frequency = typeof body.frequency === "string" ? body.frequency : "";
  const target = Number(body.target);
  const categoryId =
    body.categoryId === null || body.categoryId === ""
      ? null
      : Number(body.categoryId);

  if (!name || name.length > 100) {
    throw new HttpError(
      "Habit name is required and must be 100 characters or fewer.",
      400,
    );
  }
  if (description.length > 500) {
    throw new HttpError("Description must be 500 characters or fewer.", 400);
  }
  if (!["Daily", "Weekly", "Custom"].includes(frequency)) {
    throw new HttpError("Choose a valid habit frequency.", 400);
  }
  if (!Number.isInteger(target) || target < 1 || target > 30) {
    throw new HttpError("Target must be a whole number between 1 and 30.", 400);
  }
  if (
    categoryId !== null &&
    (!Number.isInteger(categoryId) || categoryId < 1)
  ) {
    throw new HttpError("Choose a valid category.", 400);
  }

  return { name, description, frequency, target, categoryId };
}

export function parseHabitId(id: string): number {
  const parsed = Number(id);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new HttpError("Habit not found.", 404);
  }
  return parsed;
}

export function parseDate(value: string | null): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError("A date in YYYY-MM-DD format is required.", 400);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new HttpError("Enter a valid date.", 400);
  }
  return value;
}
