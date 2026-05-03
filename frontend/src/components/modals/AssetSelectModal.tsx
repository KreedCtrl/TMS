import { useState, useEffect } from 'react';
import { Check, Truck } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';

interface AssetSelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (assets: { truck: string, trailer: string, driver1: string, driver2: string }) => void;
}

export function AssetSelectModal({ isOpen, onClose, onSelect }: AssetSelectModalProps) {
    const [assets, setAssets] = useState<any[]>([]);
    const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            api.getAssets()
                .then(data => setAssets(data));
        }
    }, [isOpen]);

    const handleConfirm = () => {
        const asset = assets.find(a => a.id === selectedAssetId);
        if (asset) {
            onSelect({
                truck: asset.truck,
                trailer: asset.trailer,
                driver1: asset.driver1,
                driver2: asset.driver2 || ''
            });
            onClose();
        }
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Assign Power Unit" size="md">
            <div className="flex flex-col h-[450px]">
                <div className="p-3 bg-gray-50 text-xs text-gray-500">Select available Power Unit (Truck + Trailer + Driver)</div>
                <div className="flex-1 overflow-y-auto">
                    {assets.map((item) => (
                        <div
                            key={item.id}
                            onClick={() => setSelectedAssetId(item.id)}
                            className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 transition-colors ${selectedAssetId === item.id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                        >
                            <div className="w-8 h-8 rounded bg-gray-200 flex items-center justify-center text-gray-600"><Truck size={16} /></div>
                            <div>
                                <div className="text-sm font-bold text-[#172b4d]">Truck {item.truck} / Trailer {item.trailer}</div>
                                <div className="text-xs text-gray-500">{item.driver1} {item.driver2 && `& ${item.driver2}`}</div>
                            </div>
                            {selectedAssetId === item.id && <Check size={16} className="ml-auto text-blue-600" />}
                        </div>
                    ))}
                </div>
                <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end">
                    <button onClick={handleConfirm} disabled={!selectedAssetId} className="px-4 py-2 bg-[#0052cc] text-white rounded text-sm font-bold hover:bg-blue-700 disabled:opacity-50">Assign</button>
                </div>
            </div>
        </Modal>
    );
}