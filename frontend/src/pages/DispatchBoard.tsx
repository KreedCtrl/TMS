import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    ExternalLink,
    Link2,
    Unlink,
    History,
    ListOrdered,
    Navigation,
    RotateCcw,
} from 'lucide-react';
import { api, confirmOverlap, parseApiError } from '../services/api';
import { ActiveDispatchModal, type PowerUnitForDispatch } from '../components/modals/ActiveDispatchModal';
import { UnitHistoryModal } from '../components/modals/UnitHistoryModal';
import { PreassignedOrdersModal } from '../components/modals/PreassignedOrdersModal';
import { isEquipmentCompatible } from '../components/modals/AssetSelectModal';
import { sortableTmsMs } from '../utils/scheduleShortcuts';
import { SmartDataGrid, type SmartColumnDef } from '../components/ui/SmartDataGrid';
import { askConfirm, notifyError } from '../utils/feedback';

interface DispatchBoardProps {
    onOpenOrder?: (orderId: number) => void;
}

function getSortedStops(order: any): any[] {
    return [...(order?.stops || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
}

function formatEuStopShort(stop: any): string {
    if (!stop) return '—';
    const country = (stop.country || 'RO').toUpperCase();
    const city = stop.city || '';
    const postal = stop.postalCode || stop.zip_code || stop.zipCode || '';
    if (!city && !postal) return '—';
    return postal ? `${country}-${postal} ${city}`.trim() : `${country} · ${city}`.trim();
}

function getStopSchedule(stop: any) {
    if (!stop) return { from: '—', to: '', ms: Number.MAX_SAFE_INTEGER };
    const dFrom = stop.dateFrom || stop.date_from || '';
    const tFrom = stop.timeFrom || stop.time_from || '';
    const dTill = stop.dateTill || stop.date_till || '';
    const tTill = stop.timeTill || stop.time_till || '';
    return {
        from: dFrom && tFrom ? `${dFrom} ${tFrom}` : dFrom || '—',
        to: dTill && tTill ? `${dTill} ${tTill}` : dTill || '',
        ms: sortableTmsMs(dFrom, tFrom),
    };
}

interface EnrichedFleetRow {
    id: number;
    unit: any;
    Tnum: string;
    trl: any;
    TrlNum: string;
    drv1: any;
    drv2: any;
    disp: any;
    associatedOrder: any;
    queuedCount: number;
    activeStatus: string;
    completedCount: number;
    totalStops: number;
    nextStopLabel: string;
    nextSched: string;
    nextSchedMs: number;
}

export function DispatchBoard({ onOpenOrder }: DispatchBoardProps = {}) {
    const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
    const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);

    const [orderFilter, setOrderFilter] = useState('');
    const [dispatcherFilter, setDispatcherFilter] = useState('');
    const [brokerFilter, setBrokerFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    const [puTrkFilter, setPuTrkFilter] = useState('');
    const [puTrlFilter, setPuTrlFilter] = useState('');
    const [puDriverFilter, setPuDriverFilter] = useState('');
    const [puDispatcherFilter, setPuDispatcherFilter] = useState('');
    const [puStatusFilter, setPuStatusFilter] = useState('');

    const [ordersResetCounter, setOrdersResetCounter] = useState(0);
    const [fleetResetCounter, setFleetResetCounter] = useState(0);

    const [orders, setOrders] = useState<any[]>([]);
    const [powerUnits, setPowerUnits] = useState<any[]>([]);
    const [deps, setDeps] = useState<{ trucks: any[]; trailers: any[]; drivers: any[]; dispatchers: any[] }>({
        trucks: [],
        trailers: [],
        drivers: [],
        dispatchers: [],
    });
    const [loading, setLoading] = useState(true);
    const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [isPreassignedModalOpen, setIsPreassignedModalOpen] = useState(false);

    const loadBoardData = useCallback(async () => {
        try {
            const [ordersData, puData, trucksData, trailersData, driversData, dispatchersData] = await Promise.all([
                api.getOrders(),
                api.getResourceList('power_units'),
                api.getResourceList('trucks'),
                api.getResourceList('trailers'),
                api.getResourceList('drivers'),
                api.getResourceList('dispatchers'),
            ]);

            setOrders(ordersData || []);
            setPowerUnits((puData || []).filter((pu: any) => pu.status !== 'INACTIVE'));
            setDeps({
                trucks: trucksData || [],
                trailers: trailersData || [],
                drivers: driversData || [],
                dispatchers: dispatchersData || [],
            });
        } catch (err) {
            console.error('Failed to load dispatch board data:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadBoardData();
    }, [loadBoardData]);

    const selectedOrder = useMemo(
        () => orders.find((o) => o.id === selectedOrderId) || null,
        [orders, selectedOrderId]
    );

    const selectedPowerUnit: PowerUnitForDispatch | null = useMemo(() => {
        if (!selectedUnitId) return null;
        const unit = powerUnits.find((u) => u.id === selectedUnitId);
        if (!unit) return null;
        const trk = deps.trucks.find((t: any) => t.id === unit.truck_id);
        const trl = deps.trailers.find((t: any) => t.id === unit.trailer_id);
        const drv1 = deps.drivers.find((d: any) => d.id === unit.driver_id);
        const drv2 = deps.drivers.find((d: any) => d.id === unit.driver2_id);
        const truckNum = trk ? trk.unit_number || trk.unitNumber : unit.name;
        return {
            id: unit.id,
            name: unit.name,
            truck: truckNum,
            trailer: trl ? trl.unit_number || trl.unitNumber : undefined,
            trailerType: trl?.type,
            driver1: drv1?.name,
            driver2: drv2?.name,
        };
    }, [selectedUnitId, powerUnits, deps]);

    const handleAssignUnit = async () => {
        if (!selectedOrder || !selectedPowerUnit) return;
        if (selectedOrder.isHold || selectedOrder.is_hold) {
            const reason = selectedOrder.holdReason || selectedOrder.hold_reason;
            notifyError(
                `Order #${selectedOrder.orderNumber || selectedOrder.order_number} is on hold${
                    reason ? ` (${reason})` : ''
                } and cannot be assigned.`
            );
            return;
        }
        const reqEq = selectedOrder.equipmentRequired || selectedOrder.equipment_required;
        if (!isEquipmentCompatible(reqEq, selectedPowerUnit.trailerType)) {
            const ok = await askConfirm({
                title: 'Trailer does not match',
                message: `The order requires ${reqEq}, but unit ${selectedPowerUnit.truck} has ${
                    selectedPowerUnit.trailerType ? `a ${selectedPowerUnit.trailerType} trailer` : 'no trailer'
                }.`,
                confirmLabel: 'Assign anyway',
            });
            if (!ok) return;
        }
        try {
            const assigned = await confirmOverlap((force) =>
                api.assignOrderToUnit(selectedOrder.id, selectedPowerUnit.id, force)
            );
            if (!assigned) return;
            setSelectedOrderId(null);
            await loadBoardData();
        } catch (err: unknown) {
            notifyError(`Unit not assigned. ${parseApiError(err)}`);
        }
    };

    const handleUnassignOrder = async (orderIdToUnassign = selectedOrderId) => {
        if (!orderIdToUnassign) return;
        try {
            await api.unassignOrder(orderIdToUnassign);
            if (orderIdToUnassign === selectedOrderId) setSelectedOrderId(null);
            await loadBoardData();
        } catch (err: unknown) {
            notifyError(`Unit not unassigned. ${parseApiError(err)}`);
        }
    };

    const filteredOrders = useMemo(() => {
        const allowedStatuses = ['AVAILABLE', 'PREASSIGNED', 'IN PROGRESS'];
        return orders
            .filter((order) => {
                const status = (order.status || 'AVAILABLE').toUpperCase();
                if (!allowedStatuses.includes(status)) return false;
                if (statusFilter && status !== statusFilter) return false;
                if (
                    orderFilter &&
                    !(order.orderNumber || order.order_number || '').toLowerCase().includes(orderFilter.toLowerCase())
                )
                    return false;
                if (dispatcherFilter && !(order.dispatcher || '').toLowerCase().includes(dispatcherFilter.toLowerCase()))
                    return false;
                if (brokerFilter && !(order.customer || '').toLowerCase().includes(brokerFilter.toLowerCase()))
                    return false;
                return true;
            })
            .sort((a, b) => {
                const stopsA = getSortedStops(a);
                const stopsB = getSortedStops(b);
                const msA = sortableTmsMs(stopsA[0]?.dateFrom || stopsA[0]?.date_from, stopsA[0]?.timeFrom || stopsA[0]?.time_from);
                const msB = sortableTmsMs(stopsB[0]?.dateFrom || stopsB[0]?.date_from, stopsB[0]?.timeFrom || stopsB[0]?.time_from);
                return msA - msB;
            });
    }, [orders, statusFilter, orderFilter, dispatcherFilter, brokerFilter]);

    const filteredFleetRows: EnrichedFleetRow[] = useMemo(() => {
        return powerUnits
            .map((unit) => {
                const trk = deps.trucks.find((t: any) => t.id === unit.truck_id);
                const Tnum = trk ? trk.unit_number || trk.unitNumber : unit.name || '';
                const trl = deps.trailers.find((t: any) => t.id === unit.trailer_id);
                const TrlNum = trl ? trl.unit_number || trl.unitNumber : '';
                const drv1 = deps.drivers.find((d: any) => d.id === unit.driver_id);
                const drv2 = deps.drivers.find((d: any) => d.id === unit.driver2_id);
                const disp = deps.dispatchers.find((d: any) => d.id === unit.dispatcher_id);

                const unitOrders = orders
                    .filter((o) => o.truck === Tnum && ['IN PROGRESS', 'PREASSIGNED'].includes(o.status))
                    .sort((a, b) => {
                        if (a.status === 'IN PROGRESS' && b.status !== 'IN PROGRESS') return -1;
                        if (b.status === 'IN PROGRESS' && a.status !== 'IN PROGRESS') return 1;
                        const sA = getSortedStops(a);
                        const sB = getSortedStops(b);
                        return sortableTmsMs(sA[0]?.dateFrom, sA[0]?.timeFrom) - sortableTmsMs(sB[0]?.dateFrom, sB[0]?.timeFrom);
                    });

                const associatedOrder = unitOrders[0] || null;
                const queuedCount = Math.max(0, unitOrders.length - 1);
                const activeStatus = associatedOrder ? associatedOrder.status : 'AVAILABLE';

                const sortedStops = associatedOrder ? getSortedStops(associatedOrder) : [];
                const completedCount = sortedStops.filter((s) => s.actualOut || s.actual_out).length;
                const nextStop =
                    sortedStops.find((s) => !(s.actualOut || s.actual_out)) || sortedStops[sortedStops.length - 1];
                const nextSchedInfo = nextStop ? getStopSchedule(nextStop) : { from: '—', ms: Number.MAX_SAFE_INTEGER };
                const nextStopLabel = nextStop
                    ? `${nextStop.stopType || nextStop.stop_type}: ${formatEuStopShort(nextStop)}`
                    : '—';

                return {
                    id: unit.id,
                    unit,
                    Tnum,
                    trl,
                    TrlNum,
                    drv1,
                    drv2,
                    disp,
                    associatedOrder,
                    queuedCount,
                    activeStatus,
                    completedCount,
                    totalStops: sortedStops.length,
                    nextStopLabel,
                    nextSched: associatedOrder ? nextSchedInfo.from : '—',
                    nextSchedMs: associatedOrder ? nextSchedInfo.ms : Number.MAX_SAFE_INTEGER,
                };
            })
            .filter(({ Tnum, TrlNum, drv1, drv2, disp, activeStatus }) => {
                if (puTrkFilter && !Tnum.toLowerCase().includes(puTrkFilter.toLowerCase())) return false;
                if (puTrlFilter && !TrlNum.toLowerCase().includes(puTrlFilter.toLowerCase())) return false;
                if (puDispatcherFilter && !(disp?.name || '').toLowerCase().includes(puDispatcherFilter.toLowerCase()))
                    return false;
                if (puStatusFilter && activeStatus !== puStatusFilter) return false;
                if (puDriverFilter) {
                    const d1Name = (drv1?.name || '').toLowerCase();
                    const d2Name = (drv2?.name || '').toLowerCase();
                    if (!d1Name.includes(puDriverFilter.toLowerCase()) && !d2Name.includes(puDriverFilter.toLowerCase()))
                        return false;
                }
                return true;
            });
    }, [powerUnits, deps, orders, puTrkFilter, puTrlFilter, puDispatcherFilter, puStatusFilter, puDriverFilter]);

    const orderColumns: SmartColumnDef<any>[] = useMemo(
        () => [
            {
                id: 'orderNum',
                label: 'Order #',
                defaultWidth: 112,
                sortValue: (o) => o.orderNumber || o.order_number || '',
                render: (o) => (
                    <span className="font-bold text-blue-600">{o.orderNumber || o.order_number || `#${o.id}`}</span>
                ),
            },
            {
                id: 'status',
                label: 'Status',
                defaultWidth: 132,
                sortValue: (o) => o.status || 'AVAILABLE',
                render: (o) => {
                    const isHold = !!(o.isHold || o.is_hold);
                    const st = o.status || 'AVAILABLE';
                    return (
                        <div className="inline-flex items-center gap-1.5">
                            <span
                                className={`px-2 py-0.5 rounded font-bold text-[10px] tracking-wide ${
                                    st === 'AVAILABLE'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : st === 'PREASSIGNED'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-blue-100 text-blue-800'
                                }`}
                            >
                                {st}
                            </span>
                            {isHold && (
                                <span className="px-1.5 py-0.5 rounded font-bold text-[10px] bg-red-600 text-white">
                                    HOLD
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'customer',
                label: 'Customer / Forwarder',
                defaultWidth: 195,
                sortValue: (o) => o.customer || '',
                render: (o) => <span className="font-semibold text-slate-800">{o.customer || '—'}</span>,
            },
            {
                id: 'origin',
                label: 'Origin',
                defaultWidth: 175,
                sortValue: (o) => formatEuStopShort(getSortedStops(o)[0]),
                render: (o) => <span className="font-medium text-slate-700">{formatEuStopShort(getSortedStops(o)[0])}</span>,
            },
            {
                id: 'destination',
                label: 'Destination',
                defaultWidth: 175,
                sortValue: (o) => {
                    const s = getSortedStops(o);
                    return s.length >= 2 ? formatEuStopShort(s[s.length - 1]) : '—';
                },
                render: (o) => {
                    const s = getSortedStops(o);
                    return (
                        <span className="font-medium text-slate-700">
                            {s.length >= 2 ? formatEuStopShort(s[s.length - 1]) : '—'}
                        </span>
                    );
                },
            },
            {
                id: 'distanceKm',
                label: 'Dist (km)',
                defaultWidth: 96,
                dataType: 'number',
                align: 'right',
                sortValue: (o) => Number(o.distanceKm ?? o.distance_km ?? 0),
                render: (o) => {
                    const km = Number(o.distanceKm ?? o.distance_km ?? 0);
                    return <span className="font-mono font-semibold text-slate-700">{km > 0 ? `${km} km` : '—'}</span>;
                },
            },
            {
                id: 'rate',
                label: 'Net (€)',
                defaultWidth: 102,
                dataType: 'number',
                align: 'right',
                sortValue: (o) => Number(o.rateTotal ?? o.rate_total ?? 0),
                render: (o) => {
                    const net = Number(o.rateTotal ?? o.rate_total ?? 0);
                    return (
                        <span className="font-mono font-bold text-emerald-700">
                            €{net.toLocaleString('en-IE', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                        </span>
                    );
                },
            },
            {
                id: 'equipment',
                label: 'Trailer type',
                defaultWidth: 112,
                sortValue: (o) => o.equipmentRequired || o.equipment_required || '',
                render: (o) => (
                    <span className="font-semibold text-slate-600">
                        {o.equipmentRequired || o.equipment_required || '—'}
                    </span>
                ),
            },
            {
                id: 'puSched',
                label: 'Pickup (PU)',
                defaultWidth: 152,
                dataType: 'number',
                sortValue: (o) => getStopSchedule(getSortedStops(o)[0]).ms,
                render: (o) => {
                    const pu = getStopSchedule(getSortedStops(o)[0]);
                    return (
                        <div className="leading-tight">
                            <div className="text-emerald-700 font-semibold">{pu.from}</div>
                            {pu.to && <div className="text-[10px] text-gray-500">→ {pu.to}</div>}
                        </div>
                    );
                },
            },
            {
                id: 'delSched',
                label: 'Delivery (DEL)',
                defaultWidth: 152,
                dataType: 'number',
                sortValue: (o) => {
                    const s = getSortedStops(o);
                    return getStopSchedule(s[s.length - 1]).ms;
                },
                render: (o) => {
                    const s = getSortedStops(o);
                    const del = getStopSchedule(s[s.length - 1]);
                    return (
                        <div className="leading-tight">
                            <div className="text-blue-700 font-semibold">{del.from}</div>
                            {del.to && <div className="text-[10px] text-gray-500">→ {del.to}</div>}
                        </div>
                    );
                },
            },
            {
                id: 'unit',
                label: 'Truck / Trailer',
                defaultWidth: 138,
                sortValue: (o) => o.truck || '',
                render: (o) => (
                    <span className="font-bold text-slate-800">
                        {o.truck ? `${o.truck}${o.trailer ? ` / ${o.trailer}` : ''}` : '—'}
                    </span>
                ),
            },
            {
                id: 'driver',
                label: 'Driver',
                defaultWidth: 148,
                sortValue: (o) => o.driver1 || '',
                render: (o) => <span className="font-medium text-slate-700">{o.driver1 || '—'}</span>,
            },
            {
                id: 'dispatcher',
                label: 'Dispatcher',
                defaultWidth: 132,
                sortValue: (o) => o.dispatcher || '',
                render: (o) => <span className="text-slate-600">{o.dispatcher || '—'}</span>,
            },
        ],
        []
    );

    const fleetColumns: SmartColumnDef<EnrichedFleetRow>[] = useMemo(
        () => [
            {
                id: 'truck',
                label: 'Truck',
                defaultWidth: 115,
                sortValue: (r) => r.Tnum,
                render: (r) => <span className="font-bold text-blue-600">{r.Tnum}</span>,
            },
            {
                id: 'trailer',
                label: 'Trailer',
                defaultWidth: 155,
                sortValue: (r) => r.TrlNum,
                render: (r) => (
                    <span className="font-semibold text-slate-700">
                        {r.TrlNum ? `${r.TrlNum} (${r.trl?.type || 'EU'})` : '—'}
                    </span>
                ),
            },
            {
                id: 'drivers',
                label: 'Drivers',
                defaultWidth: 185,
                sortValue: (r) => r.drv1?.name || '',
                render: (r) => (
                    <div className="leading-tight">
                        <div className="font-semibold text-slate-800">{r.drv1 ? r.drv1.name : '—'}</div>
                        {r.drv2 && <div className="text-[10px] text-gray-500">+ {r.drv2.name}</div>}
                    </div>
                ),
            },
            {
                id: 'dispatcher',
                label: 'Dispatcher',
                defaultWidth: 140,
                sortValue: (r) => r.disp?.name || '',
                render: (r) => <span className="text-slate-700">{r.disp ? r.disp.name : '—'}</span>,
            },
            {
                id: 'currentOrder',
                label: 'Active order',
                defaultWidth: 145,
                sortValue: (r) =>
                    r.associatedOrder ? r.associatedOrder.orderNumber || r.associatedOrder.order_number || '' : '',
                render: (r) => (
                    <div className="inline-flex items-center gap-1.5">
                        <span className="font-bold text-blue-600">
                            {r.associatedOrder
                                ? `#${r.associatedOrder.orderNumber || r.associatedOrder.order_number}`
                                : '—'}
                        </span>
                        {r.queuedCount > 0 && (
                            <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 border border-blue-200 rounded font-bold text-[10px]">
                                +{r.queuedCount}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                id: 'status',
                label: 'Unit status',
                defaultWidth: 132,
                sortValue: (r) => r.activeStatus,
                render: (r) => (
                    <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] tracking-wide ${
                            r.activeStatus === 'IN PROGRESS'
                                ? 'bg-blue-100 text-blue-800'
                                : r.activeStatus === 'PREASSIGNED'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                        }`}
                    >
                        {r.activeStatus}
                    </span>
                ),
            },
            {
                id: 'progress',
                label: 'Stops',
                defaultWidth: 90,
                dataType: 'number',
                align: 'center',
                sortValue: (r) => (r.totalStops > 0 ? r.completedCount / r.totalStops : -1),
                render: (r) => (
                    <span className="font-mono font-bold text-slate-700">
                        {r.associatedOrder ? `${r.completedCount}/${r.totalStops}` : '—'}
                    </span>
                ),
            },
            {
                id: 'nextStop',
                label: 'Next stop',
                defaultWidth: 230,
                sortValue: (r) => r.nextStopLabel,
                render: (r) => <span className="font-medium text-slate-700">{r.nextStopLabel}</span>,
            },
            {
                id: 'nextSched',
                label: 'Stop schedule',
                defaultWidth: 150,
                dataType: 'number',
                sortValue: (r) => r.nextSchedMs,
                render: (r) => <span className="font-medium text-slate-600">{r.nextSched}</span>,
            },
        ],
        []
    );

    const canUnassignSelected =
        !!selectedOrder &&
        !!selectedOrder.truck &&
        !(selectedOrder.stops || []).some((s: any) => s.actualIn || s.actual_in || s.actualOut || s.actual_out);

    const filterInputClass =
        'px-2.5 h-8 text-xs border border-gray-300 rounded-md bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-gray-400 w-32';
    const actionBtnClass =
        'px-3 h-8 text-xs font-bold rounded-md transition-colors inline-flex items-center gap-1.5 shadow-sm disabled:opacity-45 disabled:cursor-not-allowed';

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center bg-gray-50 text-xs text-gray-500 font-bold uppercase tracking-wider">
                Loading dispatch board...
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-gray-200 gap-1.5 p-1.5">
            {/* TOP PANE: ORDERS PLANNING */}
            <div className="flex flex-col h-1/2 bg-white rounded-lg border border-gray-300 shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200 shrink-0">
                    <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                            <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                                Order Planning ({filteredOrders.length})
                            </h2>
                        </div>
                        <div className="flex items-center gap-2 border-l border-gray-300 pl-3">
                            <button
                                type="button"
                                onClick={() => onOpenOrder && selectedOrderId && onOpenOrder(selectedOrderId)}
                                disabled={!selectedOrderId}
                                className={`${actionBtnClass} bg-blue-600 text-white hover:bg-blue-700`}
                            >
                                <ExternalLink size={14} /> Open Order
                            </button>
                            <button
                                type="button"
                                onClick={handleAssignUnit}
                                disabled={
                                    !selectedOrderId ||
                                    !selectedUnitId ||
                                    !!(selectedOrder?.isHold || selectedOrder?.is_hold)
                                }
                                className={`${actionBtnClass} bg-emerald-600 text-white hover:bg-emerald-700`}
                            >
                                <Link2 size={14} /> Assign Unit
                            </button>
                            <button
                                type="button"
                                onClick={() => handleUnassignOrder()}
                                disabled={!canUnassignSelected}
                                className={`${actionBtnClass} bg-amber-600 text-white hover:bg-amber-700`}
                            >
                                <Unlink size={14} /> Unassign
                            </button>
                            {selectedOrder && (
                                <span className="px-2.5 py-1 rounded-md bg-blue-100 text-blue-800 border border-blue-300 text-[11px] font-extrabold">
                                    Selected: #{selectedOrder.orderNumber || selectedOrder.order_number}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <input
                            type="text"
                            placeholder="Order #"
                            className={`${filterInputClass} w-28`}
                            value={orderFilter}
                            onChange={(e) => setOrderFilter(e.target.value)}
                        />
                        <input
                            type="text"
                            placeholder="Dispatcher..."
                            className={filterInputClass}
                            value={dispatcherFilter}
                            onChange={(e) => setDispatcherFilter(e.target.value)}
                        />
                        <input
                            type="text"
                            placeholder="Customer..."
                            className={`${filterInputClass} w-36`}
                            value={brokerFilter}
                            onChange={(e) => setBrokerFilter(e.target.value)}
                        />
                        <select
                            className={`${filterInputClass} w-36 font-semibold`}
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="">Status: all active</option>
                            <option value="AVAILABLE">AVAILABLE</option>
                            <option value="PREASSIGNED">PREASSIGNED</option>
                            <option value="IN PROGRESS">IN PROGRESS</option>
                        </select>
                        <button
                            type="button"
                            onClick={() => setOrdersResetCounter((c) => c + 1)}
                            title="Reset column order and widths"
                            className="px-2.5 h-8 text-xs font-semibold border border-gray-300 rounded-md bg-white text-slate-600 hover:bg-gray-100 inline-flex items-center gap-1"
                        >
                            <RotateCcw size={13} /> Columns
                        </button>
                    </div>
                </div>

                <SmartDataGrid
                    storageKey="tms_grid_orders_eu_v1"
                    caption="Active transport orders"
                    columns={orderColumns}
                    rows={filteredOrders}
                    getRowKey={(o) => o.id}
                    selectedKey={selectedOrderId}
                    isRowHold={(o) => !!(o.isHold || o.is_hold)}
                    onRowClick={(o) => setSelectedOrderId(o.id)}
                    onRowDoubleClick={(o) => onOpenOrder && onOpenOrder(o.id)}
                    emptyMessage="No active orders match these filters."
                    resetTrigger={ordersResetCounter}
                />
            </div>

            {/* BOTTOM PANE: POWER UNITS FLEET */}
            <div className="flex flex-col h-1/2 bg-white rounded-lg border border-gray-300 shadow-sm overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200 shrink-0">
                    <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                            <h2 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                                Power Units Fleet ({filteredFleetRows.length})
                            </h2>
                        </div>
                        <div className="flex items-center gap-2 border-l border-gray-300 pl-3">
                            <button
                                type="button"
                                disabled={!selectedUnitId}
                                onClick={() => setIsDispatchModalOpen(true)}
                                className={`${actionBtnClass} bg-emerald-600 text-white hover:bg-emerald-700`}
                            >
                                <Navigation size={14} /> Dispatch Console
                            </button>
                            <button
                                type="button"
                                disabled={!selectedUnitId}
                                onClick={() => setIsPreassignedModalOpen(true)}
                                className={`${actionBtnClass} bg-blue-600 text-white hover:bg-blue-700`}
                            >
                                <ListOrdered size={14} /> Preassigned
                            </button>
                            <button
                                type="button"
                                disabled={!selectedUnitId}
                                onClick={() => setIsHistoryModalOpen(true)}
                                className={`${actionBtnClass} bg-slate-700 text-white hover:bg-slate-800`}
                            >
                                <History size={14} /> Load History
                            </button>
                            {selectedPowerUnit && (
                                <span className="px-2.5 py-1 rounded-md bg-blue-100 text-blue-800 border border-blue-300 text-[11px] font-extrabold">
                                    Unit: {selectedPowerUnit.truck}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <input
                            type="text"
                            placeholder="Truck #"
                            className={`${filterInputClass} w-28`}
                            value={puTrkFilter}
                            onChange={(e) => setPuTrkFilter(e.target.value)}
                        />
                        <input
                            type="text"
                            placeholder="Trailer #"
                            className={`${filterInputClass} w-28`}
                            value={puTrlFilter}
                            onChange={(e) => setPuTrlFilter(e.target.value)}
                        />
                        <input
                            type="text"
                            placeholder="Driver..."
                            className={filterInputClass}
                            value={puDriverFilter}
                            onChange={(e) => setPuDriverFilter(e.target.value)}
                        />
                        <input
                            type="text"
                            placeholder="Dispatcher..."
                            className={filterInputClass}
                            value={puDispatcherFilter}
                            onChange={(e) => setPuDispatcherFilter(e.target.value)}
                        />
                        <select
                            className={`${filterInputClass} w-36 font-semibold`}
                            value={puStatusFilter}
                            onChange={(e) => setPuStatusFilter(e.target.value)}
                        >
                            <option value="">Status: all</option>
                            <option value="AVAILABLE">AVAILABLE</option>
                            <option value="PREASSIGNED">PREASSIGNED</option>
                            <option value="IN PROGRESS">IN PROGRESS</option>
                        </select>
                        <button
                            type="button"
                            onClick={() => setFleetResetCounter((c) => c + 1)}
                            title="Reset column order and widths"
                            className="px-2.5 h-8 text-xs font-semibold border border-gray-300 rounded-md bg-white text-slate-600 hover:bg-gray-100 inline-flex items-center gap-1"
                        >
                            <RotateCcw size={13} /> Columns
                        </button>
                    </div>
                </div>

                <SmartDataGrid
                    storageKey="tms_grid_fleet_eu_v1"
                    caption="Active tractors and trailers"
                    columns={fleetColumns}
                    rows={filteredFleetRows}
                    getRowKey={(r) => r.id}
                    selectedKey={selectedUnitId}
                    onRowClick={(r) => setSelectedUnitId(r.id)}
                    onRowDoubleClick={(r) => {
                        setSelectedUnitId(r.id);
                        setIsDispatchModalOpen(true);
                    }}
                    emptyMessage="No units match these filters."
                    resetTrigger={fleetResetCounter}
                />
            </div>

            <ActiveDispatchModal
                isOpen={isDispatchModalOpen}
                onClose={() => setIsDispatchModalOpen(false)}
                powerUnit={selectedPowerUnit}
                orders={orders}
                onRefresh={loadBoardData}
                onOpenOrder={onOpenOrder}
            />

            <UnitHistoryModal
                isOpen={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
                truckUnitNumber={selectedPowerUnit?.truck ?? ''}
                orders={orders}
                onOpenOrder={onOpenOrder}
            />

            <PreassignedOrdersModal
                isOpen={isPreassignedModalOpen}
                onClose={() => setIsPreassignedModalOpen(false)}
                truckUnitNumber={selectedPowerUnit?.truck ?? ''}
                orders={orders}
                onOpenOrder={onOpenOrder}
                onUnassignOrder={handleUnassignOrder}
            />
        </div>
    );
}
