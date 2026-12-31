/** Lungimea utilă a unei semiremorci standard, în metri liniari. */
export const MAX_LDM = 13.6;

export function isTemperatureControlled(equipment?: string | null, freight?: string | null): boolean {
    const eq = String(equipment || '').trim().toLowerCase();
    const ft = String(freight || '').trim().toLowerCase();
    return (
        eq === 'r' ||
        eq.includes('reefer') ||
        eq.includes('frigo') ||
        ft.includes('reefer') ||
        ft.includes('refriger') ||
        ft.includes('frozen') ||
        ft === 'produce'
    );
}

/** Câmp golit înseamnă valoare necompletată, nu 0. */
export function parseOptionalNumber(raw: string): number | null {
    const value = parseFloat(raw);
    return Number.isNaN(value) ? null : value;
}
