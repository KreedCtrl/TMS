import { useState, useEffect } from 'react';
import { Search, Check } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';

interface CustomerSelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (customerName: string) => void;
}

export function CustomerSelectModal({ isOpen, onClose, onSelect }: CustomerSelectModalProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [customers, setCustomers] = useState<any[]>([]);

    useEffect(() => {
        if (isOpen) {
            setSearchTerm('');
            setSelectedId(null);
            api.getCustomers()
                .then((data) => {
                    const activeOnly = (data || []).filter((c: any) => c.status !== 'INACTIVE');
                    setCustomers(activeOnly);
                })
                .catch((err) => console.error('Failed to load customers:', err));
        }
    }, [isOpen]);

    const q = searchTerm.toLowerCase();
    const filteredCustomers = customers.filter(
        (c) =>
            c.name.toLowerCase().includes(q) ||
            (c.vat_number && String(c.vat_number).toLowerCase().includes(q)) ||
            (c.city && String(c.city).toLowerCase().includes(q))
    );

    const handleConfirm = (idToUse = selectedId) => {
        const customer = customers.find((c) => c.id === idToUse);
        if (customer) {
            onSelect(customer.name);
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Select Customer / Freight Forwarder" size="md">
            <div className="flex flex-col h-[500px]">
                <div className="p-3 border-b border-gray-200 bg-gray-50">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search company name, VAT / CUI, or city..."
                            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                        <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-0">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 text-xs text-gray-500 uppercase font-bold sticky top-0">
                            <tr>
                                <th className="px-4 py-2 border-b">Company Name</th>
                                <th className="px-4 py-2 border-b">VAT / CUI</th>
                                <th className="px-4 py-2 border-b">Terms</th>
                                <th className="px-4 py-2 border-b">Rating</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredCustomers.map((cust) => (
                                <tr
                                    key={cust.id}
                                    onClick={() => setSelectedId(cust.id)}
                                    onDoubleClick={() => handleConfirm(cust.id)}
                                    className={`cursor-pointer transition-colors ${
                                        selectedId === cust.id ? 'bg-blue-50 dark:bg-blue-950/50' : 'hover:bg-gray-50'
                                    }`}
                                >
                                    <td className="px-4 py-2.5 font-medium text-[#172b4d]">{cust.name}</td>
                                    <td className="px-4 py-2.5 font-mono text-xs text-gray-500">
                                        {cust.vat_number || cust.vatNumber || '—'}
                                    </td>
                                    <td className="px-4 py-2.5 text-xs text-gray-600">
                                        {cust.payment_terms ?? 30}d
                                    </td>
                                    <td className="px-4 py-2.5 text-xs font-bold text-gray-600">{cust.rating || 'A'}</td>
                                </tr>
                            ))}
                            {filteredCustomers.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-4 py-8 text-center text-gray-400 text-xs">
                                        No matching active customers found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 border border-gray-300 rounded text-sm font-bold text-gray-700 hover:bg-white"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => handleConfirm()}
                        disabled={!selectedId}
                        className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                    >
                        <Check size={16} /> Select
                    </button>
                </div>
            </div>
        </Modal>
    );
}
