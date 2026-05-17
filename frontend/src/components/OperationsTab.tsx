import { useState } from 'react';
import { Truck, User, RefreshCw, Unlink, Container, Link } from 'lucide-react';
import { AssetSelectModal } from './modals/AssetSelectModal'; 

export function OperationsTab({ mode, data, updateData }: { mode: string; data: any; updateData: (field: string, val: any) => void }) {
    const isEditing = mode !== 'VIEW';
    const [isAssetModalOpen, setAssetModalOpen] = useState(false);

    // Citim starea REALĂ direct din obiectul ordinului transmis din OrderEntry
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

    const stops = data?.stops || [];
    
    // 1. GENERARE TEMPLATE DEADHEAD (EMPTY MOVEMENT)
    const emptyMovementTemplate = stops.length > 0 ? {
        id: 'empty-movement-template',
        type: 'EMPTY',
        movId: 'MOV-DEADHEAD',
        status: 'Pending',
        originType: 'Empty',
        originCity: 'Camion Last Location (Template)',
        destType: 'PU',
        destCity: `${stops[0].city || ''}, ${stops[0].state || ''}`.replace(/^, | , $/g, '') || 'First Stop',
        distance: 0,
        truck: data?.truck || '—',
        trailer: data?.trailer || '—',
        driver1: data?.driver1 || '—',
        driver2: data?.driver2 || '',
        schedStart: `${stops[0].dateFrom || stops[0].date_from || ''} ${stops[0].timeFrom || stops[0].time_from || ''}`.trim() || '—',
        schedEnd: '',
        isStrict: false,
    } : null;

    // 2. GENERARE RANDURI SEPARATE PENTRU FIECARE STOP REAL DIN BAZA DE DATE
    const loadedMovements = [];
    for (let i = 1; i < stops.length; i++) {
        const prevStop = stops[i - 1];
        const currentStop = stops[i];
        
        const originCityStr = `${prevStop.city || ''}, ${prevStop.state || ''}`.replace(/^, | , $/g, '') || '—';
        const destCityStr = `${currentStop.city || ''}, ${currentStop.state || ''}`.replace(/^, | , $/g, '') || '—';
        
        const schedStartStr = `${currentStop.dateFrom || currentStop.date_from || ''} ${currentStop.timeFrom || currentStop.time_from || ''}`.trim() || '—';
        const schedEndStr = `${currentStop.dateTill || currentStop.date_till || ''} ${currentStop.timeTill || currentStop.time_till || ''}`.trim() || '';

        loadedMovements.push({
            id: `loaded-mov-${currentStop.id || i}`,
            type: (currentStop.stopType || currentStop.stop_type || 'DEL').toUpperCase(),
            movId: `MOV-LOAD-${1000 + i}`,
            status: 'Pending',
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
            isStrict: currentStop.isStrict || false,
        });
    }

    const allMovements = emptyMovementTemplate ? [emptyMovementTemplate, ...loadedMovements] : [];
    const fieldStandard = "px-2 py-1 text-xs border border-gray-200 rounded bg-gray-50 text-gray-700 min-h-[26px] flex items-center";

    return (
        <div className="p-4 space-y-6">
            
            {/* --- PANOUL BANNER PRINCIPAL (ASSIGNED POWER UNIT) --- */}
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
                <div className="p-4 flex gap-8">
                    {isAssigned ? (
                        <>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600"><Truck size={20} /></div>
                                <div>
                                    <div className="text-[10px] font-bold text-gray-500 uppercase">Truck</div>
                                    <div className="text-sm font-bold text-[#172b4d]">{data?.truck || '—'}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"><Container size={20} /></div>
                                <div>
                                    <div className="text-[10px] font-bold text-gray-500 uppercase">Trailer</div>
                                    <div className="text-sm font-bold text-[#172b4d]">{data?.trailer || '—'}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600"><User size={20} /></div>
                                <div>
                                    <div className="text-[10px] font-bold text-gray-500 uppercase">Drivers</div>
                                    <div className="text-sm font-bold text-[#172b4d]">{data?.driver1 || '—'}</div>
                                    {data?.driver2 && <div className="text-xs text-gray-500">{data.driver2}</div>}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="text-sm text-gray-400 font-medium italic flex items-center justify-center w-full py-2">
                            No Power Unit assigned to this order yet.
                        </div>
                    )}
                </div>
            </div>

            {/* --- TABELUL DE MIȘCĂRI STRUCTURATE --- */}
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
                                        <div className="font-medium text-gray-400 italic">{mov.distance} mi</div>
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
                                            {mov.schedEnd && <div className={fieldStandard}>{mov.schedEnd}</div>}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5">
                                            <div className={fieldStandard}><span className="text-gray-400 text-[9px] uppercase mr-1 w-4">In</span>—</div>
                                            <div className={fieldStandard}><span className="text-gray-400 text-[9px] uppercase mr-1 w-4">Out</span>—</div>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {allMovements.length === 0 && (
                        <div className="text-center p-6 text-gray-400 italic text-xs uppercase tracking-wider">
                            Adăugați stopuri în primul tab pentru a genera ruta de transport.
                        </div>
                    )}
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