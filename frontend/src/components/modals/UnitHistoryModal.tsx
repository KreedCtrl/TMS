import { useMemo } from 'react';
import { Modal } from '../ui/Modal';

interface UnitHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    truckUnitNumber: string;
    orders: any[];
}

function sortedStops(order: any): any[] {
    return [...(order.stops || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
}

function getOrigin(stops: any[]): string {
    const s = stops[0];
    if (!s) return '—';
    const city = s.city || '';
    const state = s.state || '';
    return [city, state].filter(Boolean).join(', ') || '—';
}

function getDestination(stops: any[]): string {
    if (stops.length < 2) return getOrigin(stops);
    const s = stops[stops.length - 1];
    const city = s.city || '';
    const state = s.state || '';
    return [city, state].filter(Boolean).join(', ') || '—';
}

function getDeliveryDate(order: any): string {
    const stops = sortedStops(order);
    const last = stops[stops.length - 1];
    if (!last) return '—';
    const actual = last.actualOut ?? last.actual_out;
    if (actual) return actual;
    const d = last.dateTill ?? last.date_till ?? '';
    const t = last.timeTill ?? last.time_till ?? '';
    return [d, t].filter(Boolean).join(' ') || '—';
}

export function UnitHistoryModal({ isOpen, onClose, truckUnitNumber, orders }: UnitHistoryModalProps) {
    const historyRows = useMemo(() => {
        if (!truckUnitNumber) return [];
        return orders
            .filter(
                (o) =>
                    (o.truck || '').trim() === truckUnitNumber.trim() &&
                    (o.status || '').toUpperCase() === 'DELIVERED'
            )
            .sort((a, b) => getDeliveryDate(b).localeCompare(getDeliveryDate(a)));
    }, [orders, truckUnitNumber]);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Load History — ${truckUnitNumber || 'Unit'}`}
            size="lg"
        >
            <div className="p-4">
                {historyRows.length === 0 ? (
                    <p className="text-sm text-gray-500 italic text-center py-8">
                        No delivered loads found for this power unit.
                    </p>
                ) : (
                    <div className="border border-gray-200 rounded overflow-hidden max-h-[420px] overflow-y-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-gray-100 text-gray-600 uppercase sticky top-0">
                                <tr>
                                    <th className="px-3 py-2 font-bold border-b border-gray-200">Order #</th>
                                    <th className="px-3 py-2 font-bold border-b border-gray-200">Customer</th>
                                    <th className="px-3 py-2 font-bold border-b border-gray-200">Origin</th>
                                    <th className="px-3 py-2 font-bold border-b border-gray-200">Destination</th>
                                    <th className="px-3 py-2 font-bold border-b border-gray-200">Delivery Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {historyRows.map((order) => {
                                    const stops = sortedStops(order);
                                    return (
                                        <tr key={order.id} className="hover:bg-blue-50/50">
                                            <td className="px-3 py-2 font-bold text-blue-700">
                                                {order.orderNumber || order.order_number || order.id}
                                            </td>
                                            <td className="px-3 py-2 text-gray-800">{order.customer || '—'}</td>
                                            <td className="px-3 py-2 text-gray-700">{getOrigin(stops)}</td>
                                            <td className="px-3 py-2 text-gray-700">{getDestination(stops)}</td>
                                            <td className="px-3 py-2 text-gray-600 font-medium">
                                                {getDeliveryDate(order)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Modal>
    );
}
