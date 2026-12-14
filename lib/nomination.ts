// Nomination form validation (server and tests).

export interface NominationInput {
  yourName: string;
  yourEmail: string;
  surgeonName: string;
  message: string;
}

export type NominationField = keyof NominationInput;
export type NominationErrors = Partial<Record<NominationField, string>>;

export const NOMINATION_LIMITS = { name: 120, email: 200, surgeon: 200, message: 2000 } as const;
export const MIN_FILL_SECONDS = 4;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateNomination(input: NominationInput): NominationErrors {
  const errors: NominationErrors = {};
  const name = input.yourName.trim();
  const email = input.yourEmail.trim();
  const surgeon = input.surgeonName.trim();
  const message = input.message.trim();

  if (!name) errors.yourName = "Enter your name.";
  else if (name.length > NOMINATION_LIMITS.name) errors.yourName = `Use ${NOMINATION_LIMITS.name} characters or fewer for your name.`;

  if (!email) errors.yourEmail = "Enter your email address.";
  else if (!EMAIL_RE.test(email) || email.length > NOMINATION_LIMITS.email)
    errors.yourEmail = "Enter a valid email address, such as name@example.com.";

  if (!surgeon) errors.surgeonName = "Enter the surgeon's name and city.";
  else if (surgeon.length > NOMINATION_LIMITS.surgeon)
    errors.surgeonName = `Use ${NOMINATION_LIMITS.surgeon} characters or fewer.`;

  if (!message) errors.message = "Tell us why you are nominating this surgeon.";
  else if (message.length > NOMINATION_LIMITS.message)
    errors.message = `Use ${NOMINATION_LIMITS.message} characters or fewer.`;

  return errors;
}

export function isTooFast(renderedAtMs: number, nowMs: number, minSeconds = MIN_FILL_SECONDS): boolean {
  if (!Number.isFinite(renderedAtMs) || renderedAtMs <= 0) return true;
  return nowMs - renderedAtMs < minSeconds * 1000;
}
