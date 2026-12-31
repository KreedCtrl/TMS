import { useMemo } from 'react';
import { ExternalLink, Unlink } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { sortableTmsMs } from '../../utils/scheduleShortcuts';

interface PreassignedOrdersModalProps {
    isOpen: boolean;
    onClose: () => void;
    truckUnitNumber: string;
    orders: any[];
    onOpenOrder?: (orderId: number) => void;
    onUnassignOrder?: (orderId: number) => Promise<void>;
}

export function PreassignedOrdersModal({
    isOpen,
    onClose,
    truckUnitNumber,
    orders,
    onOpenOrder,
    onUnassignOrder,
}: PreassignedOrdersModalProps) {
    const queuedRows = useMemo(() => {
        if (!truckUnitNumber) return [];
        return orders
            .filter(
                (o) =>
                    (o.truck || '').trim() === truckUnitNumber.trim() &&
                    ['PREASSIGNED', 'IN PROGRESS'].includes((o.status || '').toUpperCase())
            )
            .sort((a, b) => {
                if (a.status === 'IN PROGRESS' && b.status !== 'IN PROGRESS') return -1;
                if (b.status === 'IN PROGRESS' && a.status !== 'IN PROGRESS') return 1;
                const msA = sortableTmsMs(a.stops?.[0]?.dateFrom, a.stops?.[0]?.timeFrom);
                const msB = sortableTmsMs(b.stops?.[0]?.dateFrom, b.stops?.[0]?.timeFrom);
                return msA - msB;
            });
    }, [orders, truckUnitNumber]);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Assigned & Preassigned Orders — Trk ${truckUnitNumber}`}
            size="lg"
        >
            <div className="p-4">
                {queuedRows.length === 0 ? (
                    <p className="text-sm text-gray-500 italic text-center py-8">
                        No preassigned or active orders for this unit.
                    </p>
                ) : (
                    <div className="border border-gray-200 rounded overflow-hidden max-h-[420px] overflow-y-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-gray-100 text-gray-600 uppercase sticky top-0">
                                <tr>
                                    <th className="px-3 py-2 font-bold border-b">Order #</th>
                                    <th className="px-3 py-2 font-bold border-b">Status</th>
                                    <th className="px-3 py-2 font-bold border-b">Customer</th>
                                    <th className="px-3 py-2 font-bold border-b">Route</th>
                                    <th className="px-3 py-2 font-bold border-b">Scheduled PU</th>
                                    <th className="px-3 py-2 font-bold border-b text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {queuedRows.map((o) => {
                                    const first = o.stops?.[0];
                                    const last = o.stops?.[o.stops.length - 1];
                                    const hasActuals = (o.stops || []).some(
                                        (s: any) => s.actualIn || s.actual_in || s.actualOut || s.actual_out
                                    );
                                    return (
                                        <tr key={o.id} className="hover:bg-blue-50/40">
                                            <td className="px-3 py-2 font-bold text-blue-700">
                                                #{o.orderNumber || o.order_number}
                                            </td>
                                            <td className="px-3 py-2">
                                                <span
                                                    className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                                        o.status === 'IN PROGRESS'
                                                            ? 'bg-blue-100 text-blue-700'
                                                            : 'bg-orange-100 text-orange-700'
                                                    }`}
                                                >
                                                    {o.status}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2">{o.customer}</td>
                                            <td className="px-3 py-2 text-gray-700">
                                                {first ? [first.country || 'RO', first.city].filter(Boolean).join(' · ') : '—'} →{' '}
                                                {last ? [last.country || 'RO', last.city].filter(Boolean).join(' · ') : '—'}
                                            </td>
                                            <td className="px-3 py-2 text-gray-600">
                                                {first ? `${first.dateFrom || ''} ${first.timeFrom || ''}` : '—'}
                                            </td>
                                            <td className="px-3 py-2 text-right space-x-2">
                                                {onOpenOrder && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onClose();
                                                            onOpenOrder(o.id);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded font-bold hover:bg-blue-100"
                                                    >
                                                        <ExternalLink size={12} /> Open
                                                    </button>
                                                )}
                                                {onUnassignOrder && !hasActuals && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onUnassignOrder(o.id)}
                                                        className="inline-flex items-center gap-1 px-2 py-1 bg-orange-50 text-orange-700 rounded font-bold hover:bg-orange-100"
                                                    >
                                                        <Unlink size={12} /> Unassign
                                                    </button>
                                                )}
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
