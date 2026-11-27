/** Espaces acceptées : `\s` couvre aussi les espaces insécables et fines insécables (format français). */
const SPACES = /\s/g;
const DECIMAL_PATTERN = /^-?(\d+\.?\d*|\.\d+)$/;

/**
 * Convertit une saisie utilisateur en nombre, en acceptant la virgule décimale française
 * (« 1,5 ») et les espaces (« 1 000 »). Retourne `null` si la saisie est vide ou invalide.
 */
export function parseDecimal(input: string): number | null {
  const normalized = input.replace(SPACES, '').replace(',', '.');
  if (!DECIMAL_PATTERN.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

const decimalFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** Affiche un nombre au format français (« 1,5 », « 1 000 »). */
export function formatDecimal(value: number): string {
  return decimalFormatter.format(value);
}
