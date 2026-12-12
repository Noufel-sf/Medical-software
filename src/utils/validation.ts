export function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-().]/g, "");
}

/**
 * Validates Algerian mobile (05/06/07 + 8 digits) and landline (02/03/04 + 7 digits),
 * including +213 / 00213 prefixes. Empty string is valid when optional.
 */
export function validateAlgerianPhone(raw: string, required = false): string | null {
  const cleaned = normalizePhone(raw.trim());
  if (!cleaned) {
    return required ? "Le numéro de téléphone est requis." : null;
  }
  const mobileRegex = /^(?:0|\+213|00213)[567]\d{8}$/;
  const landlineRegex = /^(?:0|\+213|00213)[234]\d{7}$/;
  if (!mobileRegex.test(cleaned) && !landlineRegex.test(cleaned)) {
    return "Numéro algérien invalide (ex: 0550 12 34 56 ou 021 63 45 89).";
  }
  return null;
}

export function validateRequired(value: string, label: string, minLen = 1): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${label} est requis.`;
  if (trimmed.length < minLen) return `${label} doit contenir au moins ${minLen} caractères.`;
  return null;
}

export function validateAge(ageStr: string): string | null {
  const trimmed = ageStr.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isInteger(n) || n < 0 || n > 130) {
    return "L'âge doit être un entier entre 0 et 130.";
  }
  return null;
}

export function validateBirthDate(dateStr: string): string | null {
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return "Date de naissance invalide.";
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (d > today) return "La date de naissance ne peut pas être dans le futur.";
  return null;
}
