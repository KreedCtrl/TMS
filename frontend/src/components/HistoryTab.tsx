import { useMemo, useState } from 'react';
import {
    FileText, Search, Download,
    PlusCircle, Edit3, Truck, DollarSign, Trash2, AlertCircle,
} from 'lucide-react';
import type { OrderLogItem } from '../services/api';
import { formatIsoToTms } from '../utils/scheduleShortcuts';

interface HistoryTabProps {
    orderId: number | null;
    orderNumber?: string;
    logs: OrderLogItem[];
}

export function HistoryTab({ orderId, orderNumber, logs }: HistoryTabProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'FINANCE' | 'OPS'>('ALL');

    const filteredLogs = useMemo(() => {
        return logs.filter((item) => {
            if (categoryFilter === 'FINANCE' && item.category !== 'FINANCE') return false;
            if (categoryFilter === 'OPS' && item.category !== 'OPS') return false;
            if (searchTerm.trim()) {
                const q = searchTerm.toLowerCase();
                const hay = `${item.action} ${item.details} ${item.user} ${item.category}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [logs, categoryFilter, searchTerm]);

    const getActionStyle = (type: string) => {
        switch (type) {
            case 'CREATE':
                return { icon: PlusCircle, bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' };
            case 'UPDATE':
                return { icon: Edit3, bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' };
            case 'DELETE':
                return { icon: Trash2, bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' };
            case 'FINANCE':
                return { icon: DollarSign, bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' };
            case 'OPS':
                return { icon: Truck, bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' };
            case 'SYSTEM':
                return { icon: AlertCircle, bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' };
            default:
                return { icon: FileText, bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' };
        }
    };

    const handleExportCsv = () => {
        if (filteredLogs.length === 0) return;
        const headers = ['Timestamp', 'Category', 'Action', 'User', 'Role', 'Details'];
        const rows = filteredLogs.map((l) => [
            formatIsoToTms(l.timestamp),
            l.category,
            l.action,
            l.user,
            l.userRole || 'Dispatcher',
            l.details.replace(/"/g, '""'),
        ]);
        const csvContent =
            headers.join(',') +
            '\n' +
            rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `order_${orderNumber || orderId}_audit_log.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    if (!orderId) {
        return (
            <div className="flex h-full items-center justify-center bg-white text-sm text-gray-400 italic">
                Load or save an order first to inspect its real-time audit trail.
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col bg-white">
            <div className="bg-[#f4f5f7] border-b border-gray-300 p-4 shrink-0 flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <h2 className="text-base font-bold text-[#172b4d]">Activity History ({filteredLogs.length})</h2>

                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search audit log..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-8 pr-3 py-1.5 text-sm border border-gray-400 rounded bg-white w-64 focus:ring-1 focus:ring-blue-500 outline-none"
                        />
                        <Search size={14} className="absolute left-2.5 top-2.5 text-gray-400" />
                    </div>

                    <div className="flex bg-white rounded border border-gray-300 p-0.5">
                        {(['ALL', 'FINANCE', 'OPS'] as const).map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setCategoryFilter(cat)}
                                className={`px-3 py-1 text-xs font-bold rounded-sm transition-colors ${
                                    categoryFilter === cat
                                        ? 'text-white bg-[#0052cc] shadow-sm'
                                        : 'text-gray-600 hover:bg-gray-100'
                                }`}
                            >
                                {cat === 'ALL' ? 'All' : cat === 'FINANCE' ? 'Financial' : 'Operations'}
                            </button>
                        ))}
                    </div>
                </div>

                <button
                    type="button"
                    disabled={filteredLogs.length === 0}
                    onClick={handleExportCsv}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-400 rounded text-sm font-bold text-[#172b4d] hover:bg-gray-50 shadow-sm transition-all disabled:opacity-50"
                >
                    <Download size={16} /> Export CSV
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-white">
                {filteredLogs.length === 0 ? (
                    <div className="text-center text-sm text-gray-400 italic py-12">
                        No audit events match the selected filter.
                    </div>
                ) : (
                    <div className="max-w-4xl mx-auto relative">
                        <div className="absolute left-6 top-4 bottom-4 w-px bg-gray-200" />
                        <div className="flex flex-col gap-6">
                            {filteredLogs.map((item) => {
                                const style = getActionStyle(item.category);
                                const Icon = style.icon;
                                const initials = item.user
                                    .split(' ')
                                    .map((p) => p.charAt(0))
                                    .join('')
                                    .slice(0, 2)
                                    .toUpperCase();

                                return (
                                    <div key={item.id} className="relative flex gap-6 group">
                                        <div
                                            className={`relative z-10 w-12 h-12 rounded-full border-4 border-white flex items-center justify-center shrink-0 shadow-sm ${style.bg} ${style.text}`}
                                        >
                                            <Icon size={20} strokeWidth={2.5} />
                                        </div>

                                        <div className="flex-1 bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md hover:border-blue-300 transition-all">
                                            <div className="flex justify-between items-start mb-1">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${style.bg} ${style.text} ${style.border}`}
                                                    >
                                                        {item.category}
                                                    </span>
                                                    <h3 className="text-sm font-bold text-[#172b4d]">{item.action}</h3>
                                                </div>
                                                <span className="text-xs font-mono font-medium text-gray-500">
                                                    {formatIsoToTms(item.timestamp)}
                                                </span>
                                            </div>

                                            <p className="text-sm text-gray-600 mb-3 pl-2 border-l-2 border-gray-200">
                                                {item.details}
                                            </p>

                                            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                                                <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-600">
                                                    {initials || 'AD'}
                                                </div>
                                                <div className="flex flex-col leading-none">
                                                    <span className="text-xs font-bold text-gray-700">{item.user}</span>
                                                    <span className="text-[10px] text-gray-400">
                                                        {item.userRole || 'Dispatcher'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
