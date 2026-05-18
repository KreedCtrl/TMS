import { useMemo, useState } from 'react';
import { Plus, Trash2, History } from 'lucide-react';

export type RatingLineRow = { id: number; description: string; amount: number };

export type RatingChargesData = {
    additions: RatingLineRow[];
    deductions: RatingLineRow[];
};

const emptyRow = (): RatingLineRow => ({ id: Date.now() + Math.random(), description: '', amount: 0 });

export function defaultRatingCharges(): RatingChargesData {
    return { additions: [emptyRow()], deductions: [emptyRow()] };
}

export function parseRatingCharges(raw: unknown): RatingChargesData {
    const fallback = defaultRatingCharges;
    if (!raw) return fallback();
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed)) {
            const additions = parsed.map((row: any, i: number) => ({
                id: row.id ?? Date.now() + i,
                description: row.description ?? '',
                amount: Number(row.amount) || 0,
            }));
            return {
                additions: additions.length ? additions : [emptyRow()],
                deductions: [emptyRow()],
            };
        }
        if (parsed && typeof parsed === 'object') {
            const mapRows = (arr: unknown): RatingLineRow[] => {
                if (!Array.isArray(arr) || arr.length === 0) return [emptyRow()];
                return arr.map((row: any, i: number) => ({
                    id: row.id ?? Date.now() + i,
                    description: row.description ?? '',
                    amount: Number(row.amount) || 0,
                }));
            };
            return {
                additions: mapRows(parsed.additions),
                deductions: mapRows(parsed.deductions),
            };
        }
        return fallback();
    } catch {
        return fallback();
    }
}

export function serializeRatingCharges(data: RatingChargesData): string {
    return JSON.stringify(data);
}

/** @deprecated use RatingLineRow */
export type AdditionalChargeRow = RatingLineRow;

/** @deprecated use parseRatingCharges */
export function parseExtraCharges(raw: unknown): RatingLineRow[] {
    return parseRatingCharges(raw).additions;
}

interface RatingTabProps {
    mode: string;
    data: any;
    updateData: (field: string, value: any) => void;
    ratingCharges: RatingChargesData;
    setRatingCharges: (data: RatingChargesData) => void;
}

