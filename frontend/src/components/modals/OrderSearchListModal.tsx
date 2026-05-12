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
  stops?: { locationName?: string; location_name?: string; city?: string; state?: string }[];
};

interface OrderSearchListModalProps {
  isOpen: boolean;
  rows: SearchOrderRow[];
  onClose: () => void;
  onSelect: (orderId: number) => void;
}

function originStop(stops: SearchOrderRow['stops']) {
  if (!stops?.length) return '—';
  const s = stops[0];
  const name = s.locationName ?? s.location_name ?? '';
  const city = s.city ?? '';
  const state = s.state ?? '';
  return [name, city, state].filter(Boolean).join(', ') || '—';
}

function destStop(stops: SearchOrderRow['stops']) {
  if (!stops?.length) return '—';
  const s = stops[stops.length - 1];
  const name = s.locationName ?? s.location_name ?? '';
  const city = s.city ?? '';
  const state = s.state ?? '';
  return [name, city, state].filter(Boolean).join(', ') || '—';
}

export function OrderSearchListModal({ isOpen, rows, onClose, onSelect }: OrderSearchListModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[85vh] flex flex-col border border-gray-300">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-[#f4f5f7]">
          <h2 className="text-base font-bold text-[#172b4d]">Search results</h2>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-gray-200 text-gray-600" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="overflow-auto flex-1">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-100 text-gray-600 font-bold uppercase sticky top-0 border-b border-gray-300">
              <tr>
                <th className="px-3 py-2 border-r border-gray-200">Order #</th>
                <th className="px-3 py-2 border-r border-gray-200">Dispatch</th>
                <th className="px-3 py-2 border-r border-gray-200">Customer</th>
                <th className="px-3 py-2 border-r border-gray-200 text-right">Rate</th>
                <th className="px-3 py-2 border-r border-gray-200">Origin</th>
                <th className="px-3 py-2 border-r border-gray-200">Destination</th>
                <th className="px-3 py-2 border-r border-gray-200">Load</th>
                <th className="px-3 py-2">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {rows.map((row) => {
                const num = row.orderNumber ?? row.order_number ?? '';
                const inv = row.invoiceStatus ?? row.invoice_status ?? '';
                return (
                  <tr
                    key={row.id}
                    className="hover:bg-blue-50 cursor-pointer"
                    onClick={() => {
                      onSelect(row.id);
                      onClose();
                    }}
                  >
                    <td className="px-3 py-2 font-mono font-bold text-[#0052cc] border-r border-gray-100">{num}</td>
                    <td className="px-3 py-2 border-r border-gray-100">{row.dispatcher ?? ''}</td>
                    <td className="px-3 py-2 border-r border-gray-100">{row.customer ?? ''}</td>
                    <td className="px-3 py-2 text-right font-mono border-r border-gray-100">${Number(row.rate ?? 0).toFixed(2)}</td>
                    <td className="px-3 py-2 text-gray-700 border-r border-gray-100 max-w-[180px] truncate" title={originStop(row.stops)}>
                      {originStop(row.stops)}
                    </td>
                    <td className="px-3 py-2 text-gray-700 border-r border-gray-100 max-w-[180px] truncate" title={destStop(row.stops)}>
                      {destStop(row.stops)}
                    </td>
                    <td className="px-3 py-2 border-r border-gray-100">{row.status ?? ''}</td>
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
        <div className="px-4 py-2 border-t border-gray-200 bg-gray-50 text-[11px] text-gray-600">
          Click a row to open that load in Order Entry.
        </div>
      </div>
    </div>
  );
}
