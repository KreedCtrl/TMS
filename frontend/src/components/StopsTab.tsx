import { useEffect, useState } from 'react';
import {
    Plus, ArrowUp, ArrowDown, Trash2, Split,
    Search, X, BookmarkPlus,
} from 'lucide-react';
import { LocationSearchModal } from './modals/LocationSearchModal';
import { api } from '../services/api';
import { Field, FieldError } from './ui/Field';
import { notifyError } from '../utils/feedback';
import { stopField, type IssueMap } from '../utils/orderValidation';
import { processDateShortcut, processTimeShortcut } from '../utils/scheduleShortcuts';

export interface StopReference {
    id: number;
    type: string;
    value: string;
    units: string;
}

export interface StopComment {
    id: number;
    type: string;
    text: string;
}

export interface StopItem {
    id: number;
    dbId?: number;
    sequence: number;
    type: string;
    name: string;
    address: string;
    address2: string;
    country: string;
    city: string;
    state: string;
    zip: string;
    latitude?: number | null;
    longitude?: number | null;
    saveToFrequent?: boolean;
    splitPairId?: number;
    contactName: string;
    phone: string;
    email: string;
    dateFrom: string;
    timeFrom: string;
    dateTill: string;
    timeTill: string;
    status: 'PENDING' | 'ARRIVED' | 'DONE';
    miles: number; // stores distance in km (kept property name for prop compatibility)
    isStrict: boolean;
    refs: StopReference[];
    comments: StopComment[];
    notes?: string;
    actualIn?: string | null;
    actualOut?: string | null;
}

const EU_COUNTRIES = ['RO', 'DE', 'AT', 'HU', 'IT', 'FR', 'PL', 'NL', 'BE', 'ES', 'CZ', 'BG', 'SK', 'SI', 'CH'];

function computeRoadKm(lat1?: number | null, lon1?: number | null, lat2?: number | null, lon2?: number | null): number {
    if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 0;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    const straight = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(straight * 1.2 * 10) / 10;
}

function recalculateRouteKm(items: StopItem[]): StopItem[] {
    return items.map((stop, idx) => {
        if (idx === 0) return { ...stop, sequence: 1, miles: 0 };
        const prev = items[idx - 1];
        const computed = computeRoadKm(prev.latitude, prev.longitude, stop.latitude, stop.longitude);
        return {
            ...stop,
            sequence: idx + 1,
            miles: computed,
        };
    });
}

type ScheduleField = 'dateFrom' | 'timeFrom' | 'dateTill' | 'timeTill';

const SCHEDULE_FIELDS: {
    field: ScheduleField;
    label: string;
    placeholder: string;
    normalize: (value: string) => string;
}[] = [
    { field: 'dateFrom', label: 'From date *', placeholder: 'dd/mm/yy', normalize: processDateShortcut },
    { field: 'timeFrom', label: 'Time *', placeholder: 'HH:mm', normalize: processTimeShortcut },
    { field: 'dateTill', label: 'Till date', placeholder: 'dd/mm/yy', normalize: processDateShortcut },
    { field: 'timeTill', label: 'Till time', placeholder: 'HH:mm', normalize: processTimeShortcut },
];

interface StopsTabProps {
    mode: string;
    stops: StopItem[];
    setStops: (stops: StopItem[]) => void;
    selectedId: number;
    setSelectedId: (id: number) => void;
    issues: IssueMap;
}

