import type { UserFormValues } from "./types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Parse and validate user fields submitted via FormData.
 */
export function validateUserFormData(formData: FormData): ValidationResult<UserFormValues> {
  const rawName = formData.get("name");
  const rawEmail = formData.get("email");
  const rawAge = formData.get("age");

  const name = typeof rawName === "string" ? rawName.trim() : "";
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const ageStr = typeof rawAge === "string" ? rawAge.trim() : "";

  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Name must be between 2 and 100 characters." };
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  if (!/^\d+$/.test(ageStr)) {
    return { ok: false, error: "Age must be a whole number between 1 and 150." };
  }

  const age = Number.parseInt(ageStr, 10);
  if (!Number.isSafeInteger(age) || age < 1 || age > 150) {
    return { ok: false, error: "Age must be between 1 and 150." };
  }

  return { ok: true, data: { name, email, age } };
}

/**
 * Parse a route `:id` parameter as a positive integer.
 */
export function parseUserId(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number.parseInt(rawId, 10);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/**
 * Map known PostgreSQL constraint errors to clean HTTP status/messages.
 */
export function mapDatabaseError(err: unknown): { status: number; message: string } {
  const pgCode = (err as { code?: string } | null)?.code;
  if (pgCode === "23505") {
    return { status: 409, message: "A user with this email address already exists." };
  }
  if (pgCode === "23514") {
    return { status: 400, message: "Submitted values violate database constraints (age must be >= 1)." };
  }
  return { status: 500, message: "Database operation failed. Please try again." };
}
