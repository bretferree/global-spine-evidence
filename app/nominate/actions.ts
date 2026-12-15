"use server";

import { recordNominationEmail, submitNomination } from "@/lib/data";
import { nominationEmail, sendOfficeEmail } from "@/lib/email";
import { isTooFast, validateNomination, type NominationErrors, type NominationInput } from "@/lib/nomination";

export interface NominationState {
  status: "idle" | "error" | "success";
  errors: NominationErrors;
  values: NominationInput;
  message?: string;
}

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

function minFillSeconds(): number {
  const n = Number(process.env.NOMINATION_MIN_FILL_SECONDS);
  return Number.isFinite(n) && n >= 0 ? n : 4;
}

export async function submitNominationAction(_prev: NominationState, formData: FormData): Promise<NominationState> {
  const values: NominationInput = {
    yourName: text(formData, "your_name"),
    yourEmail: text(formData, "your_email"),
    surgeonName: text(formData, "surgeon_name"),
    message: text(formData, "message"),
  };

  // Honeypot: real visitors never see this field. Pretend it worked, save nothing.
  if (text(formData, "website").trim() !== "") {
    return {
      status: "success",
      errors: {},
      values: { yourName: "", yourEmail: "", surgeonName: "", message: "" },
      message: "Thank you. Your nomination was received.",
    };
  }

  const errors = validateNomination(values);
  if (Object.keys(errors).length > 0) {
    return { status: "error", errors, values, message: "Please fix the items below." };
  }

  if (isTooFast(Number(text(formData, "rendered_at")), Date.now(), minFillSeconds())) {
    return {
      status: "error",
      errors: {},
      values,
      message: "That was very quick. Please check your answers and press the button again.",
    };
  }

  let id: string;
  try {
    id = await submitNomination({
      yourName: values.yourName.trim(),
      yourEmail: values.yourEmail.trim(),
      surgeonName: values.surgeonName.trim(),
      message: values.message.trim(),
    });
  } catch {
    return {
      status: "error",
      errors: {},
      values,
      message: "We could not save your nomination right now. Please try again in a few minutes.",
    };
  }

  // The nomination is saved. Telling the office is best effort and never changes the answer;
  // the result is recorded so the admin page shows any nomination whose email did not go out.
  const email = await sendOfficeEmail(
    nominationEmail({
      yourName: values.yourName.trim(),
      yourEmail: values.yourEmail.trim(),
      surgeonName: values.surgeonName.trim(),
      message: values.message.trim(),
    }),
  );
  await recordNominationEmail(id, email.sent ? "sent" : email.reason === "failed" ? "failed" : "not_set_up");

  return {
    status: "success",
    errors: {},
    values: { yourName: "", yourEmail: "", surgeonName: "", message: "" },
    message: "Thank you. Your nomination was received.",
  };
}
