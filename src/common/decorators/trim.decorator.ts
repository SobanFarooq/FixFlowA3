import { Transform } from 'class-transformer';

/**
 * Trim a string field before validation runs.
 * Whitespace-only input therefore becomes '' and fails @IsNotEmpty().
 * NEVER apply this to password fields.
 */
export function Trim(): PropertyDecorator {
  return Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
}

/**
 * Trim and lowercase an email field so uniqueness is case-insensitive.
 */
export function NormalizeEmail(): PropertyDecorator {
  return Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));
}
