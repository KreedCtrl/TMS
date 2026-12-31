import type { StopItem } from '../components/StopsTab';
import { MAX_LDM } from './cargoRules';
import {
    isValidTmsDate,
    isValidTmsTime,
    parseTmsDateTime,
    processDateShortcut,
    processTimeShortcut,
} from './scheduleShortcuts';

export type OrderTab = 'stops' | 'general' | 'rating';

export interface OrderIssue {
    /** Cheia câmpului: identică cu atributul data-field al controlului. */
    field: string;
    message: string;
    /** Tabul în care se află câmpul; lipsește pentru antet, care e mereu vizibil. */
    tab?: OrderTab;
    stopId?: number;
}

export type IssueMap = Record<string, string>;

interface OrderFormHeader {
    refNumber?: string;
    customer?: string;
    dispatcher?: string;
    isHold?: boolean;
    holdReason?: string;
    weight?: number;
    pallets?: number;
    ldm?: number;
    cases?: number;
    rate?: number;
    rateUnits?: number;
}

export const stopField = (stopId: number, field: string) => `stop.${stopId}.${field}`;

export const toIssueMap = (issues: OrderIssue[]): IssueMap =>
    // Primul mesaj al unui câmp are prioritate.
    issues.reduceRight<IssueMap>((map, issue) => ({ ...map, [issue.field]: issue.message }), {});

/** Întoarce toate problemele care opresc salvarea, în ordinea în care apar pe ecran. */
export function validateOrder(header: OrderFormHeader, stops: StopItem[]): OrderIssue[] {
    const issues: OrderIssue[] = [];

    if (!header.refNumber?.trim()) issues.push({ field: 'refNumber', message: 'Enter the customer reference.' });
    if (!header.dispatcher?.trim()) issues.push({ field: 'dispatcher', message: 'Select a dispatcher.' });
    if (!header.customer?.trim()) issues.push({ field: 'customer', message: 'Select a customer.' });
    if (header.isHold && !header.holdReason?.trim()) {
        issues.push({ field: 'holdReason', message: 'Enter the hold reason.' });
    }

    issues.push(...validateStops(stops));

    const amounts: [keyof OrderFormHeader, OrderTab][] = [
        ['weight', 'general'],
        ['pallets', 'general'],
        ['ldm', 'general'],
        ['cases', 'general'],
        ['rate', 'rating'],
        ['rateUnits', 'rating'],
    ];
    for (const [field, tab] of amounts) {
        if (Number(header[field]) < 0) issues.push({ field, tab, message: 'Cannot be negative.' });
    }
    if (Number(header.ldm) > MAX_LDM) {
        issues.push({ field: 'ldm', tab: 'general', message: `Maximum ${MAX_LDM} m (one semi-trailer).` });
    }
    return issues;
}

function validateStops(stops: StopItem[]): OrderIssue[] {
    const issues: OrderIssue[] = [];
    const add = (stop: StopItem | undefined, field: string, message: string) =>
        issues.push({ field: stopField(stop?.id ?? 0, field), message, tab: 'stops', stopId: stop?.id });

    if (stops.length < 2) {
        add(stops[0], 'type', 'An order needs at least one pickup (PU) and one delivery (DEL).');
        return issues;
    }

    let previousStart: Date | null = null;
    stops.forEach((stop, index) => {
        const type = String(stop.type).toUpperCase();
        if (index === 0 && type !== 'PU') add(stop, 'type', 'The first stop must be a pickup (PU).');
        if (index === stops.length - 1 && type !== 'DEL') {
            add(stop, 'type', 'The last stop must be a delivery (DEL).');
        }

        if (!stop.country?.trim()) add(stop, 'country', 'Select a country.');
        if (!stop.zip?.trim()) add(stop, 'zip', 'Enter the code.');
        if (!stop.city?.trim()) add(stop, 'city', 'Enter the city.');
        if (!stop.address?.trim()) add(stop, 'address', 'Enter street and number.');

        const dateFrom = processDateShortcut(stop.dateFrom || '');
        const timeFrom = processTimeShortcut(stop.timeFrom || '');
        const fromOk = isValidTmsDate(dateFrom) && isValidTmsTime(timeFrom);
        if (!isValidTmsDate(dateFrom)) add(stop, 'dateFrom', 'Use dd/mm/yy, n or t+1.');
        if (!isValidTmsTime(timeFrom)) add(stop, 'timeFrom', 'Use HH:mm or n.');

        const start = fromOk ? parseTmsDateTime(dateFrom, timeFrom) : null;
        let end = start;
        if (stop.dateTill?.trim() || stop.timeTill?.trim()) {
            const dateTill = processDateShortcut(stop.dateTill?.trim() ? stop.dateTill : dateFrom);
            const timeTill = processTimeShortcut(stop.timeTill?.trim() ? stop.timeTill : '23:59');
            if (stop.dateTill?.trim() && !isValidTmsDate(dateTill)) add(stop, 'dateTill', 'Use dd/mm/yy, n or t+1.');
            if (!isValidTmsTime(timeTill)) add(stop, 'timeTill', 'Use HH:mm or n.');
            end = isValidTmsDate(dateTill) && isValidTmsTime(timeTill) ? parseTmsDateTime(dateTill, timeTill) : null;
            if (start && end && start > end) add(stop, 'dateTill', 'Ends before it starts.');
        }

        if (previousStart && end && end < previousStart && !(start && start > end)) {
            add(stop, 'dateFrom', `This window ends before stop #${index} starts.`);
        }
        if (start) previousStart = start;
    });
    return issues;
}
