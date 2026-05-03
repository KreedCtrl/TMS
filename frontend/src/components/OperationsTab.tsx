import { useState } from 'react';
import {
    Truck, User, RefreshCw, Unlink,
    MapPin, Container, Link
} from 'lucide-react';
import { AssetSelectModal } from './modals/AssetSelectModal'; 

interface MovementItem {
    id: number;
    type: 'PU' | 'DEL' | 'SPLIT_PU' | 'SPLIT_DROP';
    movId: string;
    status: 'Completed' | 'In Progress' | 'Pending';
    originType: 'Empty' | 'From';
    originCity: string;
    destType: 'PU' | 'DEL' | 'Split PU' | 'Split Drop';
    destCity: string;
    distance: number;
    truck: string;
    trailer: string;
    driver1: string;
    driver2?: string;
    schedStart: string;
    schedEnd?: string;
    isStrict: boolean;
    actIn: string;
    actOut?: string;
}

export function OperationsTab({ mode }: { mode: string }) {
    const isEditing = mode !== 'VIEW';

    const [isAssetModalOpen, setAssetModalOpen] = useState(false);

    const [assignedAssets, setAssignedAssets] = useState({
        isAssigned: false,
        truck: '147',
        trailer: '1005',
        driver1: 'Frank Gordon',
        driver2: ''
    });

    const handleAssetsSelected = (assets: { truck: string, trailer: string, driver1: string, driver2: string }) => {
        setAssignedAssets({
            isAssigned: true,
            truck: assets.truck,
            trailer: assets.trailer,
            driver1: assets.driver1,
            driver2: assets.driver2
        });
    };

    const [movements] = useState<MovementItem[]>([
        {
            id: 1, type: 'PU', movId: '154', status: 'Completed',
            originType: 'Empty', originCity: 'Fort Lauderdale, FL',
            destType: 'PU', destCity: 'Miami, FL',
            distance: 28,
            truck: '43', trailer: '504', driver1: 'Mike Neil', driver2: 'Frank Gordon',
            schedStart: '01/10/26 10:30', isStrict: true,
            actIn: '01/10 11:12', actOut: '01/10 12:30'
        },
        {
            id: 2, type: 'SPLIT_DROP', movId: '-', status: 'Completed',
            originType: 'From', originCity: 'Miami, FL',
            destType: 'Split Drop', destCity: 'Chicago, IL',
            distance: 1381,
            truck: '43', trailer: '504', driver1: 'Mike Neil', driver2: 'Frank Gordon',
            schedStart: '-', isStrict: false,
            actIn: '01/14 09:10', actOut: '01/14 09:25'
        },
        {
            id: 3, type: 'SPLIT_PU', movId: '-', status: 'In Progress',
            originType: 'Empty', originCity: 'Oak Park, IL',
            destType: 'Split PU', destCity: 'Chicago, IL',
            distance: 12,
            truck: '147', trailer: '1005', driver1: 'Frank Gordon', driver2: '',
            schedStart: '01/15/26 13:00', isStrict: false,
            actIn: '01/15 13:00', actOut: '01/15 13:10'
        },
        {
            id: 4, type: 'DEL', movId: '-', status: 'Pending',
            originType: 'From', originCity: 'Chicago, IL',
            destType: 'DEL', destCity: 'Madison, WI',
            distance: 147,
            truck: '147', trailer: '1005', driver1: 'Frank Gordon', driver2: '',
            schedStart: '01/16/26 07:00', schedEnd: '01/16/26 17:00', isStrict: false,
            actIn: '', actOut: ''
        }
    ]);

    const labelClass = "block text-[10px] text-[#5e6c84] font-bold uppercase tracking-wider mb-0.5";
    const fieldBase = "flex items-center px-2 border rounded-[3px] text-xs font-bold text-[#172b4d] whitespace-nowrap overflow-hidden transition-colors cursor-default";
    const fieldStandard = `${fieldBase} bg-[#f0f2f5] border-gray-300 h-7 w-full`;
    const fieldHeader = `${fieldBase} bg-white border-gray-300 h-8 text-sm`;

    const badgeBase = "px-1.5 py-0.5 rounded-[3px] text-[9px] font-bold uppercase min-w-[75px] text-center border shadow-sm";
    const badgeBlue = `${badgeBase} bg-blue-100 text-blue-700 border-blue-200`;
    const badgeGreen = `${badgeBase} bg-green-100 text-green-700 border-green-200`;
    const badgeRed = `${badgeBase} bg-red-100 text-red-700 border-red-200`;
    const badgeOrange = `${badgeBase} bg-orange-100 text-orange-700 border-orange-200`;

    const actionBtnBase = "flex items-center gap-2 px-4 py-1.5 rounded text-sm font-bold shadow-sm transition-all border";
    const dispatchBtn = "bg-green-600 text-white border-green-700 hover:bg-green-700";
    const assignBtn = "bg-[#0052cc] text-white border-[#0052cc] hover:bg-blue-700";
    const unassignBtn = "bg-white text-red-600 border-red-200 hover:bg-red-50";

    const getBadgeClass = (type: string) => {
        if (type === 'Empty' || type === 'From') return badgeBlue;
        if (type === 'PU') return badgeGreen;
        if (type === 'DEL') return badgeRed;
        return badgeOrange;
    };

    const getDestClass = (type: string) => {
        if (type.includes('PU')) return fieldStandard + " border-green-300 bg-green-50 text-green-900";
        if (type.includes('DEL')) return fieldStandard + " border-red-300 bg-red-50 text-red-900";
        return fieldStandard + " border-orange-300 bg-orange-50 text-orange-900";
    };
    const getOriginClass = () => {
        return fieldStandard + " border-blue-300 bg-blue-50 text-blue-900";
    };

    return (
        <div className="flex h-full flex-col bg-white">
            
            <div className="bg-[#f4f5f7] border-b border-gray-300 p-4 shrink-0">
                <div className="flex justify-between items-end">
                    <div className="flex gap-4">
                        <div className="w-24"><label className={labelClass}>Truck</label><div className={fieldHeader}><Truck size={14} className="mr-2 text-blue-600" />{assignedAssets.isAssigned ? assignedAssets.truck : '-'}</div></div>
                        <div className="w-28"><label className={labelClass}>Trailer</label><div className={fieldHeader}><Container size={14} className="mr-2 text-orange-600" />{assignedAssets.isAssigned ? assignedAssets.trailer : '-'}</div></div>
                        <div className="w-48"><label className={labelClass}>Driver 1</label><div className={fieldHeader}><User size={14} className="mr-2 text-gray-500" />{assignedAssets.isAssigned ? assignedAssets.driver1 : '-'}</div></div>
                        <div className="w-48"><label className={labelClass}>Driver 2</label><div className={fieldHeader}><User size={14} className="mr-2 text-gray-500" />{assignedAssets.isAssigned ? assignedAssets.driver2 : '-'}</div></div>
                    </div>
                    <div className="flex gap-2 bg-white p-1.5 rounded border border-gray-300 shadow-sm">
                        <button className={`${actionBtnBase} ${dispatchBtn}`}><RefreshCw size={16} className="text-white" /> Dispatch</button>
                        {assignedAssets.isAssigned ? (
                            <button onClick={() => setAssignedAssets({ ...assignedAssets, isAssigned: false })} className={`${actionBtnBase} ${unassignBtn}`}><Unlink size={16} /> Unassign</button>
                        ) : (
                            <button disabled={!isEditing} onClick={() => setAssetModalOpen(true)} className={`${actionBtnBase} ${assignBtn}`}><Link size={16} /> Preassign</button>
                        )}
                    </div>  
                </div>
            </div>

            <div className="flex-1 overflow-auto p-4">
                <div className="border border-gray-300 rounded overflow-hidden shadow-sm">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-100 text-xs text-[#5e6c84] uppercase font-bold border-b border-gray-300">
                            <tr>
                                <th className="px-3 py-2 text-left w-10">#</th>
                                <th className="px-3 py-2 text-left w-24">Movement</th>
                                <th className="px-3 py-2 text-left w-[340px]">Route</th>
                                <th className="px-3 py-2 text-center w-20">Dist</th>
                                <th className="px-3 py-2 text-left w-64">Carrier</th>
                                <th className="px-3 py-2 text-left w-40">Schedule</th>
                                <th className="px-3 py-2 text-left w-32">Actual</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 bg-white">
                            {movements.map((mov) => (
                                <tr key={mov.id} className="hover:bg-blue-50 transition-colors">
                                    <td className="px-3 py-2 font-bold text-gray-500 align-top">{mov.id}</td>
                                    <td className="px-3 py-2 align-top"><div className={`${fieldStandard} justify-center font-mono`}>{mov.movId}</div></td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center gap-2">
                                                <div className={getBadgeClass(mov.originType)}>{mov.originType}</div>
                                                <MapPin size={16} className="text-blue-600 shrink-0" fill="currentColor" fillOpacity={0.2} />
                                                <div className={getOriginClass()}>{mov.originCity}</div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <div className={getBadgeClass(mov.destType)}>{mov.destType}</div>
                                                <MapPin size={16} className="text-green-600 shrink-0" fill="currentColor" fillOpacity={0.2} />
                                                <div className={getDestClass(mov.destType)}>{mov.destCity}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top"><div className={`${fieldStandard} justify-end`}>{mov.distance > 0 ? `${mov.distance} mi` : '-'}</div></td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="grid grid-cols-2 gap-1.5">
                                            <div className={fieldStandard}><Truck size={12} className="mr-1.5 text-blue-600" /> {mov.truck}</div>
                                            <div className={fieldStandard}><Container size={12} className="mr-1.5 text-orange-600" /> {mov.trailer}</div>
                                            <div className={fieldStandard}><User size={12} className="mr-1.5 text-gray-500" /> <span className="truncate">{mov.driver1}</span></div>
                                            <div className={fieldStandard}><User size={12} className="mr-1.5 text-gray-500" /> <span className="truncate">{mov.driver2 || '-'}</span></div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5">
                                            <div className={`${fieldStandard} ${mov.isStrict ? 'border-red-300 text-red-700 bg-red-50' : ''}`}>{mov.schedStart}</div>
                                            {mov.schedEnd && <div className={fieldStandard}>{mov.schedEnd}</div>}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div className="flex flex-col gap-1.5">
                                            <div className={fieldStandard}><span className="text-gray-400 text-[9px] uppercase mr-1 w-4">In</span>{mov.actIn || '-'}</div>
                                            <div className={fieldStandard}><span className="text-gray-400 text-[9px] uppercase mr-1 w-4">Out</span>{mov.actOut || '-'}</div>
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