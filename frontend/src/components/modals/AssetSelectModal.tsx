import { useState, useEffect } from 'react';
import { Check, Truck } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';
import { askConfirm } from '../../utils/feedback';

export interface FleetSelection {
    truck: string;
    trailer: string;
    trailerType?: string;
    driver1: string;
    driver2: string;
}

interface AssetSelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    requiredEquipment?: string;
    onSelect: (assets: FleetSelection, powerUnitId: number) => void;
}

export function isEquipmentCompatible(required?: string, trailerType?: string): boolean {
    if (!required?.trim() || !trailerType?.trim()) return true;
    const req = required.trim().toLowerCase();
    const trl = trailerType.trim().toLowerCase();
    if (req === 'r' || req.includes('reefer') || req.includes('frigo')) return trl.includes('reefer');
    if (req.includes('tautliner') || req.includes('curtain') || req === 'v' || req.includes('van')) {
        return trl.includes('tautliner') || trl.includes('mega') || trl.includes('box') || trl.includes('van');
    }
    if (req.includes('mega')) return trl.includes('mega');
    if (req === 'f' || req.includes('flat')) return trl.includes('flat');
    if (req.includes('box')) return trl.includes('box') || trl.includes('reefer');
    return true;
}

export function AssetSelectModal({ isOpen, onClose, requiredEquipment, onSelect }: AssetSelectModalProps) {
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

    const handleConfirm = async (idToUse = selectedAssetId) => {
        const pu = powerUnits.find((a) => a.id === idToUse);
        if (!pu) return;

        const truck = trucks.find((t) => t.id === pu.truck_id);
        const driver1 = drivers.find((d) => d.id === pu.driver_id);
        const driver2 = drivers.find((d) => d.id === pu.driver2_id);
        const trailer = trailers.find((t) => t.id === pu.trailer_id);
        const trailerType = trailer?.type || '';

        if (!isEquipmentCompatible(requiredEquipment, trailerType)) {
            const proceed = await askConfirm({
                title: 'Trailer does not match',
                message: `The order requires ${requiredEquipment}, but this unit has ${
                    trailerType ? `a ${trailerType} trailer` : 'no trailer'
                }.`,
                confirmLabel: 'Assign anyway',
            });
            if (!proceed) return;
        }

        onSelect(
            {
                truck: truck ? truck.unit_number || truck.unitNumber || pu.name : pu.name,
                trailer: trailer ? trailer.unit_number || trailer.unitNumber || '' : '',
                trailerType,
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
                {requiredEquipment && (
                    <div className="px-4 py-2 bg-blue-50 dark:bg-blue-950/50 border-b border-blue-200 text-xs text-blue-800 dark:text-blue-200 font-semibold">
                        Required Equipment: <span className="font-bold">{requiredEquipment}</span>
                    </div>
                )}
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
                        const compatible = isEquipmentCompatible(requiredEquipment, trailer?.type);

                        return (
                            <div
                                key={item.id}
                                onClick={() => setSelectedAssetId(item.id)}
                                onDoubleClick={() => handleConfirm(item.id)}
                                className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 transition-colors ${
                                    selectedAssetId === item.id ? 'bg-blue-50 dark:bg-blue-950/50' : 'hover:bg-gray-50'
                                }`}
                            >
                                <div className="w-8 h-8 rounded bg-gray-200 dark:bg-slate-800 flex items-center justify-center text-gray-600">
                                    <Truck size={16} />
                                </div>
                                <div className="flex-1">
                                    <div className="text-sm font-bold text-[#172b4d] flex items-center gap-2">
                                        <span>
                                            {item.name} {truck ? `(Trk: ${truck.unit_number || truck.unitNumber})` : ''}
                                        </span>
                                        {!compatible && (
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                                                Mismatch
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                        {driver ? driver.name : 'No driver'}
                                        {driver2 ? ` / ${driver2.name}` : ''}
                                        {trailer
                                            ? ` | Trl: ${trailer.unit_number || trailer.unitNumber} (${trailer.type || 'N/A'})`
                                            : ' | Solo Tractor'}
                                    </div>
                                </div>
                                {selectedAssetId === item.id && <Check size={16} className="ml-auto text-blue-600" />}
                            </div>
                        );
                    })}
                </div>
                <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2">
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
                        disabled={!selectedAssetId}
                        className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-bold hover:bg-blue-700 disabled:opacity-50"
                    >
                        Assign
                    </button>
                </div>
            </div>
        </Modal>
    );
}
