/** Date shortcuts: n (today), t, t+1, t-3, etc. → dd/mm/yy */
export function processDateShortcut(input: string): string {
    const trimmed = input.trim();
    if (!trimmed) return input;

    const lower = trimmed.toLowerCase();
    if (lower === 'n') {
        return formatDateDdMmYy(new Date());
    }

    const regex = /^t(?:([+-])(\d+))?$/i;
    const match = lower.match(regex);
    if (!match) return input;

    const today = new Date();
    const operation = match[1];
    const days = match[2] ? parseInt(match[2], 10) : 0;
    const targetDate = new Date(today);

    if (operation === '+') targetDate.setDate(today.getDate() + days);
    else if (operation === '-') targetDate.setDate(today.getDate() - days);

    return formatDateDdMmYy(targetDate);
}

/** Time shortcuts: n (now) → HH:mm */
export function processTimeShortcut(input: string): string {
    const lower = input.trim().toLowerCase();
    if (lower === 'n') {
        const now = new Date();
        const h = String(now.getHours()).padStart(2, '0');
        const m = String(now.getMinutes()).padStart(2, '0');
        return `${h}:${m}`;
    }
    return input;
}

function formatDateDdMmYy(d: Date): string {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
}

export function combineDateTime(date: string, time: string): string {
    const d = date.trim();
    const t = time.trim();
    if (!d && !t) return '';
    if (!d) return t;
    if (!t) return d;
    return `${d} ${t}`;
}

export function splitDateTime(value: string): { date: string; time: string } {
    if (!value?.trim()) return { date: '', time: '' };
    const parts = value.trim().split(/\s+/);
    if (parts.length >= 2) {
        return { date: parts[0], time: parts.slice(1).join(' ') };
    }
    return { date: value.trim(), time: '' };
}

export function dateTimeToMs(date: string, time: string): number {
    const combined = combineDateTime(date, time);
    if (!combined) return NaN;
    const normalized = combined.replace(/(\d{2})\/(\d{2})\/(\d{2})/, (_, dd, mm, yy) => {
        const year = parseInt(yy, 10) < 50 ? 2000 + parseInt(yy, 10) : 1900 + parseInt(yy, 10);
        return `${year}-${mm}-${dd}`;
    });
    return new Date(normalized.replace(' ', 'T')).getTime();
}
