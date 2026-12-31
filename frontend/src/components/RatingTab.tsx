import { useMemo } from 'react';
import { Plus, Trash2, History, Route } from 'lucide-react';
import type { OrderLogItem } from '../services/api';
import { FieldError } from './ui/Field';
import type { IssueMap } from '../utils/orderValidation';
import { formatIsoToTms } from '../utils/scheduleShortcuts';

export type RatingLineRow = { id: number; type?: string; description: string; amount: number };

export type RatingChargesData = {
    additions: RatingLineRow[];
    deductions: RatingLineRow[];
};

const ADDITION_TYPES = [
    'Waiting Time / Demurrage',
    'Extra Stop',
    'Road Toll / Maut',
    'Pallet Exchange',
    'Cancellation / Truck Not Used',
    'Customs Clearance',
    'Weekend / Express Surcharge',
    'Other',
];

const DEDUCTION_TYPES = [
    'Fuel / Toll Advance',
    'Ferry / Tunnel Ticket',
    'Secure Parking',
    'Cargo Claim Deduction',
    'Other',
];

const emptyRow = (defaultType = 'Other'): RatingLineRow => ({
    id: Date.now() + Math.random(),
    type: defaultType,
    description: '',
    amount: 0,
});

export function defaultRatingCharges(): RatingChargesData {
    return {
        additions: [emptyRow(ADDITION_TYPES[0])],
        deductions: [emptyRow(DEDUCTION_TYPES[0])],
    };
}

export function parseRatingCharges(raw: unknown): RatingChargesData {
    if (!raw) return defaultRatingCharges();
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (parsed && typeof parsed === 'object') {
            const mapRows = (arr: unknown, fallbackType: string): RatingLineRow[] => {
                if (!Array.isArray(arr) || arr.length === 0) return [emptyRow(fallbackType)];
                return arr.map((row: any, i: number) => ({
                    id: row.id ?? Date.now() + i,
                    type: row.type ?? fallbackType,
                    description: row.description ?? '',
                    amount: Number(row.amount) || 0,
                }));
            };
            return {
                additions: mapRows((parsed as any).additions, ADDITION_TYPES[0]),
                deductions: mapRows((parsed as any).deductions, DEDUCTION_TYPES[0]),
            };
        }
        return defaultRatingCharges();
    } catch {
        return defaultRatingCharges();
    }
}

export function serializeRatingCharges(data: RatingChargesData): string {
    return JSON.stringify(data);
}

interface RatingTabProps {
    mode: string;
    data: any;
    totalRouteKm: number;
    issues: IssueMap;
    updateData: (field: string, value: any) => void;
    ratingCharges: RatingChargesData;
    setRatingCharges: (data: RatingChargesData) => void;
    orderLogs?: OrderLogItem[];
}

