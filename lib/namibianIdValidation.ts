/**
 * Validates a Namibian National ID number according to the Namibian NPRS format:
 * - Exactly 11 numeric digits: YYMMDDSSSSS
 * - Digits 1-6 (YYMMDD): Valid calendar date of birth (month 01-12, valid day for month)
 * - Digits 7-11 (SSSSS): 5-digit sequence/registration number (cannot be 00000)
 * - When a dateOfBirth is provided, YYMMDD must match the user's date of birth
 */
export function validateNamibianNationalId(
  rawId: string | null | undefined,
  dateOfBirth?: Date | string | null,
): { valid: boolean; error?: string } {
  const id = String(rawId || "").trim();

  if (!id) {
    return { valid: false, error: "National ID is required" };
  }

  if (!/^\d{11}$/.test(id)) {
    return {
      valid: false,
      error: "Namibian National ID must be exactly 11 digits (YYMMDDXXXXX)",
    };
  }

  const yy = Number(id.slice(0, 2));
  const mm = Number(id.slice(2, 4));
  const dd = Number(id.slice(4, 6));
  const sequence = id.slice(6, 11);

  if (mm < 1 || mm > 12) {
    return {
      valid: false,
      error: "Invalid Namibian National ID: birth month (digits 3-4) must be 01-12",
    };
  }

  // Determine full year to validate calendar day (including leap years)
  const currentTwoDigitYear = new Date().getFullYear() % 100;
  const fullYear = yy <= currentTwoDigitYear ? 2000 + yy : 1900 + yy;
  const maxDayInMonth = new Date(fullYear, mm, 0).getDate();

  if (dd < 1 || dd > maxDayInMonth) {
    return {
      valid: false,
      error: "Invalid Namibian National ID: birth day (digits 5-6) is not a valid calendar date",
    };
  }

  if (sequence === "00000") {
    return {
      valid: false,
      error: "Invalid Namibian National ID: last 5 digits cannot be all zeros",
    };
  }

  if (dateOfBirth) {
    const dob = dateOfBirth instanceof Date ? dateOfBirth : new Date(dateOfBirth);
    if (!Number.isNaN(dob.getTime())) {
      const dobYY = String(dob.getFullYear()).slice(-2);
      const dobMM = String(dob.getMonth() + 1).padStart(2, "0");
      const dobDD = String(dob.getDate()).padStart(2, "0");
      const expectedPrefix = `${dobYY}${dobMM}${dobDD}`;
      if (id.slice(0, 6) !== expectedPrefix) {
        return {
          valid: false,
          error: `Namibian National ID must start with your date of birth (${expectedPrefix})`,
        };
      }
    }
  }

  return { valid: true };
}
