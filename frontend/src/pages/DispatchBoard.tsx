import { useState, useEffect, useCallback, useMemo } from 'react';
import { api, parseApiError } from '../services/api';
import { ActiveDispatchModal, type PowerUnitForDispatch } from '../components/modals/ActiveDispatchModal';
import { UnitHistoryModal } from '../components/modals/UnitHistoryModal';

interface DispatchBoardProps {
    onOpenOrder?: (orderId: number) => void;
}

export function DispatchBoard({ onOpenOrder }: DispatchBoardProps = {}) {
    const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
    const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);

    // Filtre Toolbar Orders
    const [orderFilter, setOrderFilter] = useState('');
    const [dispatcherFilter, setDispatcherFilter] = useState('');
    const [brokerFilter, setBrokerFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    // Filtre Toolbar Power Units
    const [puTrkFilter, setPuTrkFilter] = useState('');
    const [puTrlFilter, setPuTrlFilter] = useState('');
    const [puDriverFilter, setPuDriverFilter] = useState('');
    const [puDispatcherFilter, setPuDispatcherFilter] = useState('');
    const [puStatusFilter, setPuStatusFilter] = useState('');

    // Date din server
    const [orders, setOrders] = useState<any[]>([]);
    const [powerUnits, setPowerUnits] = useState<any[]>([]);
    const [deps, setDeps] = useState<{ trucks: any[]; trailers: any[]; drivers: any[]; dispatchers: any[] }>({
        trucks: [], trailers: [], drivers: [], dispatchers: []
    });
    const [loading, setLoading] = useState(true);
    const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

    const loadBoardData = useCallback(async () => {
        try {
            const [ordersData, puData, trucksData, trailersData, driversData, dispatchersData] = await Promise.all([
                api.getOrders(),
                api.getResourceList('power_units'),
                api.getResourceList('trucks'),
                api.getResourceList('trailers'),
                api.getResourceList('drivers'),
                api.getResourceList('dispatchers')
            ]);

            setOrders(ordersData || []);
            setPowerUnits((puData || []).filter((pu: any) => pu.status !== 'INACTIVE'));
            setDeps({
                trucks: trucksData || [],
                trailers: trailersData || [],
                drivers: driversData || [],
                dispatchers: dispatchersData || []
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

    const handleAssignUnit = async () => {
        if (!selectedOrderId || !selectedUnitId) return;
        try {
            await api.assignOrderToUnit(selectedOrderId, selectedUnitId);
            setSelectedOrderId(null);
            await loadBoardData();
        } catch (err: any) {
            alert(`Assign failed: ${parseApiError(err)}`);
        }
    };

    const handleUnassignOrder = async () => {
        if (!selectedOrderId) return;
        try {
            await api.unassignOrder(selectedOrderId);
            setSelectedOrderId(null);
            await loadBoardData();
        } catch (err: any) {
            alert(`Unassign failed: ${parseApiError(err)}`);
        }
    };

    const getOrigin = (stops: any[]) => {
        if (!stops || stops.length === 0) return '—';
        return `${stops[0].city || ''}, ${stops[0].state || ''}`.replace(/^, | , $/g, '') || '—';
    };

    const getDestination = (stops: any[]) => {
        if (!stops || stops.length < 2) return '—';
        return `${stops[stops.length - 1].city || ''}, ${stops[stops.length - 1].state || ''}`.replace(/^, | , $/g, '') || '—';
    };

    const getStopSchedule = (stop: any) => {
        if (!stop) return { from: '', to: '' };
        const dFrom = stop.dateFrom || stop.date_from || '';
        const tFrom = stop.timeFrom || stop.time_from || '';
        const dTill = stop.dateTill || stop.date_till || '';
        const tTill = stop.timeTill || stop.time_till || '';
        return {
            from: dFrom && tFrom ? `${dFrom} ${tFrom}` : dFrom || '—',
            to: dTill && tTill ? `${dTill} ${tTill}` : dTill || ''
        };
    };

    // Filtrare strictă (doar AVAILABLE, PREASSIGNED, IN PROGRESS) + Sortare Cronologică (Early First)
    const allowedStatuses = ['AVAILABLE', 'PREASSIGNED', 'IN PROGRESS'];
    const filteredOrders = orders
        .filter(order => {
            const status = (order.status || 'AVAILABLE').toUpperCase();
            if (!allowedStatuses.includes(status)) return false;
            
            if (statusFilter && status !== statusFilter) return false;
            if (orderFilter && !(order.orderNumber || order.order_number || '').toLowerCase().includes(orderFilter.toLowerCase())) return false;
            if (dispatcherFilter && !(order.dispatcher || '').toLowerCase().includes(dispatcherFilter.toLowerCase())) return false;
            if (brokerFilter && !(order.customer || '').toLowerCase().includes(brokerFilter.toLowerCase())) return false;
            
            return true;
        })
        .sort((a, b) => {
            const dateTimeA = `${a.stops?.[0]?.dateFrom || ''} ${a.stops?.[0]?.timeFrom || ''}`.trim();
            const dateTimeB = `${b.stops?.[0]?.dateFrom || ''} ${b.stops?.[0]?.timeFrom || ''}`.trim();
            return dateTimeA.localeCompare(dateTimeB);
        });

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
            driver1: drv1?.name,
            driver2: drv2?.name,
        };
    }, [selectedUnitId, powerUnits, deps]);

    const inputClass = "px-2 py-0 text-[10px] border border-gray-300 rounded h-6 focus:outline-none focus:border-blue-500 placeholder-gray-400 w-24";
    const btnClass = "px-3 py-0 text-[10px] font-bold rounded transition-colors h-6 flex items-center justify-center";

    if (loading) {
        return <div className="flex h-full items-center justify-center bg-gray-50 text-xs text-gray-500 font-bold uppercase tracking-wider">Syncing Operational Board...</div>;
    }

    return (
        <div className="flex flex-col h-full bg-gray-200">
            {/* TOP PANE: ORDERS */}
            <div className="flex flex-col h-1/2 bg-white border-b-4 border-gray-300">
                <div className="flex items-center justify-between p-2 bg-gray-50 border-b border-gray-200 shrink-0">
                    <div className="flex items-center gap-3">
                        <h2 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Orders</h2>
                        <div className="flex items-center gap-2 border-l border-gray-300 pl-3">
                            <button onClick={() => onOpenOrder && selectedOrderId && onOpenOrder(selectedOrderId)} disabled={!selectedOrderId} className={`${btnClass} bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50`}>Open Order</button>
                            <button onClick={handleAssignUnit} disabled={!selectedOrderId || !selectedUnitId} className={`${btnClass} bg-green-500 text-white hover:bg-green-600 disabled:opacity-50`}>Assign Unit</button>
                            <button onClick={handleUnassignOrder} disabled={!selectedOrderId} className={`${btnClass} bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50`}>Unassign</button>
                        </div>
                    </div>
                    
                    <div className="flex gap-1.5">
                        <input type="text" placeholder="Order #" className={inputClass} value={orderFilter} onChange={e => setOrderFilter(e.target.value)} />
                        <input type="text" placeholder="Dispatcher" className={inputClass} value={dispatcherFilter} onChange={e => setDispatcherFilter(e.target.value)} />
                        <input type="text" placeholder="Broker/Customer" className={inputClass} value={brokerFilter} onChange={e => setBrokerFilter(e.target.value)} />
                        <select className={`${inputClass} w-28`} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                            <option value="">Status: All Active</option>
                            <option value="AVAILABLE">AVAILABLE</option>
                            <option value="PREASSIGNED">PREASSIGNED</option>
                            <option value="IN PROGRESS">IN PROGRESS</option>
                        </select>
                    </div>
                </div>

                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left text-[10px] border-collapse whitespace-nowrap">
                        <thead className="sticky top-0 bg-gray-100 z-10 shadow-sm">
                            <tr>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Order#</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Status</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Dispatcher</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Trk</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Trl</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Driver1</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Driver2</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Origin</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Destination</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Scheduled PU</th>
                                <th className="border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Scheduled DEL</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredOrders.map(order => {
                                const puSched = getStopSchedule(order.stops?.[0]);
                                const delSched = getStopSchedule(order.stops?.[order.stops?.length - 1]);
                                const orderNum = order.orderNumber || order.order_number || '';
                                
                                return (
                                <tr 
                                    key={order.id} 
                                    onClick={() => setSelectedOrderId(order.id)}
                                    className={`cursor-pointer transition-colors border-b border-gray-100 hover:bg-blue-50 ${selectedOrderId === order.id ? 'bg-blue-100' : ''}`}
                                >
                                    <td className="border-r px-2 py-1 font-bold text-blue-700">{orderNum}</td>
                                    <td className="border-r px-2 py-1">
                                        <span className={`px-1 rounded-sm font-bold text-[9px] ${
                                            order.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' :
                                            order.status === 'PREASSIGNED' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
                                        }`}>
                                            {order.status || 'AVAILABLE'}
                                        </span>
                                    </td>
                                    <td className="border-r px-2 py-1">{order.dispatcher}</td>
                                    <td className="border-r px-2 py-1 font-bold text-slate-800">{order.truck || '—'}</td>
                                    <td className="border-r px-2 py-1 font-bold text-slate-600">{order.trailer || '—'}</td>
                                    <td className="border-r px-2 py-1 font-medium text-gray-800">{order.driver1 || '—'}</td>
                                    <td className="border-r px-2 py-1 text-gray-500">{order.driver2 || '—'}</td>
                                    <td className="border-r px-2 py-1">{getOrigin(order.stops)}</td>
                                    <td className="border-r px-2 py-1">{getDestination(order.stops)}</td>
                                    <td className="border-r px-2 py-1">
                                        <div className="text-green-700 font-medium">Fr: {puSched.from}</div>
                                        {puSched.to && <div className="text-gray-400 font-normal">To: {puSched.to}</div>}
                                    </td>
                                    <td className="px-2 py-1">
                                        <div className="text-green-700 font-medium">Fr: {delSched.from}</div>
                                        {delSched.to && <div className="text-gray-400 font-normal">To: {delSched.to}</div>}
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* BOTTOM PANE: POWER UNITS */}
            <div className="flex flex-col h-1/2 bg-white">
                <div className="flex items-center justify-between p-2 bg-gray-50 border-b border-gray-200 shrink-0">
                    <div className="flex items-center gap-3">
                        <h2 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Power Units Fleet</h2>
                        <div className="flex items-center gap-2 border-l border-gray-300 pl-3">
                            <button
                                disabled={!selectedUnitId}
                                onClick={() => setIsHistoryModalOpen(true)}
                                className={`${btnClass} bg-slate-600 text-white hover:bg-slate-700 disabled:opacity-50`}
                            >
                                View History
                            </button>
                            <button disabled={!selectedUnitId} className={`${btnClass} bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50`}>Preassigned Orders</button>
                            <button
                                disabled={!selectedUnitId}
                                onClick={() => setIsDispatchModalOpen(true)}
                                className={`${btnClass} bg-green-500 text-white hover:bg-green-600 disabled:opacity-50`}
                            >
                                Dispatch
                            </button>
                        </div>
                    </div>
                    <div className="flex gap-1.5">
                        <input type="text" placeholder="Trk #" className={inputClass} value={puTrkFilter} onChange={e => setPuTrkFilter(e.target.value)} />
                        <input type="text" placeholder="Trl #" className={inputClass} value={puTrlFilter} onChange={e => setPuTrlFilter(e.target.value)} />
                        <input type="text" placeholder="Driver" className={inputClass} value={puDriverFilter} onChange={e => setPuDriverFilter(e.target.value)} />
                        <input type="text" placeholder="Dispatcher" className={inputClass} value={puDispatcherFilter} onChange={e => setPuDispatcherFilter(e.target.value)} />
                        <select className={`${inputClass} w-24`} value={puStatusFilter} onChange={e => setPuStatusFilter(e.target.value)}>
                            <option value="">Status: All</option>
                            <option value="AVAILABLE">AVAILABLE</option>
                            <option value="PREASSIGNED">PREASSIGNED</option>
                            <option value="IN PROGRESS">IN PROGRESS</option>
                        </select>
                    </div>
                </div>

                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left text-[10px] border-collapse whitespace-nowrap">
                        <thead className="sticky top-0 bg-gray-100 z-10 shadow-sm">
                            <tr>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Trk</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Trl</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Drivers</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Dispatcher</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Current Order</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Status</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Stops</th>
                                <th className="border-r border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Next Stop</th>
                                <th className="border-b border-gray-200 px-2 py-1 font-bold text-gray-600">Next Stop Schedule</th>
                            </tr>
                        </thead>
                        <tbody>
                            {powerUnits.filter(unit => {
                                const trk = deps.trucks.find((t:any) => t.id === unit.truck_id);
                                const Tnum = trk ? (trk.unit_number || trk.unitNumber) : unit.name || '';
                                const trl = deps.trailers.find((t:any) => t.id === unit.trailer_id);
                                const TrlNum = trl ? (trl.unit_number || trl.unitNumber) : '';
                                const drv1 = deps.drivers.find((d:any) => d.id === unit.driver_id);
                                const drv2 = deps.drivers.find((d:any) => d.id === unit.driver2_id);
                                const disp = deps.dispatchers.find((d:any) => d.id === unit.dispatcher_id);
                                
                                const associatedOrder = orders.find(o => o.truck === Tnum && ['PREASSIGNED', 'IN PROGRESS'].includes(o.status));
                                const activeStatus = associatedOrder ? associatedOrder.status : 'AVAILABLE';

                                if (puTrkFilter && !Tnum.toLowerCase().includes(puTrkFilter.toLowerCase())) return false;
                                if (puTrlFilter && !TrlNum.toLowerCase().includes(puTrlFilter.toLowerCase())) return false;
                                if (puDispatcherFilter && !(disp?.name || '').toLowerCase().includes(puDispatcherFilter.toLowerCase())) return false;
                                if (puStatusFilter && activeStatus !== puStatusFilter) return false;
                                if (puDriverFilter) {
                                    const d1Name = (drv1?.name || '').toLowerCase();
                                    const d2Name = (drv2?.name || '').toLowerCase();
                                    if (!d1Name.includes(puDriverFilter.toLowerCase()) && !d2Name.includes(puDriverFilter.toLowerCase())) return false;
                                }

                                return true;
                            }).map(unit => {
                                const trk = deps.trucks.find((t:any) => t.id === unit.truck_id);
                                const Tnum = trk ? (trk.unit_number || trk.unitNumber) : unit.name;
                                const trl = deps.trailers.find((t:any) => t.id === unit.trailer_id);
                                const drv1 = deps.drivers.find((d:any) => d.id === unit.driver_id);
                                const drv2 = deps.drivers.find((d:any) => d.id === unit.driver2_id);
                                const disp = deps.dispatchers.find((d:any) => d.id === unit.dispatcher_id);

                                const associatedOrder = orders.find(o => o.truck === Tnum && ['PREASSIGNED', 'IN PROGRESS'].includes(o.status));

                                return (
                                <tr 
                                    key={unit.id} 
                                    onClick={() => setSelectedUnitId(unit.id)}
                                    className={`cursor-pointer transition-colors border-b border-gray-100 hover:bg-blue-50 ${selectedUnitId === unit.id ? 'bg-blue-100' : ''}`}
                                >
                                    <td className="border-r px-2 py-1 font-bold text-blue-700">{Tnum}</td>
                                    <td className="border-r px-2 py-1 font-bold text-slate-700">{trl ? (trl.unit_number || trl.unitNumber) : '—'}</td>
                                    <td className="border-r px-2 py-1">
                                        <div className="font-semibold text-gray-800">{drv1 ? drv1.name : '—'}</div>
                                        {drv2 && <div className="text-gray-500">{drv2.name}</div>}
                                    </td>
                                    <td className="border-r px-2 py-1">{disp ? disp.name : '—'}</td>
                                    <td className="border-r px-2 py-1 font-bold text-blue-600">{associatedOrder ? (associatedOrder.orderNumber || associatedOrder.order_number) : '—'}</td>
                                    <td className="border-r px-2 py-1">
                                        <span className={`px-1 rounded-sm font-bold text-[9px] ${associatedOrder ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                                            {associatedOrder ? associatedOrder.status : 'AVAILABLE'}
                                        </span>
                                    </td>
                                    <td className="border-r px-2 py-1 text-gray-500">{associatedOrder ? `1/${associatedOrder.stops?.length || 2}` : '—'}</td>
                                    <td className="border-r px-2 py-1 text-gray-700">{associatedOrder ? getOrigin(associatedOrder.stops) : '—'}</td>
                                    <td className="px-2 py-1 text-gray-500">{associatedOrder ? getStopSchedule(associatedOrder.stops?.[0]).from : '—'}</td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </div>

            <ActiveDispatchModal
                isOpen={isDispatchModalOpen}
                onClose={() => setIsDispatchModalOpen(false)}
                powerUnit={selectedPowerUnit}
                orders={orders}
                onRefresh={loadBoardData}
            />

            <UnitHistoryModal
                isOpen={isHistoryModalOpen}
                onClose={() => setIsHistoryModalOpen(false)}
                truckUnitNumber={selectedPowerUnit?.truck ?? ''}
                orders={orders}
            />
        </div>
    );
}