export function StopsTab({ mode, stops, setStops, selectedId, setSelectedId, issues }: StopsTabProps) {
    const isEditing = mode === 'EDIT' || mode === 'CREATE';

    const [isLocModalOpen, setLocModalOpen] = useState(false);
    const [postalHint, setPostalHint] = useState('');

    useEffect(() => {
        if (stops.length > 0 && !stops.some((s) => s.id === selectedId)) {
            setSelectedId(stops[0].id);
        }
    }, [stops, selectedId, setSelectedId]);

    const currentStop = stops.find((s) => s.id === selectedId) || stops[0];

    const updateStopPatch = (patch: Partial<StopItem>, recomputeDist = false) => {
        if (!currentStop) return;
        const next = stops.map((s) => (s.id === currentStop.id ? { ...s, ...patch } : s));
        setStops(recomputeDist ? recalculateRouteKm(next) : next);
    };

    const updateField = (field: keyof StopItem, value: any) => {
        updateStopPatch({ [field]: value });
    };

    // Coordonatele aparțin adresei vechi, deci se golesc odată cu țara sau codul poștal.
    const changeAddressKey = (patch: Partial<StopItem>) =>
        updateStopPatch({ ...patch, latitude: null, longitude: null }, true);

    const handleCountryChange = (country: string) => {
        changeAddressKey({ country });
        resolvePostalCode(country);
    };

    const resolvePostalCode = async (country = (currentStop?.country || 'RO').trim().toUpperCase()) => {
        if (!currentStop || !isEditing) return;
        const zip = (currentStop.zip || '').trim();
        if (!zip) return;

        try {
            const res = await api.lookupPostalCode(country, zip);
            if (res.found) {
                updateStopPatch(
                    {
                        country,
                        city: res.city || currentStop.city,
                        latitude: res.latitude ?? null,
                        longitude: res.longitude ?? null,
                    },
                    true
                );
                setPostalHint(`Resolved ${country}-${zip} → ${res.city}`);
                setTimeout(() => setPostalHint(''), 3000);
            }
        } catch {
            // silent fallback if offline
        }
    };

    const handleLocationSelect = (loc: any) => {
        if (!currentStop) return;
        updateStopPatch(
            {
                name: loc.name,
                address: loc.address,
                country: loc.country || 'RO',
                city: loc.city,
                state: '',
                zip: loc.zip_code,
                latitude: loc.latitude ?? null,
                longitude: loc.longitude ?? null,
                saveToFrequent: false,
            },
            true
        );
    };

    const makeEmptyStop = (sequence: number, type: string, splitPairId?: number): StopItem => ({
        id: Date.now() + Math.floor(Math.random() * 10000),
        dbId: undefined,
        sequence,
        type,
        name: '',
        address: '',
        address2: '',
        country: 'RO',
        city: '',
        state: '',
        zip: '',
        latitude: null,
        longitude: null,
        saveToFrequent: false,
        splitPairId,
        contactName: '',
        phone: '',
        email: '',
        dateFrom: '',
        timeFrom: '',
        dateTill: '',
        timeTill: '',
        status: 'PENDING',
        miles: 0,
        isStrict: false,
        refs: [],
        comments: [],
        notes: '',
        actualIn: null,
        actualOut: null,
    });

    const handleDeleteStop = () => {
        if (!currentStop) return;
        if (stops.length <= 2) {
            notifyError('An order needs at least two stops: one pickup (PU) and one delivery (DEL).');
            return;
        }
        if (currentStop.actualIn || currentStop.actualOut) {
            notifyError('This stop has recorded arrival or departure times and cannot be deleted.');
            return;
        }
        const pairId = currentStop.splitPairId;
        const filtered = stops.filter((s) => {
            if (s.id === currentStop.id) return false;
            if (pairId != null && s.splitPairId === pairId) return false;
            return true;
        });
        if (filtered.length < 2) return;
        filtered[0] = { ...filtered[0], type: 'PU' };
        filtered[filtered.length - 1] = { ...filtered[filtered.length - 1], type: 'DEL' };
        const seq = recalculateRouteKm(filtered);
        setStops(seq);
        setSelectedId(seq[0]?.id ?? selectedId);
    };

    const handleAddBelow = () => {
        if (!currentStop) return;
        const idx = stops.findIndex((s) => s.id === currentStop.id);
        if (idx < 0) return;
        const inserted = makeEmptyStop(idx + 2, 'DEL');
        const next = [...stops.slice(0, idx + 1), inserted, ...stops.slice(idx + 1)];
        const seq = recalculateRouteKm(next);
        setStops(seq);
        setSelectedId(inserted.id);
    };

    const handleAddAbove = () => {
        if (!currentStop) return;
        const idx = stops.findIndex((s) => s.id === currentStop.id);
        if (idx < 0) return;
        const inserted = makeEmptyStop(idx + 1, 'PU');
        const next = recalculateRouteKm([...stops.slice(0, idx), inserted, ...stops.slice(idx)]);
        setStops(next);
        setSelectedId(inserted.id);
    };

    const handleMove = (direction: 'up' | 'down') => {
        if (!currentStop) return;
        const idx = stops.findIndex((s) => s.id === currentStop.id);
        if (idx < 0) return;
        if (direction === 'up' && idx === 0) return;
        if (direction === 'down' && idx === stops.length - 1) return;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        const next = [...stops];
        const [moved] = next.splice(idx, 1);
        next.splice(targetIdx, 0, moved);

        if (next[0].type !== 'PU' || next[next.length - 1].type !== 'DEL') {
            notifyError('The route must start with a pickup (PU) and end with a delivery (DEL).');
            return;
        }
        setStops(recalculateRouteKm(next));
    };

    const handleSplitLoad = () => {
        if (!currentStop) return;
        const idx = stops.findIndex((s) => s.id === currentStop.id);
        if (idx < 0) return;
        const pairId = Date.now();
        const insertAfterIdx = idx === stops.length - 1 ? stops.length - 2 : idx;
        const splitDrop = makeEmptyStop(insertAfterIdx + 2, 'SPLIT-DROP', pairId);
        const splitPu = makeEmptyStop(insertAfterIdx + 3, 'SPLIT-PU', pairId);
        const next = recalculateRouteKm([
            ...stops.slice(0, insertAfterIdx + 1),
            splitDrop,
            splitPu,
            ...stops.slice(insertAfterIdx + 1),
        ]);
        setStops(next);
        setSelectedId(splitDrop.id);
    };

    const addRef = () =>
        updateField('refs', [...(currentStop.refs || []), { id: Date.now() + Math.random(), type: 'CMR #', value: '', units: '' }]);
    const deleteRef = (refId: number) =>
        updateField('refs', (currentStop.refs || []).filter((r) => r.id !== refId));
    const updateRefField = (refId: number, field: keyof StopReference, val: string) =>
        updateField('refs', (currentStop.refs || []).map((r) => (r.id === refId ? { ...r, [field]: val } : r)));

    const addComment = () =>
        updateField('comments', [...(currentStop.comments || []), { id: Date.now() + Math.random(), type: 'Driver Note', text: '' }]);
    const deleteComment = (commId: number) =>
        updateField('comments', (currentStop.comments || []).filter((c) => c.id !== commId));
    const updateCommentField = (commId: number, field: keyof StopComment, val: string) =>
        updateField('comments', (currentStop.comments || []).map((c) => (c.id === commId ? { ...c, [field]: val } : c)));

    const sectionTitle = 'text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1.5 block';
    const inputClass =
        'h-9 px-2.5 border border-gray-300 bg-white rounded-md text-xs font-semibold text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-200 outline-none disabled:bg-gray-100 disabled:text-gray-600 transition-colors w-full';
    const toolBtnBase =
        'flex items-center justify-center gap-1.5 h-8 px-2 text-xs font-bold border rounded-md shadow-sm transition-all cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed';
    const addTableBtn =
        'flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-300 rounded text-[11px] font-bold text-blue-600 hover:bg-blue-50 transition-all disabled:opacity-45';
    const strictInputClass = `${inputClass} ${
        currentStop?.isStrict ? 'border-red-500 bg-red-50/70 text-red-800' : ''
    }`;

    if (!currentStop) return <div className="p-4 text-red-500">No stop selected.</div>;

    const issueFor = (field: string): string | undefined => issues[stopField(currentStop.id, field)];
    const isFirstStop = currentStop.sequence === 1;
    const isLastStop = currentStop.sequence === stops.length;
    const totalRouteKm = stops.reduce((acc, s) => acc + (Number(s.miles) || 0), 0).toFixed(1);

    return (
        <div className="flex h-full border-t border-gray-300">
            {/* LEFT ROUTE LIST */}
            <div className="w-[350px] border-r border-gray-300 bg-gray-50 flex flex-col shrink-0">
                <div className="border-b border-gray-300 px-4 py-2.5 flex justify-between items-center shrink-0">
                    <h2 className="text-sm font-bold text-slate-800">Route Itinerary ({stops.length})</h2>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                        Total: {totalRouteKm} km
                    </span>
                </div>

                {isEditing && (
                    <div className="p-2.5 border-b border-gray-300 bg-white grid grid-cols-3 gap-1.5 shadow-sm">
                        <button type="button" disabled={!isEditing} onClick={handleAddAbove} className={`${toolBtnBase} bg-white text-emerald-700 border-gray-300 hover:bg-emerald-50 hover:border-emerald-300 disabled:opacity-35`}>
                            <Plus size={13} /> Above
                        </button>
                        <button type="button" disabled={!isEditing || isFirstStop} onClick={() => handleMove('up')} className={`${toolBtnBase} bg-white text-blue-700 border-gray-300 hover:bg-blue-50 hover:border-blue-300 disabled:opacity-35`}>
                            <ArrowUp size={13} /> Up
                        </button>
                        <button type="button" disabled={!isEditing} onClick={handleSplitLoad} className={`${toolBtnBase} bg-white text-amber-700 border-gray-300 hover:bg-amber-50 hover:border-amber-300 disabled:opacity-35`}>
                            <Split size={13} /> Split
                        </button>
                        <button type="button" disabled={!isEditing} onClick={handleAddBelow} className={`${toolBtnBase} bg-white text-emerald-700 border-gray-300 hover:bg-emerald-50 hover:border-emerald-300 disabled:opacity-35`}>
                            <Plus size={13} /> Below
                        </button>
                        <button type="button" disabled={!isEditing || isLastStop} onClick={() => handleMove('down')} className={`${toolBtnBase} bg-white text-blue-700 border-gray-300 hover:bg-blue-50 hover:border-blue-300 disabled:opacity-35`}>
                            <ArrowDown size={13} /> Down
                        </button>
                        <button type="button" disabled={!isEditing} onClick={handleDeleteStop} className={`${toolBtnBase} bg-white text-red-600 border-gray-300 hover:bg-red-50 hover:border-red-300 disabled:opacity-35`}>
                            <Trash2 size={13} /> Delete
                        </button>
                    </div>
                )}

                <div className="overflow-y-auto p-3 space-y-2.5 flex-1">
                    {stops.map((stop) => {
                        const hasIssue = Object.keys(issues).some((key) => key.startsWith(stopField(stop.id, '')));
                        const stopBadgeStatus = stop.actualOut
                            ? 'CLEARED'
                            : stop.actualIn
                              ? 'ARRIVED'
                              : 'PENDING';
                        return (
                            <div
                                key={stop.id}
                                onClick={() => setSelectedId(stop.id)}
                                className={`relative p-3 rounded-md border cursor-pointer transition-all ${
                                    currentStop.id === stop.id
                                        ? 'bg-white border-blue-600 ring-1 ring-blue-600 shadow-md'
                                        : 'bg-white border-gray-300 hover:border-gray-400'
                                }`}
                            >
                                <div className="flex justify-between gap-2">
                                    <div className="flex flex-col gap-0.5 overflow-hidden">
                                        <div className="flex items-center gap-2 mb-0.5">
                                            <span
                                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded text-white ${
                                                    String(stop.type).includes('PU')
                                                        ? 'bg-emerald-600'
                                                        : 'bg-rose-600'
                                                }`}
                                            >
                                                {stop.type} #{stop.sequence}
                                            </span>
                                            <span
                                                className={`text-[10px] font-bold px-1.5 rounded border uppercase ${
                                                    stopBadgeStatus === 'CLEARED'
                                                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                                        : stopBadgeStatus === 'ARRIVED'
                                                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                                                          : 'bg-gray-100 text-gray-500 border-gray-200'
                                                }`}
                                            >
                                                {stopBadgeStatus}
                                            </span>
                                            {hasIssue && (
                                                <span className="text-[10px] font-bold px-1.5 rounded bg-red-600 text-white">
                                                    Error
                                                </span>
                                            )}
                                            {stop.isStrict && (
                                                <span className="text-[9px] font-bold px-1.5 rounded bg-red-100 text-red-700">
                                                    FIX
                                                </span>
                                            )}
                                        </div>
                                        <div className="font-bold text-slate-900 text-xs truncate">
                                            {stop.country || 'RO'}-{stop.zip || '—'} {stop.city || 'Select City'}
                                        </div>
                                        <div className="text-[11px] text-gray-500 truncate">
                                            {stop.name || stop.address || '—'}
                                        </div>
                                    </div>

                                    <div className="flex flex-col justify-between items-end text-right shrink-0">
                                        <div className="text-xs font-semibold text-slate-800">
                                            {stop.dateFrom} {stop.timeFrom}
                                        </div>
                                        <div className="text-[11px] font-bold text-slate-600 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                                            {stop.sequence === 1
                                                ? 'Origin'
                                                : stop.miles > 0
                                                  ? `+${stop.miles} km`
                                                  : '0 km'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* RIGHT COMPACT STOP DETAILS */}
            <div className="flex-1 bg-white overflow-y-auto flex flex-col">
                {/* Single-row top control bar (Type + Saved Hub Search + Strict Appt inline!) */}
                <div className="sticky top-0 bg-gray-50 border-b border-gray-300 px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 shrink-0 z-10">
                    <div className="flex items-center gap-3">
                        <span
                            className={`text-white text-xs font-bold px-2 py-1 rounded ${
                                String(currentStop.type).includes('PU') ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                        >
                            Stop #{currentStop.sequence}
                        </span>
                        <select
                            disabled={!isEditing || isFirstStop || isLastStop}
                            className="h-9 px-2.5 border border-gray-300 rounded-md text-xs font-bold bg-white w-36"
                            value={currentStop.type}
                            onChange={(e) => updateField('type', e.target.value)}
                        >
                            <option value="PU">Pickup (PU)</option>
                            <option value="DEL">Delivery (DEL)</option>
                            <option value="SPLIT-PU">Split Pickup</option>
                            <option value="SPLIT-DROP">Split Drop</option>
                        </select>
                        <FieldError message={issueFor('type')} />

                        <button
                            type="button"
                            disabled={!isEditing}
                            onClick={() => setLocModalOpen(true)}
                            className="h-9 px-3.5 flex items-center gap-2 bg-white border border-gray-300 rounded-md text-xs font-bold text-slate-800 hover:border-blue-600 hover:text-blue-600 transition-colors disabled:opacity-50"
                        >
                            <Search size={14} /> Frequent Hubs
                        </button>
                    </div>

                    <div className="flex items-center gap-5">
                        {isEditing && (
                            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={!!currentStop.saveToFrequent}
                                    onChange={(e) => updateField('saveToFrequent', e.target.checked)}
                                    className="rounded"
                                />
                                <BookmarkPlus size={14} className="text-blue-600" />
                                Save to Frequent Hubs
                            </label>
                        )}

                        <div
                            className={`flex items-center gap-2 select-none ${isEditing ? 'cursor-pointer' : 'opacity-60'}`}
                            onClick={() => isEditing && updateField('isStrict', !currentStop.isStrict)}
                        >
                            <span className="text-xs font-bold uppercase text-slate-600">Strict Appt</span>
                            <div
                                className={`w-9 h-5 rounded-full relative transition-colors border ${
                                    currentStop.isStrict ? 'bg-red-600 border-red-700' : 'bg-gray-300 border-gray-400'
                                }`}
                            >
                                <div
                                    className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 bg-white rounded-full shadow-sm transition-transform ${
                                        currentStop.isStrict ? 'translate-x-4' : ''
                                    }`}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4 space-y-4">
                    {/* COMPACT TWO-COLUMN ADDRESS & SCHEDULE (Placeholders instead of stacked field labels) */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Left: Compact European Address Block */}
                        <div className="p-4 rounded-lg border border-gray-200 bg-gray-50/50 space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className={sectionTitle}>Location &amp; European Postal Address</span>
                                {postalHint && (
                                    <span className="text-[11px] font-bold text-emerald-600">{postalHint}</span>
                                )}
                            </div>

                            <div className="flex gap-2">
                                <Field label="Country *" error={issueFor('country')} className="w-[68px] shrink-0">
                                    <select
                                        disabled={!isEditing}
                                        data-field={stopField(currentStop.id, 'country')}
                                        value={currentStop.country || 'RO'}
                                        onChange={(e) => handleCountryChange(e.target.value)}
                                        aria-label="Country"
                                        className={inputClass}
                                    >
                                        {EU_COUNTRIES.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="Postal code *" error={issueFor('zip')} className="w-[96px] shrink-0">
                                    <input
                                        disabled={!isEditing}
                                        type="text"
                                        data-field={stopField(currentStop.id, 'zip')}
                                        aria-label="Postal Code"
                                        value={currentStop.zip}
                                        onChange={(e) => changeAddressKey({ zip: e.target.value })}
                                        onBlur={() => currentStop.latitude == null && resolvePostalCode()}
                                        onKeyDown={(e) => e.key === 'Enter' && resolvePostalCode()}
                                        className={inputClass}
                                    />
                                </Field>
                                <Field label="City *" error={issueFor('city')} className="flex-1">
                                    <input
                                        disabled={!isEditing}
                                        type="text"
                                        data-field={stopField(currentStop.id, 'city')}
                                        aria-label="City"
                                        value={currentStop.city}
                                        onChange={(e) => updateField('city', e.target.value)}
                                        className={inputClass}
                                    />
                                </Field>
                            </div>

                            <Field label="Company or location name">
                                <input
                                    disabled={!isEditing}
                                    type="text"
                                    placeholder="Optional for one-off stops"
                                    aria-label="Location Name"
                                    className={inputClass}
                                    value={currentStop.name}
                                    onChange={(e) => updateField('name', e.target.value)}
                                />
                            </Field>

                            <div className="grid grid-cols-3 gap-2">
                                <Field label="Street and number *" error={issueFor('address')} className="col-span-2">
                                    <input
                                        disabled={!isEditing}
                                        type="text"
                                        data-field={stopField(currentStop.id, 'address')}
                                        aria-label="Address 1"
                                        className={inputClass}
                                        value={currentStop.address}
                                        onChange={(e) => updateField('address', e.target.value)}
                                    />
                                </Field>
                                <Field label="Ramp / gate">
                                    <input
                                        disabled={!isEditing}
                                        type="text"
                                        aria-label="Address 2"
                                        className={inputClass}
                                        value={currentStop.address2 || ''}
                                        onChange={(e) => updateField('address2', e.target.value)}
                                    />
                                </Field>
                            </div>
                        </div>

                        {/* Right: Compact Schedule & Site Contact */}
                        <div className="p-4 rounded-lg border border-gray-200 bg-gray-50/50 space-y-2.5">
                            <span className={sectionTitle}>Time Window &amp; Ramp Contact</span>

                            <div className="grid grid-cols-[1.35fr_1fr_1.35fr_1fr] gap-2">
                                {SCHEDULE_FIELDS.map(({ field, label, placeholder, normalize }) => (
                                    <Field key={field} label={label} error={issueFor(field)}>
                                        <input
                                            disabled={!isEditing}
                                            type="text"
                                            data-field={stopField(currentStop.id, field)}
                                            aria-label={label}
                                            className={strictInputClass}
                                            placeholder={placeholder}
                                            value={currentStop[field]}
                                            onChange={(e) => updateField(field, e.target.value)}
                                            onBlur={(e) => updateField(field, normalize(e.target.value))}
                                        />
                                    </Field>
                                ))}
                            </div>

                            <Field label="Contact person">
                                <input
                                    disabled={!isEditing}
                                    type="text"
                                    className={inputClass}
                                    value={currentStop.contactName}
                                    onChange={(e) => updateField('contactName', e.target.value)}
                                />
                            </Field>

                            <div className="grid grid-cols-2 gap-2">
                                <Field label="Phone">
                                    <input
                                        disabled={!isEditing}
                                        type="tel"
                                        placeholder="+40..."
                                        className={inputClass}
                                        value={currentStop.phone}
                                        onChange={(e) => updateField('phone', e.target.value)}
                                    />
                                </Field>
                                <Field label="Email">
                                    <input
                                        disabled={!isEditing}
                                        type="text"
                                        className={inputClass}
                                        value={currentStop.email}
                                        onChange={(e) => updateField('email', e.target.value)}
                                    />
                                </Field>
                            </div>
                        </div>
                    </div>

                    {/* REFERENCES & INSTRUCTIONS TABLES */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <span className={sectionTitle}>Stop References (CMR / Pickup / Customs)</span>
                                <button type="button" disabled={!isEditing} onClick={addRef} className={addTableBtn}>
                                    <Plus size={12} /> Add Ref
                                </button>
                            </div>
                            <div className="border border-gray-300 rounded-md overflow-hidden">
                                <table className="w-full text-xs">
                                    <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                        <tr>
                                            <th className="px-2.5 py-2 text-left border-r border-gray-300">Type</th>
                                            <th className="px-2.5 py-2 text-left border-r border-gray-300">Reference #</th>
                                            <th className="px-2.5 py-2 text-left border-r border-gray-300 w-24">Units</th>
                                            <th className="w-8" />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 bg-white">
                                        {(currentStop.refs || []).map((r) => (
                                            <tr key={r.id}>
                                                <td className="p-0 border-r border-gray-200">
                                                    <input
                                                        disabled={!isEditing}
                                                        placeholder="CMR #"
                                                        className="w-full px-2.5 py-2 border-none bg-transparent outline-none font-medium"
                                                        value={r.type}
                                                        onChange={(e) => updateRefField(r.id, 'type', e.target.value)}
                                                    />
                                                </td>
                                                <td className="p-0 border-r border-gray-200">
                                                    <input
                                                        disabled={!isEditing}
                                                        placeholder="Value"
                                                        className="w-full px-2.5 py-2 border-none bg-transparent outline-none font-bold"
                                                        value={r.value}
                                                        onChange={(e) => updateRefField(r.id, 'value', e.target.value)}
                                                    />
                                                </td>
                                                <td className="p-0 border-r border-gray-200">
                                                    <input
                                                        disabled={!isEditing}
                                                        placeholder="33 PAL"
                                                        className="w-full px-2.5 py-2 border-none bg-transparent outline-none"
                                                        value={r.units}
                                                        onChange={(e) => updateRefField(r.id, 'units', e.target.value)}
                                                    />
                                                </td>
                                                <td className="p-0 text-center">
                                                    <button
                                                        type="button"
                                                        disabled={!isEditing}
                                                        onClick={() => deleteRef(r.id)}
                                                        className="text-gray-400 hover:text-red-600 disabled:opacity-0 p-1"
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

                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <span className={sectionTitle}>Ramp &amp; Driver Instructions</span>
                                <button type="button" disabled={!isEditing} onClick={addComment} className={addTableBtn}>
                                    <Plus size={12} /> Add Note
                                </button>
                            </div>
                            <div className="border border-gray-300 rounded-md overflow-hidden">
                                <table className="w-full text-xs">
                                    <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                        <tr>
                                            <th className="px-2.5 py-2 text-left border-r border-gray-300 w-28">Audience</th>
                                            <th className="px-2.5 py-2 text-left">Instruction</th>
                                            <th className="w-8" />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 bg-white">
                                        {(currentStop.comments || []).map((c) => (
                                            <tr key={c.id}>
                                                <td className="p-0 border-r border-gray-200">
                                                    <select
                                                        disabled={!isEditing}
                                                        className="w-full px-2 py-2 border-none bg-transparent outline-none font-semibold text-xs"
                                                        value={c.type}
                                                        onChange={(e) => updateCommentField(c.id, 'type', e.target.value)}
                                                    >
                                                        <option>Driver Note</option>
                                                        <option>Internal</option>
                                                        <option>Billing</option>
                                                        <option>Customer</option>
                                                    </select>
                                                </td>
                                                <td className="p-0 border-r border-gray-200">
                                                    <input
                                                        disabled={!isEditing}
                                                        placeholder="Instruction text..."
                                                        className="w-full px-2.5 py-2 border-none bg-transparent outline-none"
                                                        value={c.text}
                                                        onChange={(e) => updateCommentField(c.id, 'text', e.target.value)}
                                                    />
                                                </td>
                                                <td className="p-0 text-center">
                                                    <button
                                                        type="button"
                                                        disabled={!isEditing}
                                                        onClick={() => deleteComment(c.id)}
                                                        className="text-gray-400 hover:text-red-600 disabled:opacity-0 p-1"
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

            <LocationSearchModal
                isOpen={isLocModalOpen}
                onClose={() => setLocModalOpen(false)}
                onSelect={handleLocationSelect}
            />
        </div>
    );
}
