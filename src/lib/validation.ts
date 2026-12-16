export function isNonEmpty(value: FormDataEntryValue | null, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: FormDataEntryValue | null): value is string {
  return typeof value === "string" && value.length <= 200 && EMAIL_RE.test(value.trim());
}

const PHONE_RE = /^[0-9+()\-\s]{7,20}$/;

export function isValidPhone(value: FormDataEntryValue | null): value is string {
  return typeof value === "string" && PHONE_RE.test(value.trim());
}
