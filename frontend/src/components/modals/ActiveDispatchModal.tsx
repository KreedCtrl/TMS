import { useState } from 'react';
import { Check, Clock, AlertTriangle, MapPin, Navigation } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';
import { combineDateTime, splitDateTime, processDateShortcut, processTimeShortcut } from '../../utils/scheduleShortcuts';

export interface PowerUnitForDispatch {
    id: number;
    name: string;
    truck: string;
    trailer?: string;
    driver1?: string;
    driver2?: string;
}

interface ActiveDispatchModalProps {
    isOpen: boolean;
    onClose: () => void;
    powerUnit: PowerUnitForDispatch | null;
    orders: any[];
    onRefresh: () => void | Promise<void>;
}

export function ActiveDispatchModal({ isOpen, onClose, powerUnit, orders, onRefresh }: ActiveDispatchModalProps) {
    const [editStopId, setEditStopId] = useState<number | null>(null);
    const [inDate, setInDate] = useState('');
    const [inTime, setInTime] = useState('');
    const [outDate, setOutDate] = useState('');
    const [outTime, setOutTime] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    if (!isOpen || !powerUnit) return null;

    const unitTruck = powerUnit.truck || powerUnit.name; 
    
    const assignedOrders = orders
        .filter(o => o.truck === unitTruck && ['IN PROGRESS', 'PREASSIGNED'].includes(o.status))
        .sort((a, b) => {
            if (a.status === 'IN PROGRESS') return -1;
            if (b.status === 'IN PROGRESS') return 1;
            const dateA = a.stops?.[0]?.dateFrom || '';
            const dateB = b.stops?.[0]?.dateFrom || '';
            return dateA.localeCompare(dateB);
        });

    const activeOrder = assignedOrders.length > 0 ? assignedOrders[0] : null;
    const queuedOrders = assignedOrders.slice(1);
    const activeStops = activeOrder ? [...(activeOrder.stops || [])].sort((a, b) => (a.sequence || 0) - (b.sequence || 0)) : [];

    const openStopExecution = (stop: any, index: number) => {
        setErrorMsg('');
        if (index > 0) {
            const prevStop = activeStops[index - 1];
            if (!prevStop.actualOut && !prevStop.actual_out) {
                setErrorMsg(
                    `Previous stop is not complete. Enter Actual Out for stop ${index} first.`
                );
                return;
            }
        }
        
        const currentIn = splitDateTime(stop.actualIn || stop.actual_in || '');
        const currentOut = splitDateTime(stop.actualOut || stop.actual_out || '');
        
        setInDate(currentIn.date);
        setInTime(currentIn.time);
        setOutDate(currentOut.date);
        setOutTime(currentOut.time);
        setEditStopId(stop.id);
    };

    const handleSaveActuals = async (stopId: number) => {
        const finalIn = combineDateTime(inDate, inTime);
        const finalOut = combineDateTime(outDate, outTime);

        if (finalOut && !finalIn) {
            setErrorMsg('Actual Out cannot be entered without Actual In.');
            return;
        }

        try {
            await api.updateStopActuals(stopId, finalIn, finalOut);
            setEditStopId(null);
            setErrorMsg('');
            onRefresh(); 
        } catch (err: any) {
            setErrorMsg('Save failed: ' + err.message);
        }
    };

    const inputClass = "w-full border border-gray-300 rounded px-2 py-1.5 text-xs text-gray-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none uppercase";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Dispatch Console: ${unitTruck}`} size="xl">
            <div className="flex flex-col h-[650px] bg-gray-200">
                
                {/* HEADER ÎNTUNECAT - TRIP INFO */}
                {activeOrder ? (
                    <div className="bg-[#172b4d] text-white p-4 shrink-0 shadow-md z-10 flex justify-between items-center">
                        <div className="flex gap-6 items-center">
                            <div>
                                <div className="text-[10px] text-blue-300 uppercase font-bold tracking-widest mb-0.5">Active Trip</div>
                                <div className="text-xl font-bold">{activeOrder.orderNumber || activeOrder.order_number}</div>
                            </div>
                            <div className="px-3 py-1 bg-blue-500/20 border border-blue-400/30 rounded text-blue-100 text-xs font-bold uppercase tracking-wider">
                                {activeOrder.status}
                            </div>
                        </div>
                        <div className="flex gap-4 text-sm bg-black/20 p-2 rounded border border-white/10">
                            <div className="flex flex-col"><span className="text-[9px] text-gray-400 uppercase">Trk/Trl</span><span className="font-bold">{activeOrder.truck || '—'} / {activeOrder.trailer || '—'}</span></div>
                            <div className="w-px bg-white/20"></div>
                            <div className="flex flex-col"><span className="text-[9px] text-gray-400 uppercase">Drivers</span><span className="font-bold">{activeOrder.driver1 || '—'} {activeOrder.driver2 ? `& ${activeOrder.driver2}` : ''}</span></div>
                        </div>
                    </div>
                ) : (
                    <div className="bg-[#172b4d] text-white p-4 shrink-0 flex items-center justify-center italic text-gray-400 text-sm">
                        No active loads currently dispatched to this asset.
                    </div>
                )}

                <div className="flex flex-1 overflow-hidden">
                    {/* PARTEA STÂNGĂ: TIMELINE STOPURI */}
                    <div className="w-2/3 flex flex-col bg-gray-50 border-r border-gray-300 relative overflow-y-auto p-6">
                        
                        {errorMsg && (
                            <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-800 text-xs font-bold rounded flex gap-2 items-center shadow-sm">
                                <AlertTriangle size={16} /> {errorMsg}
                            </div>
                        )}

                        <div className="space-y-4">
                            {activeStops.map((stop: any, idx: number) => {
                                const isCompleted = !!(stop.actualOut || stop.actual_out);
                                const isArrived = !!(stop.actualIn || stop.actual_in);
                                const isEditing = editStopId === stop.id;
                                
                                // Culoarea barei din stânga în funcție de status
                                let statusStyles = "border-gray-200 bg-white hover:border-blue-300";
                                let badgeStyles = "bg-gray-100 text-gray-600";
                                if (isCompleted) {
                                    statusStyles = "border-green-500 bg-green-50/30";
                                    badgeStyles = "bg-green-100 text-green-700";
                                } else if (isArrived) {
                                    statusStyles = "border-blue-500 bg-blue-50/30";
                                    badgeStyles = "bg-blue-100 text-blue-700";
                                }

                                return (
                                    <div key={stop.id} className={`border-l-4 border-y border-r rounded-r p-4 shadow-sm transition-all ${statusStyles}`}>
                                        <div className="flex justify-between items-start">
                                            <div className="flex gap-4">
                                                <div className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${badgeStyles}`}>
                                                    {idx + 1}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{stop.stopType || stop.stop_type}</span>
                                                        {isCompleted && <span className="text-[9px] px-1.5 py-0.5 bg-green-500 text-white rounded uppercase font-bold">Cleared</span>}
                                                    </div>
                                                    <div className="text-sm font-bold text-[#172b4d]">{stop.city}, {stop.state}</div>
                                                    <div className="text-xs text-gray-500 mt-0.5 flex gap-1">
                                                        <Clock size={12} className="mt-0.5" /> 
                                                        Sched: {stop.dateFrom || stop.date_from || '—'} {stop.timeFrom || stop.time_from || ''}
                                                    </div>
                                                </div>
                                            </div>

                                            {!isEditing && (
                                                <button 
                                                    onClick={() => openStopExecution(stop, idx)}
                                                    className={`px-3 py-1.5 rounded text-xs font-bold transition-colors border ${
                                                        isCompleted ? 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50' : 'bg-blue-500 text-white border-blue-600 hover:bg-blue-600 shadow-sm'
                                                    }`}
                                                >
                                                    {isCompleted ? 'Edit Actuals' : 'Enter Actuals'}
                                                </button>
                                            )}
                                        </div>

                                        {/* MODUL VIZUALIZARE (READ-ONLY) */}
                                        {!isEditing && (isArrived || isCompleted) && (
                                            <div className="mt-4 pt-3 border-t border-gray-100 grid grid-cols-2 gap-4">
                                                <div className="bg-white border border-gray-100 rounded px-3 py-2 text-xs">
                                                    <span className="font-bold text-gray-400 uppercase text-[9px] block mb-0.5">Actual In</span>
                                                    <span className="font-semibold text-blue-900">{stop.actualIn || stop.actual_in}</span>
                                                </div>
                                                <div className="bg-white border border-gray-100 rounded px-3 py-2 text-xs">
                                                    <span className="font-bold text-gray-400 uppercase text-[9px] block mb-0.5">Actual Out</span>
                                                    <span className="font-semibold text-green-900">{stop.actualOut || stop.actual_out || '—'}</span>
                                                </div>
                                            </div>
                                        )}

                                        {/* MODUL EDITARE (CÂMPURI CU SHORTCUT-URI) */}
                                        {isEditing && (
                                            <div className="mt-4 pt-4 border-t border-gray-200 animate-in fade-in slide-in-from-top-2">
                                                <div className="grid grid-cols-2 gap-6 bg-gray-50 p-4 rounded border border-gray-200">
                                                    {/* ACTUAL IN */}
                                                    <div>
                                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2 flex items-center gap-1"><Navigation size={12} className="text-blue-500 rotate-90"/> Actual In (Arrived)</label>
                                                        <div className="flex gap-2">
                                                            <div className="w-2/3">
                                                                <input 
                                                                    type="text" placeholder="DD/MM/YY" className={inputClass}
                                                                    value={inDate} onChange={e => setInDate(e.target.value)}
                                                                    onBlur={e => setInDate(processDateShortcut(e.target.value))}
                                                                />
                                                            </div>
                                                            <div className="w-1/3">
                                                                <input 
                                                                    type="text" placeholder="HH:MM" className={inputClass}
                                                                    value={inTime} onChange={e => setInTime(e.target.value)}
                                                                    onBlur={e => setInTime(processTimeShortcut(e.target.value))}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* ACTUAL OUT */}
                                                    <div>
                                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-2 flex items-center gap-1"><Navigation size={12} className="text-green-500"/> Actual Out (Departed)</label>
                                                        <div className="flex gap-2">
                                                            <div className="w-2/3">
                                                                <input 
                                                                    type="text" placeholder="DD/MM/YY" className={inputClass}
                                                                    value={outDate} onChange={e => setOutDate(e.target.value)}
                                                                    onBlur={e => setOutDate(processDateShortcut(e.target.value))}
                                                                />
                                                            </div>
                                                            <div className="w-1/3">
                                                                <input 
                                                                    type="text" placeholder="HH:MM" className={inputClass}
                                                                    value={outTime} onChange={e => setOutTime(e.target.value)}
                                                                    onBlur={e => setOutTime(processTimeShortcut(e.target.value))}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex justify-end gap-2 mt-3">
                                                    <button onClick={() => { setEditStopId(null); setErrorMsg(''); }} className="px-4 py-2 border border-gray-300 bg-white rounded text-xs font-bold hover:bg-gray-50 text-gray-700">Cancel</button>
                                                    <button onClick={() => handleSaveActuals(stop.id)} className="px-5 py-2 bg-green-500 text-white rounded text-xs font-bold flex items-center gap-2 hover:bg-green-600 shadow-md">
                                                        <Check size={14} /> Confirm Actuals
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* PARTEA DREAPTĂ: QUEUE */}
                    <div className="w-1/3 flex flex-col bg-slate-100">
                        <div className="p-4 border-b border-gray-200 bg-slate-200/50">
                            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Next In Queue</h3>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {queuedOrders.length === 0 ? (
                                <div className="text-center text-xs text-gray-400 italic mt-10">No upcoming loads.</div>
                            ) : queuedOrders.map((qOrder: any, index: number) => (
                                <div key={qOrder.id} className="bg-white border border-gray-200 rounded p-3 shadow-sm hover:border-blue-300 transition-colors">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase mb-1.5 flex justify-between">
                                        <span>Load {index + 1}</span>
                                        <span className="text-orange-500">{qOrder.status}</span>
                                    </div>
                                    <div className="text-sm font-bold text-blue-700">{qOrder.orderNumber || qOrder.order_number}</div>
                                    <div className="text-xs text-slate-600 mt-2 flex flex-col gap-1">
                                        <div className="flex gap-2 items-center"><MapPin size={10} className="text-slate-400"/> {qOrder.stops?.[0]?.city}, {qOrder.stops?.[0]?.state}</div>
                                        <div className="flex gap-2 items-center"><MapPin size={10} className="text-slate-400"/> {qOrder.stops?.[qOrder.stops.length - 1]?.city}, {qOrder.stops?.[qOrder.stops.length - 1]?.state}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
}