function DynamicChargeTable({
    title,
    subtitle,
    rows,
    isEditing,
    onAdd,
    onUpdate,
    onDelete,
    amountClassName,
}: {
    title: string;
    subtitle: string;
    rows: RatingLineRow[];
    isEditing: boolean;
    onAdd: () => void;
    onUpdate: (id: number, patch: Partial<RatingLineRow>) => void;
    onDelete: (id: number) => void;
    amountClassName?: string;
}) {
    const inputClass =
        'h-8 px-2 border border-gray-400 bg-white rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 outline-none disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300 transition-colors w-full';
    const addTableBtn =
        'flex items-center gap-1 px-2 py-1 bg-white border border-gray-400 rounded text-[10px] font-bold text-[#0052cc] hover:bg-blue-50 transition-all disabled:opacity-50 disabled:bg-gray-100';

    const total = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    return (
        <div className="flex flex-col gap-3 flex-1 min-h-0">
            <div className="flex justify-between items-start gap-2">
                <div>
                    <h3 className="text-base font-bold text-[#172b4d]">{title}</h3>
                    <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wide">{subtitle}</p>
                </div>
                <button type="button" disabled={!isEditing} onClick={onAdd} className={addTableBtn}>
                    <Plus size={12} /> Add
                </button>
            </div>

            <div className="border border-gray-300 rounded overflow-hidden flex-1 min-h-[160px] flex flex-col">
                <table className="w-full text-xs">
                    <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300 sticky top-0">
                        <tr>
                            <th className="px-2 py-1.5 text-left border-r">Description</th>
                            <th className="px-2 py-1.5 text-right w-28 border-r">Amount</th>
                            <th className="px-2 py-1.5 w-10" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                        {rows.map((row) => (
                            <tr key={row.id}>
                                <td className="p-1 border-r">
                                    <input
                                        disabled={!isEditing}
                                        type="text"
                                        className={inputClass}
                                        placeholder="Description"
                                        value={row.description}
                                        onChange={(e) => onUpdate(row.id, { description: e.target.value })}
                                    />
                                </td>
                                <td className="p-1 border-r">
                                    <input
                                        disabled={!isEditing}
                                        type="number"
                                        className={`${inputClass} text-right ${amountClassName ?? ''}`}
                                        value={row.amount}
                                        onChange={(e) =>
                                            onUpdate(row.id, { amount: Number(e.target.value) || 0 })
                                        }
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        disabled={!isEditing}
                                        onClick={() => onDelete(row.id)}
                                        className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-40"
                                        title="Delete row"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-end items-center gap-2 text-xs">
                <span className="font-bold text-gray-500 uppercase">{subtitle} Total</span>
                <span className={`font-mono font-bold text-sm ${amountClassName ?? 'text-[#172b4d]'}`}>
                    ${total.toFixed(2)}
                </span>
            </div>
        </div>
    );
}

export function RatingTab({ mode, data, updateData, ratingCharges, setRatingCharges }: RatingTabProps) {
    const isEditing = mode !== 'VIEW';
    const { additions, deductions } = ratingCharges;

    const labelClass = 'block text-[10px] text-[#5e6c84] font-bold uppercase tracking-wider mb-0.5';
    const inputClass =
        'h-8 px-2 border border-gray-400 bg-white rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 outline-none disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300 transition-colors w-full';
    const selectClass =
        'h-8 px-1 border border-gray-400 bg-white rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] outline-none disabled:bg-[#f0f2f5] w-full';

    const rateMethod = data?.rateMethod ?? 'Flat Rate';
    const rate = Number(data?.rate ?? 0);
    const rateUnits = Number(data?.rateUnits ?? 1);
    const qtyUnit = data?.rateQtyUnit ?? 'Weight';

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

    const totalRate = linehaul + additionsTotal - deductionsTotal;
    const totalInvoice = totalRate;

    const [activityLog] = useState([{ date: '>', text: 'Billing history...' }]);

    const patchAdditions = (next: RatingLineRow[]) =>
        setRatingCharges({ ...ratingCharges, additions: next });
    const patchDeductions = (next: RatingLineRow[]) =>
        setRatingCharges({ ...ratingCharges, deductions: next });

    const addAddition = () => patchAdditions([...additions, emptyRow()]);
    const addDeduction = () => patchDeductions([...deductions, emptyRow()]);

    const deleteAddition = (id: number) => {
        const next = additions.filter((r) => r.id !== id);
        patchAdditions(next.length ? next : [emptyRow()]);
    };
    const deleteDeduction = (id: number) => {
        const next = deductions.filter((r) => r.id !== id);
        patchDeductions(next.length ? next : [emptyRow()]);
    };

    const updateAddition = (id: number, patch: Partial<RatingLineRow>) =>
        patchAdditions(additions.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    const updateDeduction = (id: number, patch: Partial<RatingLineRow>) =>
        patchDeductions(deductions.map((r) => (r.id === id ? { ...r, ...patch } : r)));

    return (
        <div className="flex h-full flex-col bg-white">
            <div className="flex-1 overflow-y-auto">
                <div className="grid grid-cols-2 border-b border-gray-400">
                    <div className="p-6 border-r border-gray-400 flex flex-col gap-6">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                            <h3 className="text-base font-bold text-[#172b4d]">Primary Revenue</h3>
                        </div>

                        <div className="flex flex-wrap gap-4">
                            <div className="w-[45%] min-w-[140px]">
                                <label className={labelClass}>Rate Method</label>
                                <select
                                    disabled={!isEditing}
                                    className={selectClass}
                                    value={rateMethod}
                                    onChange={(e) => updateData('rateMethod', e.target.value)}
                                >
                                    <option>Flat Rate</option>
                                    <option>Per Quantity</option>
                                    <option>Per Distance</option>
                                </select>
                            </div>

                            {rateMethod === 'Per Quantity' && (
                                <>
                                    <div className="w-[30%] min-w-[120px]">
                                        <label className={labelClass}>Unit Type</label>
                                        <select
                                            disabled={!isEditing}
                                            className={selectClass}
                                            value={qtyUnit}
                                            onChange={(e) => updateData('rateQtyUnit', e.target.value)}
                                        >
                                            <option>Weight</option>
                                            <option>Pallets</option>
                                            <option>Cases</option>
                                        </select>
                                    </div>
                                    <div className="w-24">
                                        <label className={labelClass}>Units</label>
                                        <input
                                            disabled={!isEditing}
                                            type="number"
                                            className={inputClass}
                                            value={rateUnits}
                                            onChange={(e) => updateData('rateUnits', Number(e.target.value) || 0)}
                                        />
                                    </div>
                                </>
                            )}

                            {rateMethod === 'Per Distance' && (
                                <div className="w-28">
                                    <label className={labelClass}>Miles</label>
                                    <input
                                        disabled={!isEditing}
                                        type="number"
                                        className={inputClass}
                                        value={rateUnits}
                                        onChange={(e) => updateData('rateUnits', Number(e.target.value) || 0)}
                                    />
                                </div>
                            )}
                        </div>

                        <div>
                            <label className={labelClass}>
                                {rateMethod === 'Flat Rate' ? 'Rate' : 'Rate (per unit)'}
                            </label>
                            <div className="relative w-48">
                                <span className="absolute left-2 top-1.5 text-gray-500 font-bold">$</span>
                                <input
                                    disabled={!isEditing}
                                    type="number"
                                    className={`${inputClass} pl-6 text-lg`}
                                    value={rate}
                                    onChange={(e) => updateData('rate', Number(e.target.value) || 0)}
                                />
                            </div>
                        </div>

                        <div className="mt-auto flex justify-between items-end border-t border-gray-200 pt-4">
                            <label className="text-sm font-bold text-gray-500">Total Linehaul</label>
                            <div className="text-2xl font-extrabold text-[#172b4d] flex items-start">
                                <span className="text-lg mt-1 mr-1 text-gray-400">$</span>
                                {linehaul.toFixed(2)}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 flex flex-col gap-6">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                            <h3 className="text-base font-bold text-[#172b4d]">Billing Information</h3>
                        </div>

                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className={labelClass}>Bill To</label>
                                <input
                                    disabled={!isEditing}
                                    type="text"
                                    className={inputClass}
                                    value={data?.billTo ?? ''}
                                    onChange={(e) => updateData('billTo', e.target.value)}
                                />
                            </div>
                            <div className="w-24">
                                <label className={labelClass}>Revision #</label>
                                <div className="flex items-center">
                                    <span className="bg-gray-100 border border-r-0 border-gray-400 text-gray-500 h-8 px-2 flex items-center rounded-l text-xs font-bold">
                                        REV
                                    </span>
                                    <input
                                        disabled
                                        type="number"
                                        className={`${inputClass} rounded-l-none text-center bg-gray-100 text-gray-500`}
                                        value={data?.revision ?? 1}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="bg-green-50 border border-green-200 rounded p-2">
                                <div className="text-[10px] font-bold text-green-800 uppercase">Profit (+)</div>
                                <div className="font-mono font-bold text-green-700">+${additionsTotal.toFixed(2)}</div>
                            </div>
                            <div className="bg-red-50 border border-red-200 rounded p-2">
                                <div className="text-[px] font-bold text-red-800 uppercase">Deductions (−)</div>
                                <div className="font-mono font-bold text-red-700">−${deductionsTotal.toFixed(2)}</div>
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>Total Invoice Amount</label>
                            <div className="relative">
                                <span className="absolute left-2 top-1.5 text-green-600 font-bold">$</span>
                                <input
                                    disabled
                                    type="text"
                                    className={`${inputClass} pl-6 font-extrabold text-green-700 bg-green-50 border-green-200`}
                                    value={totalInvoice.toFixed(2)}
                                />
                            </div>
                        </div>

                        <div className="flex-1 border border-gray-300 rounded bg-gray-50 flex flex-col min-h-[100px]">
                            <div className="px-3 py-2 border-b border-gray-200 bg-gray-100 flex items-center gap-2">
                                <History size={14} className="text-gray-500" />
                                <span className="text-xs font-bold text-gray-600 uppercase">Activity Log</span>
                            </div>
                            <div className="p-2 space-y-2 overflow-y-auto flex-1">
                                {activityLog.map((log, idx) => (
                                    <div key={idx} className="flex gap-2 text-xs">
                                        <span className="font-mono text-gray-500 shrink-0">{log.date}</span>
                                        <span className="text-[#172b4d] font-medium">{log.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 min-h-[280px]">
                    <div className="p-6 border-r border-gray-400 flex flex-col">
                        <DynamicChargeTable
                            title="Charge Details (Advanced)"
                            subtitle="Profit (+)"
                            rows={additions}
                            isEditing={isEditing}
                            onAdd={addAddition}
                            onUpdate={updateAddition}
                            onDelete={deleteAddition}
                            amountClassName="text-green-700"
                        />
                    </div>

                    <div className="p-6 flex flex-col">
                        <DynamicChargeTable
                            title="Expenses"
                            subtitle="Deductions (−)"
                            rows={deductions}
                            isEditing={isEditing}
                            onAdd={addDeduction}
                            onUpdate={updateDeduction}
                            onDelete={deleteDeduction}
                            amountClassName="text-red-700"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
