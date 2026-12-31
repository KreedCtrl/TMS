/**
 * Unified TMS Date & Time utilities.
 * Canonical UI & API format: dd/mm/yy and HH:mm (combined: "dd/mm/yy HH:mm").
 */

export function formatDateDdMmYy(d: Date): string {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
}

export function formatTimeHhMm(d: Date): string {
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
}

export function formatIsoToTms(raw?: string | null): string {
    if (!raw) return '';
    if (/^\d{2}\/\d{2}\/\d{2}\s+\d{2}:\d{2}$/.test(raw.trim())) {
        return raw.trim();
    }
    // Ensure naive UTC strings from SQLite parse consistently
    const normalized = raw.includes('T') && !raw.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(raw)
        ? `${raw}Z`
        : raw;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return raw;
    return `${formatDateDdMmYy(d)} ${formatTimeHhMm(d)}`;
}

/**
 * Date shortcuts & auto-normalization:
 * - n, t, t+1, t-3 -> dd/mm/yy
 * - dd.mm.yy -> dd/mm/yy
 * - ddmmyy (6 digits) -> dd/mm/yy
 */
export function processDateShortcut(input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return '';

    const lower = trimmed.toLowerCase();
    if (lower === 'n') {
        return formatDateDdMmYy(new Date());
    }

    const shortcutMatch = lower.match(/^t(?:([+-])(\d+))?$/i);
    if (shortcutMatch) {
        const targetDate = new Date();
        const op = shortcutMatch[1];
        const days = shortcutMatch[2] ? parseInt(shortcutMatch[2], 10) : 0;
        if (op === '+') targetDate.setDate(targetDate.getDate() + days);
        else if (op === '-') targetDate.setDate(targetDate.getDate() - days);
        return formatDateDdMmYy(targetDate);
    }

    // Normalize dots or dashes: dd.mm.yy -> dd/mm/yy
    const dotMatch = trimmed.match(/^(\d{1,2})[.-](\d{1,2})[.-](\d{2}|\d{4})$/);
    if (dotMatch) {
        const dd = dotMatch[1].padStart(2, '0');
        const mm = dotMatch[2].padStart(2, '0');
        const yy = dotMatch[3].slice(-2);
        return `${dd}/${mm}/${yy}`;
    }

    // Normalize 1-digit slash parts: d/m/yy -> dd/mm/yy
    const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
    if (slashMatch) {
        const dd = slashMatch[1].padStart(2, '0');
        const mm = slashMatch[2].padStart(2, '0');
        const yy = slashMatch[3].slice(-2);
        return `${dd}/${mm}/${yy}`;
    }

    // Normalize compact 6 digits: 241126 -> 24/11/26
    if (/^\d{6}$/.test(trimmed)) {
        return `${trimmed.slice(0, 2)}/${trimmed.slice(2, 4)}/${trimmed.slice(4, 6)}`;
    }

    return trimmed;
}

/**
 * Time shortcuts & auto-normalization:
 * - n -> current HH:mm
 * - 0830 -> 08:30
 * - 830 -> 08:30
 * - 8:30 -> 08:30
 */
export function processTimeShortcut(input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return '';

    const lower = trimmed.toLowerCase();
    if (lower === 'n') {
        return formatTimeHhMm(new Date());
    }

    if (/^\d{4}$/.test(trimmed)) {
        return `${trimmed.slice(0, 2)}:${trimmed.slice(2, 4)}`;
    }
    if (/^\d{3}$/.test(trimmed)) {
        return `0${trimmed.slice(0, 1)}:${trimmed.slice(1, 3)}`;
    }
    const colonMatch = trimmed.match(/^(\d{1,2}):(\d{2})$/);
    if (colonMatch) {
        return `${colonMatch[1].padStart(2, '0')}:${colonMatch[2]}`;
    }

    return trimmed;
}

export function isValidTmsDate(dateStr: string): boolean {
    const m = dateStr.trim().match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
    if (!m) return false;
    const dd = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    const yy = parseInt(m[3], 10);
    const fullYear = yy < 70 ? 2000 + yy : 1900 + yy;
    const d = new Date(fullYear, mm - 1, dd);
    return (
        d.getFullYear() === fullYear &&
        d.getMonth() === mm - 1 &&
        d.getDate() === dd
    );
}

export function isValidTmsTime(timeStr: string): boolean {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr.trim());
}

export function combineDateTime(date: string, time: string): string {
    const d = processDateShortcut(date);
    const t = processTimeShortcut(time);
    if (!d && !t) return '';
    if (!d || !t) return `${d} ${t}`.trim();
    return `${d} ${t}`;
}

export function splitDateTime(value: string): { date: string; time: string } {
    if (!value?.trim()) return { date: '', time: '' };
    const parts = value.trim().split(/\s+/);
    if (parts.length >= 2) {
        return {
            date: processDateShortcut(parts[0]),
            time: processTimeShortcut(parts[1]),
        };
    }
    return { date: processDateShortcut(value.trim()), time: '' };
}

export function parseTmsDateTime(dateStr?: string | null, timeStr?: string | null): Date | null {
    if (!dateStr?.trim()) return null;
    let dPart = dateStr.trim();
    let tPart = (timeStr ?? '').trim();

    if (!tPart && dPart.includes(' ')) {
        const split = splitDateTime(dPart);
        dPart = split.date;
        tPart = split.time;
    } else {
        dPart = processDateShortcut(dPart);
        tPart = tPart ? processTimeShortcut(tPart) : '00:00';
    }

    if (!isValidTmsDate(dPart)) return null;
    if (!tPart) tPart = '00:00';
    if (!isValidTmsTime(tPart)) return null;

    const [dd, mm, yy] = dPart.split('/').map((n) => parseInt(n, 10));
    const [hh, min] = tPart.split(':').map((n) => parseInt(n, 10));
    const fullYear = yy < 70 ? 2000 + yy : 1900 + yy;
    return new Date(fullYear, mm - 1, dd, hh, min, 0, 0);
}

export function dateTimeToMs(date?: string | null, time?: string | null): number {
    const parsed = parseTmsDateTime(date, time);
    return parsed ? parsed.getTime() : NaN;
}

export function sortableTmsMs(date?: string | null, time?: string | null, fallback = Number.MAX_SAFE_INTEGER): number {
    const ms = dateTimeToMs(date, time);
    return Number.isNaN(ms) ? fallback : ms;
}
