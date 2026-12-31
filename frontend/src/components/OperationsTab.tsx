import { useState } from 'react';
import { RefreshCw, Unlink, Link } from 'lucide-react';
import { notifyError } from '../utils/feedback';
import { AssetSelectModal, type FleetSelection } from './modals/AssetSelectModal';

interface OperationsTabProps {
    mode: string;
    data: any;
    stops: any[];
    updateData: (field: string, val: any) => void;
}

export function OperationsTab({ mode, data, stops, updateData }: OperationsTabProps) {
    const isEditing = mode === 'EDIT' || mode === 'CREATE';
    const [isAssetModalOpen, setAssetModalOpen] = useState(false);

    const isAssigned = !!data?.truck || !!data?.driver1;
    const hasExecutedStops = stops.some((s) => s.actualIn || s.actual_in || s.actualOut || s.actual_out);

    const handleOpenAssign = () => {
        if (data?.isHold) {
            notifyError('This order is on hold. Release the hold before assigning a unit.');
            return;
        }
        setAssetModalOpen(true);
    };

    const handleAssetsSelected = (assets: FleetSelection) => {
        updateData('truck', assets.truck);
        updateData('trailer', assets.trailer);
        updateData('driver1', assets.driver1);
        updateData('driver2', assets.driver2);
        if (!hasExecutedStops) {
            updateData('status', 'PREASSIGNED');
        }
    };

    const handleUnassign = () => {
        if (hasExecutedStops) {
            notifyError('This order has completed stops, so the unit cannot be unassigned.');
            return;
        }
        updateData('truck', '');
        updateData('trailer', '');
        updateData('driver1', '');
        updateData('driver2', '');
        updateData('status', 'AVAILABLE');
    };

    const firstStop = stops[0];
    const firstActIn = firstStop?.actualIn || firstStop?.actual_in || '';
    const firstActOut = firstStop?.actualOut || firstStop?.actual_out || '';

    const pickupMovement =
        isAssigned && firstStop
            ? {
                  id: 'pickup-movement',
                  type: 'EMPTY → PU',
                  movId: 'MOV-PU-1000',
                  status: firstActOut ? 'Completed' : firstActIn ? 'Arrived' : 'Pending',
                  originType: 'From',
                  originCity: 'Fleet Position',
                  destType: (firstStop.type || firstStop.stopType || 'PU').toUpperCase(),
                  destCity: `${firstStop.country || 'RO'}-${firstStop.zip || ''} ${firstStop.city || ''}`.trim() || 'First Stop',
                  distance: 'Positioning',
                  truck: data?.truck || '—',
                  trailer: data?.trailer || '—',
                  driver1: data?.driver1 || '—',
                  driver2: data?.driver2 || '',
                  schedStart:
                      `${firstStop.dateFrom || firstStop.date_from || ''} ${firstStop.timeFrom || firstStop.time_from || ''}`.trim() || '—',
                  schedEnd:
                      `${firstStop.dateTill || firstStop.date_till || ''} ${firstStop.timeTill || firstStop.time_till || ''}`.trim() || '—',
                  actIn: firstActIn || '—',
                  actOut: firstActOut || '—',
              }
            : null;

    const loadedMovements = [];
    for (let i = 1; i < stops.length; i++) {
        const prevStop = stops[i - 1];
        const currentStop = stops[i];

        const originCityStr = `${prevStop.country || 'RO'}-${prevStop.zip || ''} ${prevStop.city || ''}`.trim() || '—';
        const destCityStr = `${currentStop.country || 'RO'}-${currentStop.zip || ''} ${currentStop.city || ''}`.trim() || '—';

        const schedStartStr =
            `${currentStop.dateFrom || currentStop.date_from || ''} ${currentStop.timeFrom || currentStop.time_from || ''}`.trim() || '—';
        const schedEndStr =
            `${currentStop.dateTill || currentStop.date_till || ''} ${currentStop.timeTill || currentStop.time_till || ''}`.trim() || '—';

        const actualInStr = currentStop.actualIn || currentStop.actual_in || '';
        const actualOutStr = currentStop.actualOut || currentStop.actual_out || '';

        let rowStatus = 'Pending';
        if (actualInStr && actualOutStr) rowStatus = 'Completed';
        else if (actualInStr) rowStatus = 'Arrived';

        const stopTypeLabel = (currentStop.type || currentStop.stopType || currentStop.stop_type || 'DEL').toUpperCase();
        const kmVal = Number(currentStop.miles ?? currentStop.distanceKm ?? currentStop.distance_km ?? 0);

        loadedMovements.push({
            id: `loaded-mov-${currentStop.id || i}`,
            type: stopTypeLabel,
            movId: `MOV-LOAD-${1000 + i}`,
            status: rowStatus,
            originType: (prevStop.type || prevStop.stopType || 'PU').toUpperCase(),
            originCity: originCityStr,
            destType: stopTypeLabel,
            destCity: destCityStr,
            distance: kmVal > 0 ? `${kmVal} km` : '—',
            truck: data?.truck || '—',
            trailer: data?.trailer || '—',
            driver1: data?.driver1 || '—',
            driver2: data?.driver2 || '',
            schedStart: schedStartStr,
            schedEnd: schedEndStr,
            actIn: actualInStr || '—',
            actOut: actualOutStr || '—',
        });
    }

    const allMovements = pickupMovement ? [pickupMovement, ...loadedMovements] : loadedMovements;

    const fieldStandard =
        'px-2.5 py-1 text-xs border border-gray-200 rounded bg-gray-50 text-gray-700 min-h-[28px] flex items-center';
    const readOnlyBox =
        'bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm font-bold text-gray-800 min-h-[36px] w-full flex items-center';

    return (
        <div className="p-5 space-y-6 overflow-y-auto h-full">
            <div className="bg-white border border-gray-300 rounded-lg shadow-sm">
                <div className="flex justify-between items-center px-4 py-3 border-b border-gray-200 bg-gray-50">
                    <h3 className="text-xs font-bold text-gray-700 uppercase">Assigned Power Unit</h3>
                    {isEditing && (
                        <div className="flex gap-2">
                            {isAssigned ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleOpenAssign}
                                        className="px-3 py-1.5 bg-white border border-gray-300 rounded-md text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
                                    >
                                        <RefreshCw size={13} /> Reassign
                                    </button>
                                    <button
                                        type="button"
                                        disabled={hasExecutedStops}
                                        onClick={handleUnassign}
                                        className="px-3 py-1.5 bg-red-50 border border-red-200 rounded-md text-xs font-bold text-red-600 hover:bg-red-100 flex items-center gap-1.5 disabled:opacity-50"
                                    >
                                        <Unlink size={13} /> Unassign
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleOpenAssign}
                                    className="px-3.5 py-1.5 bg-blue-600 text-white rounded-md text-xs font-bold hover:bg-blue-700 flex items-center gap-1.5"
                                >
                                    <Link size={13} /> Assign Unit
                                </button>
                            )}
                        </div>
                    )}
                </div>
                <div className="p-4 grid grid-cols-4 gap-5">
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Tractor (Truck)</label>
                        <div className={readOnlyBox}>{data?.truck || '—'}</div>
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Trailer</label>
                        <div className={readOnlyBox}>{data?.trailer || '—'}</div>
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Driver 1</label>
                        <div className={readOnlyBox}>{data?.driver1 || '—'}</div>
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Co-Driver</label>
                        <div className={readOnlyBox}>{data?.driver2 || '—'}</div>
                    </div>
                </div>
            </div>

            <div className="bg-white border border-gray-300 rounded-lg shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                    <h3 className="text-xs font-bold text-gray-700 uppercase">Route Movements &amp; Stop Execution</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-gray-100 text-gray-600 uppercase">
                            <tr>
                                <th className="px-3 py-2.5 font-bold border-b border-gray-200">Leg / ID</th>
                                <th className="px-3 py-2.5 font-bold border-b border-gray-200">Status</th>
                                <th className="px-3 py-2.5 font-bold border-b border-gray-200">Origin → Destination</th>
                                <th className="px-3 py-2.5 font-bold border-b border-gray-200">Distance</th>
                                <th className="px-3 py-2.5 font-bold border-b border-gray-200">Asset</th>
                                <th className="px-3 py-2.5 font-bold border-b border-gray-200">Scheduled</th>
                                <th className="px-3 py-2.5 font-bold border-b border-gray-200">Actual In / Out</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {allMovements.map((mov) => (
                                <tr key={mov.id} className="hover:bg-blue-50/50 transition-colors">
                                    <td className="px-3 py-2.5 align-top">
                                        <div className={`font-bold ${mov.type.includes('EMPTY') ? 'text-amber-600' : 'text-blue-600'}`}>
                                            {mov.type}
                                        </div>
                                        <div className="text-gray-400 font-mono text-[10px]">{mov.movId}</div>
                                    </td>
                                    <td className="px-3 py-2.5 align-top">
                                        <span
                                            className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                                                mov.status === 'Completed'
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : mov.status === 'Arrived'
                                                      ? 'bg-blue-100 text-blue-800'
                                                      : 'bg-gray-100 text-gray-600'
                                            }`}
                                        >
                                            {mov.status}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5 align-top space-y-1 min-w-[180px]">
                                        <div className={fieldStandard}>
                                            <span className="text-gray-400 font-semibold mr-1.5">{mov.originType}:</span>
                                            {mov.originCity}
                                        </div>
                                        <div className={fieldStandard}>
                                            <span className="text-gray-400 font-semibold mr-1.5">{mov.destType}:</span>
                                            {mov.destCity}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5 align-top font-mono font-bold text-slate-700">{mov.distance}</td>
                                    <td className="px-3 py-2.5 align-top space-y-1 min-w-[130px]">
                                        <div className={fieldStandard}>Trk: {mov.truck}</div>
                                        <div className={fieldStandard}>
                                            {mov.driver1} {mov.driver2 ? `& ${mov.driver2}` : ''}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5 align-top space-y-1 min-w-[130px]">
                                        <div className={fieldStandard}>{mov.schedStart}</div>
                                        <div className={fieldStandard}>{mov.schedEnd}</div>
                                    </td>
                                    <td className="px-3 py-2.5 align-top space-y-1 min-w-[130px]">
                                        <div className={fieldStandard}>In: {mov.actIn}</div>
                                        <div className={fieldStandard}>Out: {mov.actOut}</div>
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
                requiredEquipment={data?.equipmentRequired}
                onSelect={handleAssetsSelected}
            />
        </div>
    );
}
