import { X } from 'lucide-react';

export type SearchOrderRow = {
    id: number;
    orderNumber?: string;
    order_number?: string;
    dispatcher?: string;
    customer?: string;
    rate?: number;
    status?: string;
    invoiceStatus?: string;
    invoice_status?: string;
    stops?: { locationName?: string; location_name?: string; country?: string; city?: string }[];
};

interface OrderSearchListModalProps {
    isOpen: boolean;
    rows: SearchOrderRow[];
    onClose: () => void;
    onSelect: (orderId: number) => void;
}

function formatStop(s?: { locationName?: string; location_name?: string; country?: string; city?: string }) {
    if (!s) return '—';
    const country = s.country ?? '';
    const city = s.city ?? '';
    const name = s.locationName ?? s.location_name ?? '';
    const loc = [country, city].filter(Boolean).join('-');
    return [loc, name].filter(Boolean).join(' · ') || '—';
}

export function OrderSearchListModal({ isOpen, rows, onClose, onSelect }: OrderSearchListModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow-xl w-full max-w-6xl max-h-[85vh] flex flex-col border border-gray-300">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
                    <h2 className="text-base font-bold text-[#172b4d]">Search Results ({rows.length})</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded hover:bg-gray-200 text-gray-600"
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="overflow-auto flex-1">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-gray-100 text-gray-600 font-bold uppercase sticky top-0 border-b border-gray-300">
                            <tr>
                                <th className="px-3 py-2.5 border-r border-gray-200">Order #</th>
                                <th className="px-3 py-2.5 border-r border-gray-200">Dispatch</th>
                                <th className="px-3 py-2.5 border-r border-gray-200">Customer</th>
                                <th className="px-3 py-2.5 border-r border-gray-200 text-right">Base Rate (€)</th>
                                <th className="px-3 py-2.5 border-r border-gray-200">Origin</th>
                                <th className="px-3 py-2.5 border-r border-gray-200">Destination</th>
                                <th className="px-3 py-2.5 border-r border-gray-200">Status</th>
                                <th className="px-3 py-2.5">Invoice</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 bg-white">
                            {rows.map((row) => {
                                const num = row.orderNumber ?? row.order_number ?? '';
                                const inv = row.invoiceStatus ?? row.invoice_status ?? '';
                                const first = row.stops?.[0];
                                const last = row.stops?.[row.stops.length - 1];
                                return (
                                    <tr
                                        key={row.id}
                                        className="hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                                        onClick={() => {
                                            onSelect(row.id);
                                            onClose();
                                        }}
                                    >
                                        <td className="px-3 py-2 font-mono font-bold text-blue-600 border-r border-gray-100">
                                            #{num}
                                        </td>
                                        <td className="px-3 py-2 border-r border-gray-100">{row.dispatcher ?? ''}</td>
                                        <td className="px-3 py-2 border-r border-gray-100 font-medium">{row.customer ?? ''}</td>
                                        <td className="px-3 py-2 text-right font-mono border-r border-gray-100">
                                            €{Number(row.rate ?? 0).toFixed(2)}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700 border-r border-gray-100 max-w-[200px] truncate">
                                            {formatStop(first)}
                                        </td>
                                        <td className="px-3 py-2 text-gray-700 border-r border-gray-100 max-w-[200px] truncate">
                                            {formatStop(last)}
                                        </td>
                                        <td className="px-3 py-2 border-r border-gray-100 font-bold">{row.status ?? ''}</td>
                                        <td className="px-3 py-2">{inv}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {rows.length === 0 && (
                        <div className="p-8 text-center text-gray-500 text-sm font-medium">No rows to display.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
