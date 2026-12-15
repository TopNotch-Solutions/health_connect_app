export const NO_CONSULTATION_CREDITS_TITLE = "No Consultation Credits";

export const NO_CONSULTATION_CREDITS_MESSAGE =
  "You have no remaining consultation credits. Go to Account and purchase a consultation package to continue accepting patient requests.";

export function hasConsultationCredits(
  consultations?: number | null,
): boolean {
  return Number(consultations || 0) > 0;
}

export function isNoConsultationCreditsError(error: unknown): boolean {
  const anyErr = error as any;
  const code = String(
    anyErr?.response?.data?.code || anyErr?.code || "",
  ).toUpperCase();
  if (
    code.includes("NO_CREDIT") ||
    code.includes("NO_CONSULTATION") ||
    code.includes("INSUFFICIENT_CREDIT") ||
    code.includes("CONSULTATION_CREDIT")
  ) {
    return true;
  }

  const message = String(
    anyErr?.response?.data?.message ||
      anyErr?.response?.data?.error ||
      anyErr?.message ||
      "",
  ).toLowerCase();

  return (
    message.includes("no remaining consultation") ||
    message.includes("consultation credit") ||
    message.includes("consultation package") ||
    message.includes("insufficient consultation") ||
    message.includes("no consultation left") ||
    message.includes("out of consultations") ||
    message.includes("purchase a consultation")
  );
}