function ChargeTable({
    title,
    subtitle,
    typeOptions,
    rows,
    isEditing,
    onAdd,
    onUpdate,
    onDelete,
    accentClass,
}: {
    title: string;
    subtitle: string;
    typeOptions: string[];
    rows: RatingLineRow[];
    isEditing: boolean;
    onAdd: () => void;
    onUpdate: (id: number, patch: Partial<RatingLineRow>) => void;
    onDelete: (id: number) => void;
    accentClass: string;
}) {
    const cellInput =
        'h-8 px-2 border border-gray-300 bg-white rounded text-xs font-semibold text-slate-900 focus:border-blue-600 outline-none disabled:bg-gray-100 disabled:text-gray-500 w-full';

    const total = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    return (
        <div className="bg-white border border-gray-300 rounded-lg p-4 flex flex-col gap-3 shadow-sm">
            <div className="flex justify-between items-center">
                <div>
                    <h4 className="text-sm font-bold text-slate-800">{title}</h4>
                    <p className="text-[11px] text-slate-500">{subtitle}</p>
                </div>
                <button
                    type="button"
                    disabled={!isEditing}
                    onClick={onAdd}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-md text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 disabled:opacity-45"
                >
                    <Plus size={13} /> Add Line
                </button>
            </div>

            <div className="border border-gray-200 rounded-md overflow-hidden">
                <table className="w-full text-xs">
                    <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-200">
                        <tr>
                            <th className="px-2.5 py-2 text-left border-r w-44">Category</th>
                            <th className="px-2.5 py-2 text-left border-r">Description / Note</th>
                            <th className="px-2.5 py-2 text-right w-28 border-r">Amount (€)</th>
                            <th className="w-9" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {rows.map((row) => (
                            <tr key={row.id}>
                                <td className="p-1.5 border-r">
                                    <select
                                        disabled={!isEditing}
                                        value={row.type || typeOptions[0]}
                                        onChange={(e) => onUpdate(row.id, { type: e.target.value })}
                                        className={cellInput}
                                    >
                                        {typeOptions.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="p-1.5 border-r">
                                    <input
                                        disabled={!isEditing}
                                        type="text"
                                        placeholder="Optional details..."
                                        value={row.description}
                                        onChange={(e) => onUpdate(row.id, { description: e.target.value })}
                                        className={cellInput}
                                    />
                                </td>
                                <td className="p-1.5 border-r">
                                    <input
                                        disabled={!isEditing}
                                        type="number"
                                        step="0.01"
                                        value={row.amount}
                                        onChange={(e) => onUpdate(row.id, { amount: Number(e.target.value) || 0 })}
                                        className={`${cellInput} text-right font-mono ${accentClass}`}
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        disabled={!isEditing}
                                        onClick={() => onDelete(row.id)}
                                        className="p-1 text-gray-400 hover:text-red-600 rounded disabled:opacity-30"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex justify-end items-center gap-2 pt-1 text-xs">
                <span className="font-bold text-slate-500 uppercase">Subtotal:</span>
                <span className={`font-mono font-extrabold text-sm ${accentClass}`}>€{total.toFixed(2)}</span>
            </div>
        </div>
    );
}

export function RatingTab({
    mode,
    data,
    totalRouteKm,
    issues,
    updateData,
    ratingCharges,
    setRatingCharges,
    orderLogs = [],
}: RatingTabProps) {
    const isEditing = mode === 'EDIT' || mode === 'CREATE';
    const { additions, deductions } = ratingCharges;

    const labelClass = 'block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1';
    const inputClass =
        'h-9 px-2.5 border border-gray-300 bg-white rounded-md text-xs font-bold text-slate-900 focus:border-blue-600 outline-none disabled:bg-gray-100 disabled:text-gray-600 w-full';

    const rateMethod = data?.rateMethod ?? 'Flat Rate';
    const rate = Number(data?.rate ?? 0);
    const rateUnits = Number(data?.rateUnits ?? 1);

    const linehaul = useMemo(() => {
        if (rateMethod === 'Flat Rate') return rate;
        return rate * (Number.isFinite(rateUnits) ? rateUnits : 0);
    }, [rateMethod, rate, rateUnits]);

    const additionsTotal = useMemo(
        () => additions.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
        [additions]
    );
    const deductionsTotal = useMemo(
        () => deductions.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
        [deductions]
    );

    const totalInvoice = linehaul + additionsTotal - deductionsTotal;
    const effectiveEurPerKm = totalRouteKm > 0 ? totalInvoice / totalRouteKm : 0;

    const financeLogs = useMemo(
        () => orderLogs.filter((l) => l.category === 'FINANCE' || l.category === 'CREATE'),
        [orderLogs]
    );

    const patchAdditions = (next: RatingLineRow[]) => setRatingCharges({ ...ratingCharges, additions: next });
    const patchDeductions = (next: RatingLineRow[]) => setRatingCharges({ ...ratingCharges, deductions: next });

    return (
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 space-y-5">
            {/* 1. TOP KPI SUMMARY STRIP */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-gray-300 rounded-lg p-4 shadow-sm">
                    <div className="text-[11px] font-bold uppercase text-slate-500">Base Freight (Linehaul)</div>
                    <div className="text-xl font-extrabold font-mono text-slate-900 mt-1">€{linehaul.toFixed(2)}</div>
                </div>
                <div className="bg-white border border-gray-300 rounded-lg p-4 shadow-sm">
                    <div className="text-[11px] font-bold uppercase text-emerald-700">Accessorials (+)</div>
                    <div className="text-xl font-extrabold font-mono text-emerald-600 mt-1">
                        +€{additionsTotal.toFixed(2)}
                    </div>
                </div>
                <div className="bg-white border border-gray-300 rounded-lg p-4 shadow-sm">
                    <div className="text-[11px] font-bold uppercase text-rose-700">Advances / Deductions (−)</div>
                    <div className="text-xl font-extrabold font-mono text-rose-600 mt-1">
                        −€{deductionsTotal.toFixed(2)}
                    </div>
                </div>
                <div className="bg-blue-600 text-white rounded-lg p-4 shadow-md flex flex-col justify-between">
                    <div className="flex justify-between items-center">
                        <span className="text-[11px] font-bold uppercase text-blue-100">Net Invoice Total</span>
                        <span className="text-[11px] font-mono bg-blue-700 px-2 py-0.5 rounded">
                            {totalRouteKm > 0 ? `€${effectiveEurPerKm.toFixed(2)}/km` : '— €/km'}
                        </span>
                    </div>
                    <div className="text-2xl font-extrabold font-mono mt-1">€{totalInvoice.toFixed(2)}</div>
                </div>
            </div>

            {/* 2. PRIMARY TARIFF & BILLING BAR */}
            <div className="bg-white border border-gray-300 rounded-lg p-5 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
                    <div className="md:col-span-1">
                        <label className={labelClass}>Rate Method</label>
                        <select
                            disabled={!isEditing}
                            className={inputClass}
                            value={rateMethod}
                            onChange={(e) => {
                                const m = e.target.value;
                                updateData('rateMethod', m);
                                if (m === 'Per km' && totalRouteKm > 0) {
                                    updateData('rateUnits', totalRouteKm);
                                    updateData('rateQtyUnit', 'km');
                                } else if (m === 'Per Pallet' && data?.pallets > 0) {
                                    updateData('rateUnits', data.pallets);
                                    updateData('rateQtyUnit', 'EUR Pallets');
                                }
                            }}
                        >
                            <option value="Flat Rate">Flat Rate (All-in)</option>
                            <option value="Per km">Per km (€/km)</option>
                            <option value="Per Pallet">Per EUR Pallet</option>
                            <option value="Per LDM">Per LDM</option>
                        </select>
                    </div>

                    <div className="md:col-span-1">
                        <label className={labelClass}>
                            {rateMethod === 'Per km'
                                ? 'Billable km'
                                : rateMethod === 'Flat Rate'
                                  ? 'Units (Fixed)'
                                  : 'Units'}
                        </label>
                        <div className="flex gap-1.5">
                            <input
                                data-field="rateUnits"
                                disabled={!isEditing || rateMethod === 'Flat Rate'}
                                type="number"
                                step="0.1"
                                className={inputClass}
                                value={rateMethod === 'Flat Rate' ? 1 : rateUnits}
                                onChange={(e) => updateData('rateUnits', Number(e.target.value) || 0)}
                            />
                            {isEditing && rateMethod === 'Per km' && totalRouteKm > 0 && (
                                <button
                                    type="button"
                                    title={`Sync ${totalRouteKm} km from Route`}
                                    onClick={() => updateData('rateUnits', totalRouteKm)}
                                    className="h-9 px-2.5 bg-blue-50 border border-blue-300 text-blue-700 rounded-md text-xs font-bold hover:bg-blue-100 shrink-0 flex items-center gap-1"
                                >
                                    <Route size={13} /> {totalRouteKm}
                                </button>
                            )}
                        </div>
                        <FieldError message={issues.rateUnits} />
                    </div>

                    <div className="md:col-span-1">
                        <label className={labelClass}>
                            {rateMethod === 'Flat Rate' ? 'Flat Rate (€)' : 'Unit Rate (€)'}
                        </label>
                        <div className="relative">
                            <span className="absolute left-2.5 top-2 text-gray-500 font-bold text-xs">€</span>
                            <input
                                data-field="rate"
                                disabled={!isEditing}
                                type="number"
                                step="0.01"
                                className={`${inputClass} pl-6 font-mono`}
                                value={rate}
                                onChange={(e) => updateData('rate', Number(e.target.value) || 0)}
                            />
                        </div>
                        <FieldError message={issues.rate} />
                    </div>

                    <div className="md:col-span-2">
                        <label className={labelClass}>Bill-To Party (Invoiced Customer)</label>
                        <input
                            disabled={!isEditing}
                            type="text"
                            placeholder={data?.customer || 'Defaults to Customer'}
                            className={inputClass}
                            value={data?.billTo ?? ''}
                            onChange={(e) => updateData('billTo', e.target.value)}
                        />
                    </div>

                    <div className="md:col-span-1">
                        <label className={labelClass}>Revision</label>
                        <div className="h-9 px-3 border border-gray-300 rounded-md bg-gray-100 flex items-center justify-center text-xs font-mono font-bold text-slate-600">
                            REV #{data?.revision ?? 1}
                        </div>
                    </div>
                </div>
            </div>

            {/* 3. ACCESSORIALS & DEDUCTIONS TABLES */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <ChargeTable
                    title="Accessorial Charges (Client Additions)"
                    subtitle="Demurrage, extra drops, road tolls, pallet exchange"
                    typeOptions={ADDITION_TYPES}
                    rows={additions}
                    isEditing={isEditing}
                    onAdd={() => patchAdditions([...additions, emptyRow(ADDITION_TYPES[0])])}
                    onUpdate={(id, patch) =>
                        patchAdditions(additions.map((r) => (r.id === id ? { ...r, ...patch } : r)))
                    }
                    onDelete={(id) => {
                        const next = additions.filter((r) => r.id !== id);
                        patchAdditions(next.length ? next : [emptyRow(ADDITION_TYPES[0])]);
                    }}
                    accentClass="text-emerald-600"
                />

                <ChargeTable
                    title="Operational Deductions & Advances"
                    subtitle="Toll cards, ferry tickets, driver advances, claims"
                    typeOptions={DEDUCTION_TYPES}
                    rows={deductions}
                    isEditing={isEditing}
                    onAdd={() => patchDeductions([...deductions, emptyRow(DEDUCTION_TYPES[0])])}
                    onUpdate={(id, patch) =>
                        patchDeductions(deductions.map((r) => (r.id === id ? { ...r, ...patch } : r)))
                    }
                    onDelete={(id) => {
                        const next = deductions.filter((r) => r.id !== id);
                        patchDeductions(next.length ? next : [emptyRow(DEDUCTION_TYPES[0])]);
                    }}
                    accentClass="text-rose-600"
                />
            </div>

            {/* 4. COMPACT BILLING AUDIT TRAIL */}
            <div className="bg-white border border-gray-300 rounded-lg overflow-hidden shadow-sm">
                <div className="px-4 py-2.5 border-b border-gray-200 bg-gray-100 flex items-center gap-2">
                    <History size={14} className="text-slate-500" />
                    <span className="text-xs font-bold text-slate-700 uppercase">Financial Revision History</span>
                </div>
                <div className="p-3 space-y-1.5 max-h-36 overflow-y-auto text-xs">
                    {financeLogs.length === 0 ? (
                        <div className="text-gray-400 italic">No financial revisions logged yet.</div>
                    ) : (
                        financeLogs.map((log) => (
                            <div key={log.id} className="flex gap-3">
                                <span className="font-mono text-gray-500 shrink-0">
                                    {formatIsoToTms(log.timestamp)}
                                </span>
                                <span className="font-bold text-slate-800">{log.action}:</span>
                                <span className="text-gray-600 truncate">{log.details}</span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
