import { showAlertDialog } from "@/components/AlertDialog";

export const PATIENT_UNVERIFIED_TITLE = "Account is waiting for approval";
export const PATIENT_UNVERIFIED_MESSAGE =
  "Care features unlock after verification.";

export function promptPatientAccountPendingApproval(): void {
  showAlertDialog(PATIENT_UNVERIFIED_TITLE, PATIENT_UNVERIFIED_MESSAGE, [
    { text: "OK" },
  ]);
}

export function isPatientAccountVerified(
  user?: { isDocumentVerified?: boolean } | null,
): boolean {
  return Boolean(user?.isDocumentVerified);
}
