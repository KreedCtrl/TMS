import { useState, useEffect } from 'react';
import { Search, MapPin, TrendingUp } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';

interface LocationSearchModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (loc: any) => void;
}

export function LocationSearchModal({ isOpen, onClose, onSelect }: LocationSearchModalProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [locations, setLocations] = useState<any[]>([]);

    useEffect(() => {
        if (!isOpen) return;
        const timer = setTimeout(() => {
            api.getLocations(searchTerm, 30)
                .then((data) => {
                    const activeOnly = (data || []).filter((l: any) => l.status !== 'INACTIVE');
                    setLocations(activeOnly);
                })
                .catch((err) => console.error('Failed to search locations:', err));
        }, 200);
        return () => clearTimeout(timer);
    }, [isOpen, searchTerm]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Select Saved Hub / Frequent Facility" size="lg">
            <div className="flex flex-col h-[500px]">
                <div className="p-4 bg-white dark:bg-slate-900 border-b border-gray-200">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search frequent hubs by name, country (RO, DE...), postal code, or city..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded shadow-sm focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                        <Search size={18} className="absolute left-3 top-2.5 text-gray-400" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto bg-gray-50 p-3 space-y-2">
                    {locations.map((loc) => (
                        <div
                            key={loc.id}
                            onClick={() => {
                                onSelect(loc);
                                onClose();
                            }}
                            className="bg-white p-3 rounded-md border border-gray-200 hover:border-blue-500 hover:shadow-md cursor-pointer transition-all flex gap-3 group items-start"
                        >
                            <div className="mt-0.5">
                                <MapPin size={18} className="text-blue-600 group-hover:scale-110 transition-transform" />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <div className="font-bold text-[#172b4d] text-sm group-hover:text-blue-600">
                                        {loc.name}
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                        <TrendingUp size={11} /> Used {loc.usage_count ?? loc.usageCount ?? 0}×
                                    </span>
                                </div>
                                <div className="text-xs text-gray-600 mt-0.5">{loc.address}</div>
                                <div className="text-xs text-gray-500 font-semibold mt-1 flex items-center gap-2">
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono">
                                        {loc.country || 'RO'}-{loc.zip_code}
                                    </span>
                                    <span>{loc.city}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                    {locations.length === 0 && (
                        <div className="p-8 text-center text-gray-400 text-xs">
                            No saved facilities match your query. Tip: For one-off addresses, simply type Country + Postal Code directly in the Stop form!
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
}
