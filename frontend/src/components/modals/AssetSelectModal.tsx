import { useState, useEffect } from 'react';
import { Check, Truck } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';

export interface FleetSelection {
    truck: string;
    trailer: string;
    driver1: string;
    driver2: string;
}

interface AssetSelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (assets: FleetSelection, powerUnitId: number) => void;
}

export function AssetSelectModal({ isOpen, onClose, onSelect }: AssetSelectModalProps) {
    const [powerUnits, setPowerUnits] = useState<any[]>([]);
    const [trucks, setTrucks] = useState<any[]>([]);
    const [drivers, setDrivers] = useState<any[]>([]);
    const [trailers, setTrailers] = useState<any[]>([]);
    const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            Promise.all([
                api.getResourceList('power_units'),
                api.getResourceList('trucks'),
                api.getResourceList('drivers'),
                api.getResourceList('trailers'),
            ])
                .then(([puData, truckData, driverData, trailerData]) => {
                    setPowerUnits((puData || []).filter((p: any) => p.status !== 'INACTIVE'));
                    setTrucks(truckData || []);
                    setDrivers(driverData || []);
                    setTrailers(trailerData || []);
                    setSelectedAssetId(null);
                })
                .catch((err) => console.error('Failed to load fleet resources:', err));
        }
    }, [isOpen]);

    const handleConfirm = () => {
        const pu = powerUnits.find((a) => a.id === selectedAssetId);
        if (!pu) return;

        const truck = trucks.find((t) => t.id === pu.truck_id);
        const driver1 = drivers.find((d) => d.id === pu.driver_id);
        const driver2 = drivers.find((d) => d.id === pu.driver2_id);
        const trailer = trailers.find((t) => t.id === pu.trailer_id);

        onSelect(
            {
                truck: truck ? truck.unit_number || truck.unitNumber || pu.name : pu.name,
                trailer: trailer ? trailer.unit_number || trailer.unitNumber || '' : '',
                driver1: driver1 ? driver1.name : '',
                driver2: driver2 ? driver2.name : '',
            },
            pu.id
        );
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Assign Power Unit" size="md">
            <div className="flex flex-col h-[450px]">
                <div className="flex-1 overflow-y-auto">
                    {powerUnits.length === 0 && (
                        <div className="p-4 text-center text-gray-500 text-sm">
                            No active power units. Add one from Resources.
                        </div>
                    )}
                    {powerUnits.map((item) => {
                        const truck = trucks.find((t) => t.id === item.truck_id);
                        const driver = drivers.find((d) => d.id === item.driver_id);
                        const driver2 = drivers.find((d) => d.id === item.driver2_id);
                        const trailer = trailers.find((t) => t.id === item.trailer_id);

                        return (
                            <div
                                key={item.id}
                                onClick={() => setSelectedAssetId(item.id)}
                                className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 transition-colors ${
                                    selectedAssetId === item.id ? 'bg-blue-50' : 'hover:bg-gray-50'
                                }`}
                            >
                                <div className="w-8 h-8 rounded bg-gray-200 flex items-center justify-center text-gray-600">
                                    <Truck size={16} />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-[#172b4d]">
                                        Unit {item.name}{' '}
                                        {truck ? `(Trk: ${truck.unit_number || truck.unitNumber})` : ''}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                        {driver ? driver.name : 'No driver'}
                                        {driver2 ? ` / ${driver2.name}` : ''}
                                        {trailer ? ` | Trl: ${trailer.unit_number || trailer.unitNumber}` : ''}
                                    </div>
                                </div>
                                {selectedAssetId === item.id && <Check size={16} className="ml-auto text-blue-600" />}
                            </div>
                        );
                    })}
                </div>
                <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 border border-gray-300 rounded text-sm font-bold text-gray-700 hover:bg-white"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={!selectedAssetId}
                        className="px-4 py-2 bg-[#0052cc] text-white rounded text-sm font-bold hover:bg-blue-700 disabled:opacity-50"
                    >
                        Assign
                    </button>
                </div>
            </div>
        </Modal>
    );
}
