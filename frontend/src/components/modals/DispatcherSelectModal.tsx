import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';

interface DispatcherSelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (dispatcherName: string) => void;
}

export function DispatcherSelectModal({ isOpen, onClose, onSelect }: DispatcherSelectModalProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [dispatchers, setDispatchers] = useState<any[]>([]);

    useEffect(() => {
        if (isOpen) {
            api.getDispatchers()
                .then(data => {
                    const activeOnly = data.filter((d: any) => d.status !== 'INACTIVE');
                    setDispatchers(activeOnly);
                });
        }
    }, [isOpen]);

    const filteredList = dispatchers.filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase()));

    const handleConfirm = () => {
        const user = dispatchers.find(u => u.id === selectedId);
        if (user) {
            onSelect(user.name);
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Select Dispatcher" size="sm">
            <div className="flex flex-col h-[400px]">
                <div className="p-3 border-b border-gray-200 bg-gray-50">
                    <input
                        type="text"
                        placeholder="Search..."
                        className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex-1 overflow-y-auto">
                    {filteredList.map((user) => (
                        <div
                            key={user.id}
                            onClick={() => setSelectedId(user.id)}
                            className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 transition-colors ${selectedId === user.id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                        >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${selectedId === user.id ? 'bg-blue-200 text-blue-800' : 'bg-gray-200 text-gray-600'}`}>
                                {user.name.charAt(0)}
                            </div>
                            <div className="text-sm font-bold text-[#172b4d]">
                                {user.name} {user.office ? `(${user.office})` : ''}
                            </div>
                            {selectedId === user.id && <Check size={16} className="ml-auto text-blue-600" />}
                        </div>
                    ))}
                </div>
                <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2 shrink-0">
                    <button onClick={onClose} className="px-3 py-1.5 border border-gray-300 rounded text-xs font-bold">Cancel</button>
                    <button onClick={handleConfirm} disabled={!selectedId} className="px-3 py-1.5 bg-[#0052cc] text-white rounded text-xs font-bold disabled:opacity-50">Select</button>
                </div>
            </div>
        </Modal>
    );
}