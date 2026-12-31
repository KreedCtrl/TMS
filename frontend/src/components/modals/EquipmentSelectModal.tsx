import { useState, useEffect } from 'react';
import { Search, Check, Truck } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';

interface EquipmentSelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (val: string) => void;
}

export function EquipmentSelectModal({ isOpen, onClose, onSelect }: EquipmentSelectModalProps) {
    const [list, setList] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            setSearchTerm('');
            setSelectedId(null);
            api.getEquipmentTypes()
                .then((data) => {
                    const activeOnly = (data || []).filter((e: any) => e.status !== 'INACTIVE');
                    setList(activeOnly);
                })
                .catch((err) => console.error('Failed to load equipment types:', err));
        }
    }, [isOpen]);

    const filteredList = list.filter((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleConfirm = (idToUse = selectedId) => {
        const item = list.find((i) => i.id === idToUse);
        if (item) {
            onSelect(item.name);
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Select Equipment" size="sm">
            <div className="flex flex-col h-[400px]">
                <div className="p-3 border-b border-gray-200 bg-gray-50">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search equipment..."
                            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                        <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {filteredList.map((item) => (
                        <div
                            key={item.id}
                            onClick={() => setSelectedId(item.id)}
                            onDoubleClick={() => handleConfirm(item.id)}
                            className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 ${
                                selectedId === item.id ? 'bg-blue-50' : 'hover:bg-gray-50'
                            }`}
                        >
                            <Truck size={16} className="text-gray-500" />
                            <div className="text-sm font-bold text-[#172b4d]">{item.name}</div>
                            {selectedId === item.id && <Check size={16} className="ml-auto text-blue-600" />}
                        </div>
                    ))}
                    {filteredList.length === 0 && (
                        <div className="p-6 text-center text-gray-400 text-xs">No equipment types found.</div>
                    )}
                </div>
                <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2 shrink-0">
                    <button type="button" onClick={onClose} className="px-3 py-1.5 border border-gray-300 rounded text-xs font-bold">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => handleConfirm()}
                        disabled={!selectedId}
                        className="px-3 py-1.5 bg-[#0052cc] text-white rounded text-xs font-bold disabled:opacity-50"
                    >
                        Select
                    </button>
                </div>
            </div>
        </Modal>
    );
}
