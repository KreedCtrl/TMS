import { useMemo } from 'react';
import { Modal } from '../ui/Modal';
import { sortableTmsMs } from '../../utils/scheduleShortcuts';

interface UnitHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    truckUnitNumber: string;
    orders: any[];
    onOpenOrder?: (orderId: number) => void;
}

function sortedStops(order: any): any[] {
    return [...(order.stops || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
}

function getOrigin(stops: any[]): string {
    const s = stops[0];
    if (!s) return '—';
    return [s.country || 'RO', s.postalCode || s.zip_code, s.city].filter(Boolean).join(' · ') || '—';
}

function getDestination(stops: any[]): string {
    if (stops.length < 2) return getOrigin(stops);
    const s = stops[stops.length - 1];
    return [s.country || 'RO', s.postalCode || s.zip_code, s.city].filter(Boolean).join(' · ') || '—';
}

function getDeliveryDate(order: any): string {
    const stops = sortedStops(order);
    const last = stops[stops.length - 1];
    if (!last) return '—';
    const actual = last.actualOut ?? last.actual_out;
    if (actual) return actual;
    const d = last.dateTill ?? last.date_till ?? last.dateFrom ?? last.date_from ?? '';
    const t = last.timeTill ?? last.time_till ?? '';
    return [d, t].filter(Boolean).join(' ') || '—';
}

export function UnitHistoryModal({ isOpen, onClose, truckUnitNumber, orders, onOpenOrder }: UnitHistoryModalProps) {
    const historyRows = useMemo(() => {
        if (!truckUnitNumber) return [];
        return orders
            .filter(
                (o) =>
                    (o.truck || '').trim() === truckUnitNumber.trim() &&
                    (o.status || '').toUpperCase() === 'DELIVERED'
            )
            .sort((a, b) => sortableTmsMs(getDeliveryDate(b), null, 0) - sortableTmsMs(getDeliveryDate(a), null, 0));
    }, [orders, truckUnitNumber]);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Delivered Load History — Trk ${truckUnitNumber || 'Unit'}`}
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
                                    <th className="px-3 py-2 font-bold border-b border-gray-200">Delivered At</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {historyRows.map((order) => {
                                    const stops = sortedStops(order);
                                    return (
                                        <tr
                                            key={order.id}
                                            onClick={() => {
                                                if (onOpenOrder) {
                                                    onClose();
                                                    onOpenOrder(order.id);
                                                }
                                            }}
                                            className={`hover:bg-blue-50/50 ${onOpenOrder ? 'cursor-pointer' : ''}`}
                                        >
                                            <td className="px-3 py-2 font-bold text-blue-700">
                                                #{order.orderNumber || order.order_number || order.id}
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
