import {
    Plus, X, Thermometer, Box, AlertTriangle,
    ShieldAlert, Truck, Search,
} from 'lucide-react';
import { MAX_LDM, isTemperatureControlled, parseOptionalNumber } from '../utils/cargoRules';

export type GeneralRefRow = { id: number; type: string; value: string; units: string };
export type GeneralNoteRow = { id: number; type: string; text: string };

const REF_TYPES = ['CMR #', 'Pickup #', 'Delivery #', 'Customs MRN', 'Customer PO', 'Custom', ''];
const NOTE_TYPES = ['Internal', 'Billing', 'Driver', 'Customer', 'Other'];

import { FieldError } from './ui/Field';
import type { IssueMap } from '../utils/orderValidation';

interface GeneralTabProps {
    mode: string;
    issues: IssueMap;
    onOpenFreight: () => void;
    onOpenEquipment: () => void;
    data: any;
    updateData: (field: string, value: any) => void;
    generalRefs: GeneralRefRow[];
    setGeneralRefs: (rows: GeneralRefRow[]) => void;
    generalNotes: GeneralNoteRow[];
    setGeneralNotes: (rows: GeneralNoteRow[]) => void;
}

export function GeneralTab({
    mode,
    issues,
    data,
    updateData,
    onOpenFreight,
    onOpenEquipment,
    generalRefs,
    setGeneralRefs,
    generalNotes,
    setGeneralNotes,
}: GeneralTabProps) {
    const isEditing = mode === 'EDIT' || mode === 'CREATE';

    const labelClass = 'block text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1';
    const inputClass =
        'h-9 px-2.5 border border-gray-300 rounded-md text-xs font-bold text-slate-900 bg-white w-full focus:border-blue-600 focus:ring-1 focus:ring-blue-200 outline-none disabled:bg-gray-100 disabled:text-gray-600 transition-colors';
    const addTableBtn =
        'flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-300 rounded text-[11px] font-bold text-blue-600 hover:bg-blue-50 transition-all disabled:opacity-45';

    const tempControlled = isTemperatureControlled(data?.equipmentRequired, data?.freightType);

    const addRef = () =>
        setGeneralRefs([...generalRefs, { id: Date.now() + Math.random(), type: 'CMR #', value: '', units: '' }]);
    const deleteRef = (id: number) => setGeneralRefs(generalRefs.filter((r) => r.id !== id));
    const updateRef = (id: number, patch: Partial<GeneralRefRow>) =>
        setGeneralRefs(generalRefs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

    const addNote = () =>
        setGeneralNotes([...generalNotes, { id: Date.now() + Math.random(), type: 'Internal', text: '' }]);
    const deleteNote = (id: number) => setGeneralNotes(generalNotes.filter((n) => n.id !== id));
    const updateNote = (id: number, patch: Partial<GeneralNoteRow>) =>
        setGeneralNotes(generalNotes.map((n) => (n.id === id ? { ...n, ...patch } : n)));

    return (
        <div className="flex h-full bg-gray-50">
            <div className="flex-1 p-6 border-r border-gray-300 overflow-y-auto">
                <div className="max-w-xl mx-auto space-y-5">
                    <div className="flex items-center gap-2 pb-2 border-b border-gray-300">
                        <Box className="text-blue-600" size={18} />
                        <h3 className="text-sm font-bold text-slate-800 uppercase">European Cargo Specification</h3>
                    </div>

                    <div>
                        <label className={labelClass}>Commodity / Freight Type</label>
                        <div className="relative">
                            <input
                                type="text"
                                className={`${inputClass} pr-9`}
                                placeholder="Select freight type..."
                                value={data.freightType || ''}
                                disabled
                            />
                            <button
                                type="button"
                                disabled={!isEditing}
                                onClick={onOpenFreight}
                                className="absolute right-0 top-0 bottom-0 px-2.5 bg-gray-100 border-l border-gray-300 rounded-r-md hover:bg-blue-50 hover:text-blue-600 transition-colors disabled:opacity-50"
                            >
                                <Search size={14} />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-4 gap-3">
                        <div className={issues.weight ? 'tms-invalid' : undefined}>
                            <label className={labelClass}>Weight (kg)</label>
                            <input
                                data-field="weight"
                                type="number"
                                className={inputClass}
                                min="0"
                                value={data.weight}
                                onChange={(e) => updateData('weight', parseFloat(e.target.value) || 0)}
                                disabled={!isEditing}
                            />
                            <FieldError message={issues.weight} />
                        </div>
                        <div className={issues.pallets ? 'tms-invalid' : undefined}>
                            <label className={labelClass}>EUR Pallets</label>
                            <input
                                data-field="pallets"
                                type="number"
                                className={inputClass}
                                min="0"
                                value={data.pallets}
                                onChange={(e) => updateData('pallets', parseInt(e.target.value, 10) || 0)}
                                disabled={!isEditing}
                            />
                            <FieldError message={issues.pallets} />
                        </div>
                        <div className={issues.ldm ? 'tms-invalid' : undefined}>
                            <label className={labelClass}>LDM (m)</label>
                            <input
                                data-field="ldm"
                                type="number"
                                step="0.1"
                                className={inputClass}
                                min="0"
                                max={MAX_LDM}
                                value={data.ldm ?? 0}
                                onChange={(e) => updateData('ldm', parseFloat(e.target.value) || 0)}
                                disabled={!isEditing}
                            />
                            <FieldError message={issues.ldm} />
                        </div>
                        <div className={issues.cases ? 'tms-invalid' : undefined}>
                            <label className={labelClass}>Colli / Pkgs</label>
                            <input
                                data-field="cases"
                                type="number"
                                className={inputClass}
                                min="0"
                                value={data.cases}
                                onChange={(e) => updateData('cases', parseInt(e.target.value, 10) || 0)}
                                disabled={!isEditing}
                            />
                            <FieldError message={issues.cases} />
                        </div>
                    </div>

                    <div className="flex gap-4 p-3.5 bg-white border border-gray-300 rounded-md shadow-sm">
                        <div
                            className={`flex-1 flex items-center gap-2 ${isEditing ? 'cursor-pointer' : ''}`}
                            onClick={() => isEditing && updateData('isHazmat', !data.isHazmat)}
                        >
                            <div
                                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                    data.isHazmat ? 'bg-orange-600 border-orange-700' : 'border-gray-400'
                                }`}
                            >
                                {data.isHazmat && <CheckIcon />}
                            </div>
                            <span className={`text-xs font-bold ${data.isHazmat ? 'text-orange-600' : 'text-gray-600'}`}>
                                ADR (Dangerous Goods)
                            </span>
                            {data.isHazmat && <AlertTriangle size={14} className="text-orange-600 ml-auto" />}
                        </div>
                        <div className="w-px bg-gray-300" />
                        <div
                            className={`flex-1 flex items-center gap-2 ${isEditing ? 'cursor-pointer' : ''}`}
                            onClick={() => isEditing && updateData('isHighValue', !data.isHighValue)}
                        >
                            <div
                                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                    data.isHighValue ? 'bg-blue-600 border-blue-700' : 'border-gray-400'
                                }`}
                            >
                                {data.isHighValue && <CheckIcon />}
                            </div>
                            <span className={`text-xs font-bold ${data.isHighValue ? 'text-blue-600' : 'text-gray-600'}`}>
                                High-Value Cargo
                            </span>
                            {data.isHighValue && <ShieldAlert size={14} className="text-blue-600 ml-auto" />}
                        </div>
                    </div>

                    <div className="pt-2">
                        <div className="flex justify-between items-center mb-2">
                            <label className={labelClass}>General Order References</label>
                            <button type="button" disabled={!isEditing} onClick={addRef} className={addTableBtn}>
                                <Plus size={12} /> Add Ref
                            </button>
                        </div>
                        <div className="border border-gray-300 rounded-md overflow-hidden bg-white">
                            <table className="w-full text-xs">
                                <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                    <tr>
                                        <th className="px-2.5 py-2 text-left border-r border-gray-300 w-1/3">Type</th>
                                        <th className="px-2.5 py-2 text-left border-r border-gray-300">Value</th>
                                        <th className="px-2.5 py-2 text-left border-r border-gray-300 w-24">Units</th>
                                        <th className="w-8" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {generalRefs.map((r) => (
                                        <tr key={r.id}>
                                            <td className="p-0 border-r border-gray-200">
                                                <select
                                                    disabled={!isEditing}
                                                    className="w-full px-2 py-2 border-none bg-transparent outline-none font-medium"
                                                    value={r.type}
                                                    onChange={(e) => updateRef(r.id, { type: e.target.value })}
                                                >
                                                    {REF_TYPES.map((t) => (
                                                        <option key={t || 'empty'} value={t}>
                                                            {t || '(empty)'}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="p-0 border-r border-gray-200">
                                                <input
                                                    disabled={!isEditing}
                                                    className="w-full px-2.5 py-2 border-none bg-transparent outline-none font-bold"
                                                    value={r.value}
                                                    onChange={(e) => updateRef(r.id, { value: e.target.value })}
                                                />
                                            </td>
                                            <td className="p-0 border-r border-gray-200">
                                                <input
                                                    disabled={!isEditing}
                                                    className="w-full px-2.5 py-2 border-none bg-transparent outline-none"
                                                    value={r.units}
                                                    onChange={(e) => updateRef(r.id, { units: e.target.value })}
                                                />
                                            </td>
                                            <td className="p-0 text-center">
                                                <button
                                                    type="button"
                                                    disabled={!isEditing}
                                                    onClick={() => deleteRef(r.id)}
                                                    className="text-gray-400 hover:text-red-600 p-1 disabled:opacity-0"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 p-6 overflow-y-auto">
                <div className="max-w-xl mx-auto space-y-5">
                    <div className="flex items-center gap-2 pb-2 border-b border-gray-300">
                        <Truck className="text-blue-600" size={18} />
                        <h3 className="text-sm font-bold text-slate-800 uppercase">Trailer &amp; Temperature (°C)</h3>
                    </div>

                    <div>
                        <label className={labelClass}>Trailer / Equipment Required</label>
                        <div className="relative">
                            <input
                                type="text"
                                className={`${inputClass} pr-9`}
                                placeholder="e.g. Tautliner, Reefer, Mega..."
                                value={data.equipmentRequired || ''}
                                disabled
                            />
                            <button
                                type="button"
                                disabled={!isEditing}
                                onClick={onOpenEquipment}
                                className="absolute right-0 top-0 bottom-0 px-2.5 bg-gray-100 border-l border-gray-300 rounded-r-md hover:bg-blue-50 hover:text-blue-600 transition-colors disabled:opacity-50"
                            >
                                <Search size={14} />
                            </button>
                        </div>
                    </div>

                    <div
                        className={`rounded-md p-4 border transition-opacity ${
                            tempControlled
                                ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 opacity-100'
                                : 'bg-gray-100 border-gray-200 opacity-60'
                        }`}
                    >
                        <div className="flex justify-between items-center mb-3">
                            <div className="flex items-center gap-2">
                                <Thermometer className={tempControlled ? 'text-blue-600' : 'text-gray-400'} size={16} />
                                <span className="text-xs font-bold uppercase text-slate-700 dark:text-slate-200">
                                    Temperature Control (Celsius °C)
                                </span>
                            </div>
                            <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-600 text-white">°C</span>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-[10px] font-bold text-slate-600 uppercase mb-1 block">Min (°C)</label>
                                <input
                                    type="number"
                                    className={inputClass}
                                    placeholder="+2"
                                    value={data.tempMin ?? ''}
                                    onChange={(e) => updateData('tempMin', parseOptionalNumber(e.target.value))}
                                    disabled={!isEditing || !tempControlled}
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-600 uppercase mb-1 block">Max (°C)</label>
                                <input
                                    type="number"
                                    className={inputClass}
                                    placeholder="+6"
                                    value={data.tempMax ?? ''}
                                    onChange={(e) => updateData('tempMax', parseOptionalNumber(e.target.value))}
                                    disabled={!isEditing || !tempControlled}
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-600 uppercase mb-1 block">Precool (°C)</label>
                                <input
                                    type="number"
                                    className={inputClass}
                                    placeholder="+4"
                                    value={data.precool ?? ''}
                                    onChange={(e) => updateData('precool', parseOptionalNumber(e.target.value))}
                                    disabled={!isEditing || !tempControlled}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-2">
                        <div className="flex justify-between items-center mb-2">
                            <label className={labelClass}>Order Instructions / Comments</label>
                            <button type="button" disabled={!isEditing} onClick={addNote} className={addTableBtn}>
                                <Plus size={12} /> Add Note
                            </button>
                        </div>
                        <div className="border border-gray-300 rounded-md overflow-hidden bg-white">
                            <table className="w-full text-xs">
                                <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                    <tr>
                                        <th className="px-2.5 py-2 text-left border-r border-gray-300 w-28">Type</th>
                                        <th className="px-2.5 py-2 text-left">Note</th>
                                        <th className="w-8" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {generalNotes.map((c) => (
                                        <tr key={c.id}>
                                            <td className="p-0 border-r border-gray-200">
                                                <select
                                                    disabled={!isEditing}
                                                    className="w-full px-2 py-2 border-none bg-transparent outline-none font-semibold text-xs"
                                                    value={c.type}
                                                    onChange={(e) => updateNote(c.id, { type: e.target.value })}
                                                >
                                                    {NOTE_TYPES.map((t) => (
                                                        <option key={t} value={t}>
                                                            {t}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="p-0 border-r border-gray-200">
                                                <input
                                                    disabled={!isEditing}
                                                    className="w-full px-2.5 py-2 border-none bg-transparent outline-none"
                                                    value={c.text}
                                                    onChange={(e) => updateNote(c.id, { text: e.target.value })}
                                                />
                                            </td>
                                            <td className="p-0 text-center">
                                                <button
                                                    type="button"
                                                    disabled={!isEditing}
                                                    onClick={() => deleteNote(c.id)}
                                                    className="text-gray-400 hover:text-red-600 p-1 disabled:opacity-0"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function CheckIcon() {
    return (
        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
    );
}
