import { useState } from 'react';
import { RefreshCw, Unlink, Link } from 'lucide-react';
import { AssetSelectModal } from './modals/AssetSelectModal';

export function OperationsTab({ mode, data, stops, updateData }: { mode: string; orderId?: number | null; data: any; stops: any[]; updateData: (field: string, val: any) => void; onFleetRefresh?: () => Promise<any> }) {
    const isEditing = mode !== 'VIEW';
    const [isAssetModalOpen, setAssetModalOpen] = useState(false);

    const isAssigned = !!data?.truck || !!data?.driver1;

    const handleAssetsSelected = (assets: { truck: string, trailer: string, driver1: string, driver2: string }) => {
        updateData('truck', assets.truck);
        updateData('trailer', assets.trailer);
        updateData('driver1', assets.driver1);
        updateData('driver2', assets.driver2);
        updateData('status', 'PREASSIGNED');
    };

    const handleUnassign = () => {
        updateData('truck', '');
        updateData('trailer', '');
        updateData('driver1', '');
        updateData('driver2', '');
        updateData('status', 'AVAILABLE');
    };


    const emptyMovementTemplate = stops.length > 0 ? {
        id: 'empty-movement-template',
        type: 'EMPTY',
        movId: 'MOV-DEADHEAD',
        status: 'Pending',
        originType: 'Empty',
        originCity: 'Last Location',
        destType: 'PU',
        destCity: `${stops[0].city || ''}, ${stops[0].state || ''}`.replace(/^, | , $/g, '') || 'First Stop',
        distance: 0,
        truck: data?.truck || '—',
        trailer: data?.trailer || '—',
        driver1: data?.driver1 || '—',
        driver2: data?.driver2 || '',
        schedStart: `${stops[0].dateFrom || stops[0].date_from || ''} ${stops[0].timeFrom || stops[0].time_from || ''}`.trim() || '—',
        schedEnd: '—',
        actIn: '—',
        actOut: '—',
        isStrict: false,
    } : null;

    const loadedMovements = [];
    for (let i = 1; i < stops.length; i++) {
        const prevStop = stops[i - 1];
        const currentStop = stops[i];

        const originCityStr = `${prevStop.city || ''}, ${prevStop.state || ''}`.replace(/^, | , $/g, '') || '—';
        const destCityStr = `${currentStop.city || ''}, ${currentStop.state || ''}`.replace(/^, | , $/g, '') || '—';

        const schedStartStr = `${currentStop.dateFrom || currentStop.date_from || ''} ${currentStop.timeFrom || currentStop.time_from || ''}`.trim() || '—';
        const schedEndStr = `${currentStop.dateTill || currentStop.date_till || ''} ${currentStop.timeTill || currentStop.time_till || ''}`.trim() || '—';

        const actualInStr = currentStop.actualIn || currentStop.actual_in || '';
        const actualOutStr = currentStop.actualOut || currentStop.actual_out || '';

        let rowStatus = 'Pending';
        if (actualInStr && actualOutStr) rowStatus = 'Completed';
        else if (actualInStr) rowStatus = 'Arrived';

        loadedMovements.push({
            id: `loaded-mov-${currentStop.id || i}`,
            type: (currentStop.stopType || currentStop.stop_type || 'DEL').toUpperCase(),
            movId: `MOV-LOAD-${1000 + i}`,
            status: rowStatus,
            originType: 'From',
            originCity: originCityStr,
            destType: (currentStop.stopType || currentStop.stop_type || 'DEL').toUpperCase(),
            destCity: destCityStr,
            distance: 0,
            truck: data?.truck || '—',
            trailer: data?.trailer || '—',
            driver1: data?.driver1 || '—',
            driver2: data?.driver2 || '',
            schedStart: schedStartStr,
            schedEnd: schedEndStr,
            actIn: actualInStr || '—',
            actOut: actualOutStr || '—',
            isStrict: currentStop.isStrict || false,
        });
    }

    const allMovements = emptyMovementTemplate ? [emptyMovementTemplate, ...loadedMovements] : [];
    
    const fieldStandard = "px-2 py-1 text-xs border border-gray-200 rounded bg-gray-50 text-gray-700 min-h-[26px] flex items-center";
    const readOnlyBox = "bg-gray-50 border border-gray-200 rounded px-3 py-1.5 text-sm font-bold text-gray-700 min-h-[34px] w-full flex items-center shadow-inner";

    return (
        <div className="p-4 space-y-6">
            <div className="bg-white border border-gray-200 rounded shadow-sm">
                <div className="flex justify-between items-center p-3 border-b border-gray-100 bg-gray-50">
                    <h3 className="text-xs font-bold text-gray-700 uppercase">Assigned Power Unit</h3>
                    {isEditing && (
                        <div className="flex gap-2">
                            {isAssigned ? (
                                <>
                                    <button onClick={() => setAssetModalOpen(true)} className="px-3 py-1 bg-white border border-gray-300 rounded text-[10px] font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-1">
                                        <RefreshCw size={12} /> Reassign
                                    </button>
                                    <button onClick={handleUnassign} className="px-3 py-1 bg-red-50 border border-red-200 rounded text-[10px] font-bold text-red-600 hover:bg-red-100 flex items-center gap-1">
                                        <Unlink size={12} /> Unassign
                                    </button>
                                </>
                            ) : (
                                <button onClick={() => setAssetModalOpen(true)} className="px-3 py-1 bg-blue-500 text-white rounded text-[10px] font-bold hover:bg-blue-600 flex items-center gap-1">
                                    <Link size={12} /> Assign Unit
                                </button>
                            )}
                        </div>
                    )}
                </div>
                <div className="p-4 grid grid-cols-4 gap-6">
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Truck</label>
                        <div className={readOnlyBox}>{data?.truck || '—'}</div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Trailer</label>
                        <div className={readOnlyBox}>{data?.trailer || '—'}</div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Driver 1</label>
                        <div className={readOnlyBox}>{data?.driver1 || '—'}</div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Driver 2</label>
                        <div className={readOnlyBox}>{data?.driver2 || '—'}</div>
                    </div>
                </div>
            </div>

            <div className="bg-white border border-gray-200 rounded shadow-sm">
                <div className="flex justify-between items-center p-3 border-b border-gray-100 bg-gray-50">
                    <h3 className="text-xs font-bold text-gray-700 uppercase">Movements (Dispatch)</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-[10px] border-collapse">
                        <thead className="bg-gray-100 text-gray-600 uppercase">
                            <tr>
                                <th className="px-3 py-2 font-bold border-b border-gray-200">Type / ID</th>
                                <th className="px-3 py-2 font-bold border-b border-gray-200">Status</th>
                                <th className="px-3 py-2 font-bold border-b border-gray-200">Origin / Dest</th>
                                <th className="px-3 py-2 font-bold border-b border-gray-200">Distance</th>
                                <th className="px-3 py-2 font-bold border-b border-gray-200">Asset</th>
                                <th className="px-3 py-2 font-bold border-b border-gray-200">Schedule</th>
                                <th className="px-3 py-2 font-bold border-b border-gray-200">Actual</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {allMovements.map(mov => (
                                <tr key={mov.id} className="hover:bg-blue-50 transition-colors">
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5">
                                            <div className={`font-bold ${mov.type === 'EMPTY' ? 'text-amber-600' : 'text-blue-700'}`}>{mov.type}</div>
                                            <div className="text-gray-400 font-mono text-[9px]">{mov.movId}</div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <span className={`px-1.5 py-0.5 rounded font-bold text-[9px] uppercase ${
                                            mov.status === 'Completed' ? 'bg-green-100 text-green-700' :
                                            mov.status === 'Arrived' ? 'bg-blue-100 text-blue-700' :
                                            mov.type === 'EMPTY' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'
                                        }`}>{mov.status}</span>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5 min-w-[150px]">
                                            <div className={fieldStandard}><span className="text-gray-400 font-medium mr-1">{mov.originType}:</span> {mov.originCity}</div>
                                            <div className={fieldStandard}><span className="text-gray-400 font-medium mr-1">{mov.destType}:</span> {mov.destCity}</div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="font-medium text-gray-400 italic">{mov.distance}</div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5 min-w-[120px]">
                                            <div className={fieldStandard}><span className="text-gray-400 text-[9px] uppercase mr-1 w-4">Trk</span>{mov.truck}</div>
                                            <div className={fieldStandard}>
                                                <span className="text-gray-400 text-[9px] uppercase mr-1 w-4">Dr</span>
                                                <div className="truncate">{mov.driver1} {mov.driver2 ? `& ${mov.driver2}` : ''}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5 min-w-[110px]">
                                            <div className={fieldStandard}>{mov.schedStart}</div>
                                            <div className={fieldStandard}>{mov.schedEnd}</div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5 min-w-[110px]">
                                            <div className={fieldStandard}>{mov.actIn}</div>
                                            <div className={fieldStandard}>{mov.actOut}</div>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <AssetSelectModal
                isOpen={isAssetModalOpen}
                onClose={() => setAssetModalOpen(false)}
                onSelect={handleAssetsSelected}
            />
        </div>
    );
}