import { useEffect, useMemo, useState } from 'react';
import {
    Check,
    Clock,
    AlertTriangle,
    MapPin,
    Navigation,
    RotateCcw,
    Zap,
    ArrowRight,
    Calendar,
    CheckCircle2,
    Truck,
    ExternalLink,
    Edit3,
    Phone,
    User,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api, parseApiError } from '../../services/api';
import {
    combineDateTime,
    splitDateTime,
    processDateShortcut,
    processTimeShortcut,
    isValidTmsDate,
    isValidTmsTime,
    dateTimeToMs,
    sortableTmsMs,
    formatDateDdMmYy,
    formatTimeHhMm,
    parseTmsDateTime,
} from '../../utils/scheduleShortcuts';

export interface PowerUnitForDispatch {
    id: number;
    name: string;
    truck: string;
    trailer?: string;
    trailerType?: string;
    driver1?: string;
    driver2?: string;
}

interface ActiveDispatchModalProps {
    isOpen: boolean;
    onClose: () => void;
    powerUnit: PowerUnitForDispatch | null;
    orders: any[];
    onRefresh: () => void | Promise<void>;
    onOpenOrder?: (orderId: number) => void;
}

function getSortedStops(order: any): any[] {
    return [...(order?.stops || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
}

function formatStopLocation(stop: any): string {
    if (!stop) return '—';
    const country = (stop.country || 'RO').toUpperCase();
    const zip = stop.postalCode || stop.zip_code || stop.zipCode || '';
    const city = stop.city || '';
    return zip ? `${country}-${zip} ${city}`.trim() : `${country} · ${city}`.trim();
}

function formatShortCity(stop: any): string {
    if (!stop) return '—';
    const country = (stop.country || 'RO').toUpperCase();
    const city = stop.city || '—';
    return `${country}-${city}`;
}

function computeDwellLabel(inDateOrFull?: string | null, inTime?: string, outDateOrFull?: string | null, outTime?: string) {
    const msIn = inTime !== undefined ? dateTimeToMs(inDateOrFull, inTime) : dateTimeToMs(inDateOrFull);
    const msOut = outTime !== undefined ? dateTimeToMs(outDateOrFull, outTime) : dateTimeToMs(outDateOrFull);
    if (Number.isNaN(msIn) || Number.isNaN(msOut) || msOut < msIn) return null;
    const totalMin = Math.round((msOut - msIn) / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    const text = h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
    return { text, totalMin, isDemurrageRisk: totalMin > 120 };
}

function getOrderDeliveredAt(order: any): string {
    const stops = getSortedStops(order);
    const last = stops[stops.length - 1];
    if (!last) return '—';
    return (
        last.actualOut ||
        last.actual_out ||
        `${last.dateTill || last.date_till || last.dateFrom || last.date_from || ''} ${last.timeTill || last.time_till || ''}`.trim() ||
        '—'
    );
}

export function ActiveDispatchModal({
    isOpen,
    onClose,
    powerUnit,
    orders,
    onRefresh,
    onOpenOrder,
}: ActiveDispatchModalProps) {
    const [viewedOrderId, setViewedOrderId] = useState<number | null>(null);
    const [manualEditStopId, setManualEditStopId] = useState<number | null>(null);

    const [inDate, setInDate] = useState('');
    const [inTime, setInTime] = useState('');
    const [outDate, setOutDate] = useState('');
    const [outTime, setOutTime] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [saving, setSaving] = useState(false);

    const unitTruck = powerUnit ? powerUnit.truck || powerUnit.name : '';

    // 1. Last Delivered Order ("Ce a fost")
    const lastDeliveredOrder = useMemo(() => {
        if (!unitTruck) return null;
        const delivered = orders
            .filter(
                (o) =>
                    (o.truck || '').trim() === unitTruck.trim() &&
                    (o.status || '').toUpperCase() === 'DELIVERED'
            )
            .sort((a, b) => sortableTmsMs(getOrderDeliveredAt(b), undefined, 0) - sortableTmsMs(getOrderDeliveredAt(a), undefined, 0));
        return delivered[0] || null;
    }, [orders, unitTruck]);

    // 2. Active & Preassigned Orders ("Ce face acum" + "Ce are preassigned")
    const assignedOrders = useMemo(() => {
        if (!unitTruck) return [];
        return orders
            .filter(
                (o) =>
                    (o.truck || '').trim() === unitTruck.trim() &&
                    ['IN PROGRESS', 'PREASSIGNED'].includes((o.status || '').toUpperCase())
            )
            .sort((a, b) => {
                if (a.status === 'IN PROGRESS' && b.status !== 'IN PROGRESS') return -1;
                if (b.status === 'IN PROGRESS' && a.status !== 'IN PROGRESS') return 1;
                const sA = getSortedStops(a);
                const sB = getSortedStops(b);
                const msA = sortableTmsMs(sA[0]?.dateFrom || sA[0]?.date_from, sA[0]?.timeFrom || sA[0]?.time_from);
                const msB = sortableTmsMs(sB[0]?.dateFrom || sB[0]?.date_from, sB[0]?.timeFrom || sB[0]?.time_from);
                return msA - msB;
            });
    }, [orders, unitTruck]);

    const primaryOrder = assignedOrders[0] || null;
    const preassignedQueue = assignedOrders.slice(1);

    // Keep viewedOrderId synced to primaryOrder when modal opens or primaryOrder changes
    useEffect(() => {
        if (!isOpen) {
            setManualEditStopId(null);
            setErrorMsg('');
            return;
        }
        if (primaryOrder) {
            setViewedOrderId((prev) => {
                const allChainIds = [
                    lastDeliveredOrder?.id,
                    ...assignedOrders.map((o) => o.id),
                ].filter(Boolean);
                if (prev && allChainIds.includes(prev)) return prev;
                return primaryOrder.id;
            });
        } else if (lastDeliveredOrder) {
            setViewedOrderId(lastDeliveredOrder.id);
        } else {
            setViewedOrderId(null);
        }
    }, [isOpen, primaryOrder, lastDeliveredOrder, assignedOrders]);

    const viewedOrder = useMemo(() => {
        if (!viewedOrderId) return primaryOrder || lastDeliveredOrder || null;
        return orders.find((o) => o.id === viewedOrderId) || primaryOrder || lastDeliveredOrder || null;
    }, [orders, viewedOrderId, primaryOrder, lastDeliveredOrder]);

    const isViewingPrimary = !!(viewedOrder && primaryOrder && viewedOrder.id === primaryOrder.id);
    const viewedStops = useMemo(() => (viewedOrder ? getSortedStops(viewedOrder) : []), [viewedOrder]);

    // Identify the Spotlight / Focus Stop on the primary active order:
    // First stop without actualOut (either already Checked-In waiting for Check-Out, or Next Upcoming Stop)
    const focusStopIndex = useMemo(() => {
        if (!isViewingPrimary) return -1;
        return viewedStops.findIndex((s) => !(s.actualOut || s.actual_out));
    }, [isViewingPrimary, viewedStops]);

    const activeEditingStop = useMemo(() => {
        if (!isViewingPrimary) return null;
        if (manualEditStopId !== null) {
            return viewedStops.find((s) => s.id === manualEditStopId) || null;
        }
        if (focusStopIndex >= 0) {
            return viewedStops[focusStopIndex] || null;
        }
        return null;
    }, [isViewingPrimary, manualEditStopId, focusStopIndex, viewedStops]);

    // Sync input fields whenever the active editing stop changes
    useEffect(() => {
        setErrorMsg('');
        if (!activeEditingStop) {
            setInDate('');
            setInTime('');
            setOutDate('');
            setOutTime('');
            return;
        }
        const splitIn = splitDateTime(activeEditingStop.actualIn || activeEditingStop.actual_in || '');
        const splitOut = splitDateTime(activeEditingStop.actualOut || activeEditingStop.actual_out || '');
        setInDate(splitIn.date);
        setInTime(splitIn.time);
        setOutDate(splitOut.date);
        setOutTime(splitOut.time);
    }, [activeEditingStop?.id, activeEditingStop?.actualIn, activeEditingStop?.actual_in, activeEditingStop?.actualOut, activeEditingStop?.actual_out]);

    if (!isOpen || !powerUnit) return null;

    const getNowParts = () => {
        const now = new Date();
        return { date: formatDateDdMmYy(now), time: formatTimeHhMm(now) };
    };

    const fillInNow = () => {
        const { date, time } = getNowParts();
        setInDate(date);
        setInTime(time);
        setErrorMsg('');
    };

    const fillInScheduled = (stop: any) => {
        const d = processDateShortcut(stop.dateFrom || stop.date_from || '');
        const t = processTimeShortcut(stop.timeFrom || stop.time_from || '08:00');
        setInDate(d);
        setInTime(t);
        setErrorMsg('');
    };

    const fillOutNow = () => {
        const { date, time } = getNowParts();
        if (!inDate && !inTime) {
            setInDate(date);
            setInTime(time);
        }
        setOutDate(date);
        setOutTime(time);
        setErrorMsg('');
    };

    const fillOutPlusHours = (hours: number) => {
        const base = parseTmsDateTime(inDate, inTime);
        if (!base) {
            setErrorMsg("Completați mai întâi 'Sosire (Actual In)' pentru a adăuga automat ore la plecare.");
            return;
        }
        const target = new Date(base.getTime() + hours * 3600 * 1000);
        setOutDate(formatDateDdMmYy(target));
        setOutTime(formatTimeHhMm(target));
        setErrorMsg('');
    };

    const validateAndPersist = async (
        stop: any,
        stopIndex: number,
        rawInDate: string,
        rawInTime: string,
        rawOutDate: string,
        rawOutTime: string
    ) => {
        const normInDate = processDateShortcut(rawInDate);
        const normInTime = processTimeShortcut(rawInTime);
        const normOutDate = processDateShortcut(rawOutDate);
        const normOutTime = processTimeShortcut(rawOutTime);

        setInDate(normInDate);
        setInTime(normInTime);
        setOutDate(normOutDate);
        setOutTime(normOutTime);

        if ((normInDate && !normInTime) || (!normInDate && normInTime)) {
            setErrorMsg("Completați atât data (dd/mm/yy) cât și ora (HH:mm) pentru 'Sosire (Actual In)'.");
            return;
        }
        if ((normOutDate && !normOutTime) || (!normOutDate && normOutTime)) {
            setErrorMsg("Completați atât data (dd/mm/yy) cât și ora (HH:mm) pentru 'Plecare (Actual Out)'.");
            return;
        }
        if (normInDate && (!isValidTmsDate(normInDate) || !isValidTmsTime(normInTime))) {
            setErrorMsg("Format invalid la 'Sosire'. Folosiți dd/mm/yy și HH:mm (ex: 27/11/26 și 08:30).");
            return;
        }
        if (normOutDate && (!isValidTmsDate(normOutDate) || !isValidTmsTime(normOutTime))) {
            setErrorMsg("Format invalid la 'Plecare'. Folosiți dd/mm/yy și HH:mm (ex: 27/11/26 și 10:15).");
            return;
        }

        const finalIn = normInDate ? combineDateTime(normInDate, normInTime) : null;
        const finalOut = normOutDate ? combineDateTime(normOutDate, normOutTime) : null;

        if (finalOut && !finalIn) {
            setErrorMsg('Nu puteți înregistra Plecarea (Check-Out) fără Sosire (Check-In).');
            return;
        }

        if (finalIn && finalOut) {
            const inMs = dateTimeToMs(normInDate, normInTime);
            const outMs = dateTimeToMs(normOutDate, normOutTime);
            if (!Number.isNaN(inMs) && !Number.isNaN(outMs) && outMs < inMs) {
                setErrorMsg("'Plecare (Actual Out)' nu poate fi cronologic înainte de 'Sosire (Actual In)'.");
                return;
            }
        }

        if (stopIndex > 0 && finalIn) {
            const prevStop = viewedStops[stopIndex - 1];
            const prevOut = prevStop?.actualOut || prevStop?.actual_out;
            if (!prevOut) {
                setErrorMsg(`Stopul anterior (#${stopIndex}) nu are încă Plecare (Check-Out) înregistrată.`);
                return;
            }
            const prevMs = dateTimeToMs(prevOut);
            const currInMs = dateTimeToMs(normInDate, normInTime);
            if (!Number.isNaN(prevMs) && !Number.isNaN(currInMs) && currInMs < prevMs) {
                setErrorMsg(
                    `Sosirea (${finalIn}) nu poate fi înaintea plecării de la Stop #${stopIndex} (${prevOut}).`
                );
                return;
            }
        }

        setSaving(true);
        try {
            await api.updateStopActuals(stop.id, finalIn, finalOut);
            setManualEditStopId(null);
            setErrorMsg('');
            await onRefresh();
        } catch (err: unknown) {
            setErrorMsg('Eroare la salvare: ' + parseApiError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleInstantCheckInNow = (stop: any, stopIndex: number) => {
        const { date, time } = getNowParts();
        validateAndPersist(stop, stopIndex, date, time, '', '');
    };

    const handleInstantCheckOutNow = (stop: any, stopIndex: number) => {
        const { date, time } = getNowParts();
        const useInD = inDate || splitDateTime(stop.actualIn || stop.actual_in || '').date || date;
        const useInT = inTime || splitDateTime(stop.actualIn || stop.actual_in || '').time || time;
        validateAndPersist(stop, stopIndex, useInD, useInT, date, time);
    };

    const liveDwellPreview = computeDwellLabel(inDate, inTime, outDate, outTime);

    const timeInputClass =
        'h-9 px-2.5 border border-gray-300 rounded-md text-xs font-mono font-bold text-slate-900 bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-300 outline-none w-full';
    const quickPillClass =
        'px-2 py-1 rounded text-[10px] font-bold border transition-colors inline-flex items-center gap-1 cursor-pointer';

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Dispatch & Execution Console — Camion ${unitTruck}`}
            size="2xl"
        >
            <div className="flex flex-col h-[720px] max-h-[84vh] bg-gray-100">
                {/* 1. UNIT ASSET BAR + LOAD CHAIN ("CE A FOST -> CE FACE -> CE ARE PREASSIGNED") */}
                <div className="bg-white border-b border-gray-300 px-5 py-3.5 shrink-0 space-y-3 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-4 text-xs">
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-blue-50 border border-blue-200">
                                <Truck size={15} className="text-blue-600" />
                                <span className="font-extrabold text-slate-900">Camion {unitTruck}</span>
                                <span className="text-gray-400">|</span>
                                <span className="font-semibold text-slate-700">
                                    Remorcă:{' '}
                                    {powerUnit.trailer
                                        ? `${powerUnit.trailer} (${powerUnit.trailerType || 'EU'})`
                                        : 'Solo'}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                                <User size={14} className="text-gray-400" />
                                <span>
                                    {powerUnit.driver1 || 'Fără șofer'}
                                    {powerUnit.driver2 ? ` + ${powerUnit.driver2}` : ''}
                                </span>
                            </div>
                        </div>

                        {viewedOrder && onOpenOrder && (
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onOpenOrder(viewedOrder.id);
                                }}
                                className="px-3 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-blue-700 inline-flex items-center gap-1.5"
                            >
                                <ExternalLink size={13} /> Deschide #{viewedOrder.orderNumber || viewedOrder.order_number} în Order Entry
                            </button>
                        )}
                    </div>

                    {/* CONNECTED LOAD CHAIN STRIP */}
                    <div>
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 mb-1.5">
                            Lanțul de Curse al Unității (Istoric recent → Cursă activă → Preassigned)
                        </div>
                        <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
                            {/* PAST: Last Delivered Load */}
                            {lastDeliveredOrder ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setViewedOrderId(lastDeliveredOrder.id);
                                        setManualEditStopId(null);
                                    }}
                                    className={`text-left min-w-[220px] max-w-[250px] p-2.5 rounded-lg border transition-all shrink-0 ${
                                        viewedOrder?.id === lastDeliveredOrder.id
                                            ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/30'
                                            : 'border-gray-300 bg-gray-50 hover:border-gray-400 opacity-85 hover:opacity-100'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1 mb-1">
                                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                                            <CheckCircle2 size={10} /> Ce a fost (Livrat)
                                        </span>
                                        <span className="text-xs font-extrabold text-slate-800">
                                            #{lastDeliveredOrder.orderNumber || lastDeliveredOrder.order_number}
                                        </span>
                                    </div>
                                    <div className="text-[11px] font-bold text-slate-800 truncate">
                                        {(() => {
                                            const s = getSortedStops(lastDeliveredOrder);
                                            return `${formatShortCity(s[0])} → ${formatShortCity(s[s.length - 1])}`;
                                        })()}
                                    </div>
                                    <div className="text-[10px] text-gray-500 mt-0.5 truncate">
                                        Liber din: {getOrderDeliveredAt(lastDeliveredOrder)}
                                    </div>
                                </button>
                            ) : (
                                <div className="min-w-[180px] p-2.5 rounded-lg border border-dashed border-gray-300 bg-gray-50 flex flex-col justify-center text-[11px] text-gray-400 shrink-0">
                                    <span className="font-bold uppercase text-[9px]">Ce a fost</span>
                                    <span>Fără cursă anterioară livrată</span>
                                </div>
                            )}

                            <div className="flex items-center text-gray-400 shrink-0 px-0.5">
                                <ArrowRight size={16} />
                            </div>

                            {/* PRESENT: Current / Primary Load */}
                            {primaryOrder ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setViewedOrderId(primaryOrder.id);
                                        setManualEditStopId(null);
                                    }}
                                    className={`text-left min-w-[255px] max-w-[290px] p-2.5 rounded-lg border-2 transition-all shrink-0 ${
                                        viewedOrder?.id === primaryOrder.id
                                            ? 'border-blue-600 bg-blue-50 shadow-sm'
                                            : 'border-blue-300 bg-white hover:border-blue-500'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <span
                                            className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${
                                                primaryOrder.status === 'IN PROGRESS'
                                                    ? 'bg-blue-100 text-blue-800 border-blue-200'
                                                    : 'bg-amber-100 text-amber-800 border-amber-200'
                                            }`}
                                        >
                                            {primaryOrder.status === 'IN PROGRESS'
                                                ? '● Ce face acum (Activ)'
                                                : '▶ Urmează să înceapă'}
                                        </span>
                                        <span className="text-xs font-extrabold text-blue-700">
                                            #{primaryOrder.orderNumber || primaryOrder.order_number}
                                        </span>
                                    </div>
                                    <div className="text-[11px] font-extrabold text-slate-900 truncate">
                                        {(() => {
                                            const s = getSortedStops(primaryOrder);
                                            const done = s.filter((st) => st.actualOut || st.actual_out).length;
                                            return `${formatShortCity(s[0])} → ${formatShortCity(s[s.length - 1])} (${done}/${s.length})`;
                                        })()}
                                    </div>
                                    <div className="text-[10px] text-gray-600 mt-0.5 truncate">
                                        {primaryOrder.customer}
                                    </div>
                                </button>
                            ) : (
                                <div className="min-w-[220px] p-2.5 rounded-lg border-2 border-dashed border-emerald-300 bg-emerald-50/60 flex flex-col justify-center text-xs shrink-0">
                                    <span className="font-extrabold text-emerald-800 uppercase text-[10px]">
                                        ● Unitate Disponibilă (AVAILABLE)
                                    </span>
                                    <span className="text-[11px] text-gray-600">Nicio cursă activă alocată momentan</span>
                                </div>
                            )}

                            {/* FUTURE: Preassigned Queue */}
                            {preassignedQueue.length > 0 ? (
                                preassignedQueue.map((qOrder, qIdx) => {
                                    const qStops = getSortedStops(qOrder);
                                    const isSelectedQ = viewedOrder?.id === qOrder.id;
                                    return (
                                        <div key={qOrder.id} className="flex items-stretch gap-2 shrink-0">
                                            <div className="flex items-center text-gray-400 px-0.5">
                                                <ArrowRight size={16} />
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setViewedOrderId(qOrder.id);
                                                    setManualEditStopId(null);
                                                }}
                                                className={`text-left min-w-[225px] max-w-[255px] p-2.5 rounded-lg border transition-all ${
                                                    isSelectedQ
                                                        ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-500/30'
                                                        : 'border-gray-300 bg-white hover:border-amber-400'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-1 mb-1">
                                                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                                        Preassigned #{qIdx + 1}
                                                    </span>
                                                    <span className="text-xs font-extrabold text-slate-800">
                                                        #{qOrder.orderNumber || qOrder.order_number}
                                                    </span>
                                                </div>
                                                <div className="text-[11px] font-bold text-slate-800 truncate">
                                                    {formatShortCity(qStops[0])} → {formatShortCity(qStops[qStops.length - 1])}
                                                </div>
                                                <div className="text-[10px] text-gray-500 mt-0.5 truncate">
                                                    PU: {qStops[0]?.dateFrom || qStops[0]?.date_from || '—'}{' '}
                                                    {qStops[0]?.timeFrom || qStops[0]?.time_from || ''}
                                                </div>
                                            </button>
                                        </div>
                                    );
                                })
                            ) : (
                                <>
                                    <div className="flex items-center text-gray-400 shrink-0 px-0.5">
                                        <ArrowRight size={16} />
                                    </div>
                                    <div className="min-w-[185px] p-2.5 rounded-lg border border-dashed border-gray-300 bg-gray-50 flex flex-col justify-center text-[11px] text-gray-400 shrink-0">
                                        <span className="font-bold uppercase text-[9px]">Preassigned</span>
                                        <span>Nicio cursă următoare în coadă</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* 2. STOP EXECUTION TIMELINE BODY */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                    {!viewedOrder ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 py-16">
                            <Truck size={36} className="text-gray-400 mb-2" />
                            <p className="text-sm font-bold text-slate-700">
                                Această unitate nu are curse active sau istorice înregistrate.
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Selectați o comandă din tabelul Order Planning și apăsați „Assign Unit”.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Non-primary preview banner if inspecting past or future preassigned load */}
                            {!isViewingPrimary && (
                                <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 flex items-center justify-between gap-3 text-xs">
                                    <div className="font-semibold text-amber-800">
                                        Vizualizați cursa{' '}
                                        <span className="font-extrabold">
                                            #{viewedOrder.orderNumber || viewedOrder.order_number} ({viewedOrder.status})
                                        </span>{' '}
                                        din lanțul camionului.
                                        {viewedOrder.status === 'PREASSIGNED' && primaryOrder
                                            ? ` Finalizați mai întâi cursa activă #${primaryOrder.orderNumber || primaryOrder.order_number} pentru a înregistra timpi aici.`
                                            : ''}
                                    </div>
                                    {primaryOrder && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setViewedOrderId(primaryOrder.id);
                                                setManualEditStopId(null);
                                            }}
                                            className="px-3 py-1.5 rounded-md bg-blue-600 text-white font-bold hover:bg-blue-700 shrink-0"
                                        >
                                            Revino la cursa activă #{primaryOrder.orderNumber || primaryOrder.order_number}
                                        </button>
                                    )}
                                </div>
                            )}

                            {errorMsg && (
                                <div className="p-3 bg-red-50 border border-red-300 text-red-700 text-xs font-bold rounded-lg flex gap-2 items-center shadow-sm">
                                    <AlertTriangle size={16} className="shrink-0" />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            {/* STOPS LIST: Compact Completed -> Large Spotlight Active -> Compact Upcoming */}
                            <div className="space-y-2.5">
                                {viewedStops.map((stop: any, idx: number) => {
                                    const actualInVal = stop.actualIn || stop.actual_in || '';
                                    const actualOutVal = stop.actualOut || stop.actual_out || '';
                                    const isCompleted = !!actualOutVal;
                                    const isArrived = !!actualInVal && !actualOutVal;
                                    const stopType = (stop.stopType || stop.stop_type || 'STOP').toUpperCase();
                                    const isStrict = !!(stop.isStrict || stop.is_strict);
                                    const distKm = Number(stop.distanceKm ?? stop.distance_km ?? 0);

                                    const isSpotlight =
                                        isViewingPrimary &&
                                        (manualEditStopId !== null
                                            ? manualEditStopId === stop.id
                                            : idx === focusStopIndex);

                                    // -------------------------------------------------------
                                    // TIER 2: LARGE HIGHLIGHTED SPOTLIGHT STOP (CURRENT / NEXT)
                                    // -------------------------------------------------------
                                    if (isSpotlight) {
                                        const prevStop = idx > 0 ? viewedStops[idx - 1] : null;
                                        const prevOutVal = prevStop ? prevStop.actualOut || prevStop.actual_out || '' : '';
                                        const schedFrom = `${stop.dateFrom || stop.date_from || '—'} ${stop.timeFrom || stop.time_from || ''}`.trim();
                                        const schedTill = `${stop.dateTill || stop.date_till || ''} ${stop.timeTill || stop.time_till || ''}`.trim();

                                        return (
                                            <div
                                                key={stop.id}
                                                className={`rounded-xl border-2 bg-white shadow-lg overflow-hidden transition-all ${
                                                    isArrived
                                                        ? 'border-amber-500'
                                                        : manualEditStopId === stop.id
                                                          ? 'border-indigo-500'
                                                          : 'border-blue-600'
                                                }`}
                                            >
                                                {/* Spotlight Top Status Ribbon */}
                                                <div
                                                    className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold ${
                                                        isArrived
                                                            ? 'bg-amber-500 text-white'
                                                            : manualEditStopId === stop.id
                                                              ? 'bg-indigo-600 text-white'
                                                              : 'bg-blue-600 text-white'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Navigation size={15} />
                                                        {manualEditStopId === stop.id ? (
                                                            <span>
                                                                CORECTARE TIMPI — STOP #{idx + 1} ({stopType})
                                                            </span>
                                                        ) : isArrived ? (
                                                            <span>
                                                                ȘOFER LA RAMPĂ (CHECK-IN LA {actualInVal}) — URMEAZĂ PLECARE (CHECK-OUT)
                                                            </span>
                                                        ) : (
                                                            <span>
                                                                URMĂTORUL STOP PE RUTĂ (#{idx + 1} · {stopType}) — AȘTEAPTĂ SOSIRE (CHECK-IN)
                                                            </span>
                                                        )}
                                                    </div>

                                                    {manualEditStopId === stop.id && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setManualEditStopId(null)}
                                                            className="px-2.5 py-0.5 rounded bg-white/20 hover:bg-white/30 text-white text-[11px]"
                                                        >
                                                            Închide editarea
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Spotlight Two-Column Content */}
                                                <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
                                                    {/* Left 5 cols: Highlighted Stop Information */}
                                                    <div className="lg:col-span-5 flex flex-col justify-between space-y-3 border-b lg:border-b-0 lg:border-r border-gray-200 pb-4 lg:pb-0 lg:pr-5">
                                                        <div className="space-y-2.5">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <span
                                                                    className={`px-2.5 py-0.5 rounded text-xs font-extrabold text-white ${
                                                                        stopType.includes('PU')
                                                                            ? 'bg-emerald-600'
                                                                            : 'bg-rose-600'
                                                                    }`}
                                                                >
                                                                    {stopType} #{idx + 1}
                                                                </span>
                                                                {isStrict && (
                                                                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-red-100 text-red-700 border border-red-300">
                                                                        STRICT APPT (FIX)
                                                                    </span>
                                                                )}
                                                                {idx > 0 && distKm > 0 && (
                                                                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-gray-100 text-slate-700 border border-gray-300">
                                                                        +{distKm} km
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div>
                                                                <div className="text-base font-extrabold text-slate-900">
                                                                    {formatStopLocation(stop)}
                                                                </div>
                                                                {(stop.locationName || stop.location_name) && (
                                                                    <div className="text-sm font-bold text-blue-700 mt-0.5">
                                                                        {stop.locationName || stop.location_name}
                                                                    </div>
                                                                )}
                                                                <div className="text-xs text-gray-600 mt-0.5">
                                                                    {stop.address1}
                                                                    {stop.address2 ? `, ${stop.address2}` : ''}
                                                                </div>
                                                            </div>

                                                            {/* Contextual Schedule & Chronology Box */}
                                                            <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 space-y-1.5 text-xs">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <span className="text-gray-500 font-semibold inline-flex items-center gap-1">
                                                                        <Calendar size={13} className="text-blue-600" />
                                                                        Fereastră programată:
                                                                    </span>
                                                                    <span className="font-mono font-bold text-slate-900">
                                                                        {schedFrom}
                                                                        {schedTill ? ` → ${schedTill}` : ''}
                                                                    </span>
                                                                </div>

                                                                {idx > 0 && (
                                                                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-200">
                                                                        <span className="text-gray-500 font-semibold">
                                                                            Plecare Stop #{idx}:
                                                                        </span>
                                                                        <span className="font-mono font-bold text-emerald-700">
                                                                            {prevOutVal || 'Neînregistrat'}
                                                                        </span>
                                                                    </div>
                                                                )}

                                                                {(stop.contactName || stop.contact_name || stop.phone) && (
                                                                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-200">
                                                                        <span className="text-gray-500 font-semibold inline-flex items-center gap-1">
                                                                            <Phone size={12} /> Contact rampă:
                                                                        </span>
                                                                        <span className="font-semibold text-slate-800 truncate">
                                                                            {[stop.contactName || stop.contact_name, stop.phone]
                                                                                .filter(Boolean)
                                                                                .join(' · ')}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {stop.notes && (
                                                            <div className="text-[11px] p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                                                                <span className="font-bold">Notă stop:</span> {stop.notes}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Right 7 cols: Convenient Date/Time Entry Menu + Instant "Now" Actions */}
                                                    <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                            {/* CHECK-IN BOX */}
                                                            <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200 space-y-2.5">
                                                                <div className="flex items-center justify-between gap-1">
                                                                    <span className="text-[11px] font-extrabold uppercase text-blue-700">
                                                                        1. Sosire (Check-In)
                                                                    </span>
                                                                    {(inDate || inTime) && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setInDate('');
                                                                                setInTime('');
                                                                                setOutDate('');
                                                                                setOutTime('');
                                                                            }}
                                                                            className="text-[10px] font-bold text-red-600 hover:underline inline-flex items-center gap-0.5"
                                                                        >
                                                                            <RotateCcw size={10} /> Șterge tot
                                                                        </button>
                                                                    )}
                                                                </div>

                                                                <div className="flex flex-wrap gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={fillInNow}
                                                                        className={`${quickPillClass} bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100`}
                                                                        title="Completează data și ora actuală"
                                                                    >
                                                                        <Zap size={11} /> Ora actuală (Acum)
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => fillInScheduled(stop)}
                                                                        className={`${quickPillClass} bg-white text-slate-700 border-gray-300 hover:bg-gray-100`}
                                                                        title="Copiază data și ora programată a stopului"
                                                                    >
                                                                        <Clock size={11} /> Ora programată
                                                                    </button>
                                                                </div>

                                                                <div className="grid grid-cols-5 gap-2">
                                                                    <div className="col-span-3">
                                                                        <label className="block text-[10px] font-bold text-gray-500 mb-0.5">
                                                                            Data (dd/mm/yy)
                                                                        </label>
                                                                        <input
                                                                            type="text"
                                                                            placeholder="dd/mm/yy"
                                                                            className={timeInputClass}
                                                                            value={inDate}
                                                                            onChange={(e) => setInDate(e.target.value)}
                                                                            onBlur={(e) => setInDate(processDateShortcut(e.target.value))}
                                                                        />
                                                                    </div>
                                                                    <div className="col-span-2">
                                                                        <label className="block text-[10px] font-bold text-gray-500 mb-0.5">
                                                                            Ora (HH:mm)
                                                                        </label>
                                                                        <input
                                                                            type="text"
                                                                            placeholder="HH:mm"
                                                                            className={timeInputClass}
                                                                            value={inTime}
                                                                            onChange={(e) => setInTime(e.target.value)}
                                                                            onBlur={(e) => setInTime(processTimeShortcut(e.target.value))}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* CHECK-OUT BOX */}
                                                            <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200 space-y-2.5">
                                                                <div className="flex items-center justify-between gap-1">
                                                                    <span className="text-[11px] font-extrabold uppercase text-emerald-700">
                                                                        2. Plecare (Check-Out)
                                                                    </span>
                                                                    {(outDate || outTime) && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setOutDate('');
                                                                                setOutTime('');
                                                                            }}
                                                                            className="text-[10px] font-bold text-red-600 hover:underline inline-flex items-center gap-0.5"
                                                                        >
                                                                            <RotateCcw size={10} /> Șterge Out
                                                                        </button>
                                                                    )}
                                                                </div>

                                                                <div className="flex flex-wrap gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={fillOutNow}
                                                                        className={`${quickPillClass} bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100`}
                                                                        title="Completează data și ora actuală la plecare"
                                                                    >
                                                                        <Zap size={11} /> Ora actuală (Acum)
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => fillOutPlusHours(1)}
                                                                        className={`${quickPillClass} bg-white text-slate-700 border-gray-300 hover:bg-gray-100`}
                                                                        title="Setează Plecarea la +1 oră după Sosire"
                                                                    >
                                                                        +1h
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => fillOutPlusHours(2)}
                                                                        className={`${quickPillClass} bg-white text-slate-700 border-gray-300 hover:bg-gray-100`}
                                                                        title="Setează Plecarea la +2 ore după Sosire"
                                                                    >
                                                                        +2h
                                                                    </button>
                                                                </div>

                                                                <div className="grid grid-cols-5 gap-2">
                                                                    <div className="col-span-3">
                                                                        <label className="block text-[10px] font-bold text-gray-500 mb-0.5">
                                                                            Data (dd/mm/yy)
                                                                        </label>
                                                                        <input
                                                                            type="text"
                                                                            placeholder="dd/mm/yy"
                                                                            className={timeInputClass}
                                                                            value={outDate}
                                                                            onChange={(e) => setOutDate(e.target.value)}
                                                                            onBlur={(e) => setOutDate(processDateShortcut(e.target.value))}
                                                                        />
                                                                    </div>
                                                                    <div className="col-span-2">
                                                                        <label className="block text-[10px] font-bold text-gray-500 mb-0.5">
                                                                            Ora (HH:mm)
                                                                        </label>
                                                                        <input
                                                                            type="text"
                                                                            placeholder="HH:mm"
                                                                            className={timeInputClass}
                                                                            value={outTime}
                                                                            onChange={(e) => setOutTime(e.target.value)}
                                                                            onBlur={(e) => setOutTime(processTimeShortcut(e.target.value))}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Bottom Dwell Info + Save / 1-Click Now Actions */}
                                                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-200">
                                                            <div className="text-xs">
                                                                {liveDwellPreview ? (
                                                                    <span
                                                                        className={`px-2.5 py-1 rounded-md font-bold border inline-flex items-center gap-1.5 ${
                                                                            liveDwellPreview.isDemurrageRisk
                                                                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                                                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                                        }`}
                                                                    >
                                                                        <Clock size={13} />
                                                                        Staționare la rampă: {liveDwellPreview.text}
                                                                        {liveDwellPreview.isDemurrageRisk ? ' (>2h Demurrage)' : ''}
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-gray-500 text-[11px]">
                                                                        Sfat: poți tasta direct <code className="font-mono font-bold">n</code> în câmpuri pentru data/ora curentă.
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center gap-2 ml-auto">
                                                                {manualEditStopId === null && !isArrived && !isCompleted && (
                                                                    <button
                                                                        type="button"
                                                                        disabled={saving}
                                                                        onClick={() => handleInstantCheckInNow(stop, idx)}
                                                                        className="h-9 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                                                                    >
                                                                        <Zap size={14} /> Check-In Chiar Acum
                                                                    </button>
                                                                )}

                                                                {manualEditStopId === null && isArrived && (
                                                                    <button
                                                                        type="button"
                                                                        disabled={saving}
                                                                        onClick={() => handleInstantCheckOutNow(stop, idx)}
                                                                        className="h-9 px-3.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                                                                    >
                                                                        <Zap size={14} /> Check-Out Chiar Acum
                                                                    </button>
                                                                )}

                                                                <button
                                                                    type="button"
                                                                    disabled={saving}
                                                                    onClick={() =>
                                                                        validateAndPersist(stop, idx, inDate, inTime, outDate, outTime)
                                                                    }
                                                                    className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                                                                >
                                                                    <Check size={15} /> Salvează Timpii
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    }

                                    // -------------------------------------------------------
                                    // TIER 1 & TIER 3: COMPACT ROW FOR COMPLETED OR UPCOMING STOPS
                                    // -------------------------------------------------------
                                    const dwell = isCompleted ? computeDwellLabel(actualInVal, undefined, actualOutVal, undefined) : null;
                                    const schedCompact = `${stop.dateFrom || stop.date_from || '—'} ${stop.timeFrom || stop.time_from || ''}`.trim();

                                    return (
                                        <div
                                            key={stop.id}
                                            className={`rounded-lg border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                                                isCompleted
                                                    ? 'bg-white border-emerald-200 border-l-4 border-l-emerald-500'
                                                    : 'bg-gray-50 border-gray-300 opacity-85'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div
                                                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                                                        isCompleted
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : 'bg-gray-200 text-gray-600'
                                                    }`}
                                                >
                                                    {isCompleted ? <Check size={13} /> : idx + 1}
                                                </div>

                                                <span
                                                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold text-white shrink-0 ${
                                                        stopType.includes('PU') ? 'bg-emerald-600' : 'bg-rose-600'
                                                    }`}
                                                >
                                                    {stopType} #{idx + 1}
                                                </span>

                                                <div className="min-w-0">
                                                    <div className="text-xs font-extrabold text-slate-900 truncate">
                                                        {formatStopLocation(stop)}
                                                        {stop.locationName || stop.location_name
                                                            ? ` — ${stop.locationName || stop.location_name}`
                                                            : ''}
                                                    </div>
                                                </div>

                                                {isStrict && (
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-700 shrink-0">
                                                        FIX
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-3 text-xs ml-auto">
                                                {isCompleted ? (
                                                    <>
                                                        <div className="font-mono text-[11px] text-slate-700">
                                                            <span className="text-gray-500">In:</span>{' '}
                                                            <span className="font-bold text-blue-700">{actualInVal}</span>
                                                            <span className="mx-1.5 text-gray-400">→</span>
                                                            <span className="text-gray-500">Out:</span>{' '}
                                                            <span className="font-bold text-emerald-700">{actualOutVal}</span>
                                                        </div>
                                                        {dwell && (
                                                            <span className="px-2 py-0.5 rounded bg-gray-100 border border-gray-200 font-mono text-[10px] font-bold text-slate-600">
                                                                {dwell.text}
                                                            </span>
                                                        )}
                                                        {isViewingPrimary && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setManualEditStopId(stop.id)}
                                                                className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1"
                                                            >
                                                                <Edit3 size={11} /> Modifică
                                                            </button>
                                                        )}
                                                    </>
                                                ) : (
                                                    <>
                                                        {idx > 0 && distKm > 0 && (
                                                            <span className="font-mono text-[11px] font-semibold text-gray-500">
                                                                +{distKm} km
                                                            </span>
                                                        )}
                                                        <div className="flex items-center gap-1 text-[11px] text-gray-600 font-medium">
                                                            <MapPin size={12} className="text-gray-400" />
                                                            <span>Programat: {schedCompact}</span>
                                                        </div>
                                                        <span className="px-2 py-0.5 rounded bg-gray-200 text-gray-600 text-[10px] font-bold uppercase">
                                                            Urmează
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </Modal>
    );
}
