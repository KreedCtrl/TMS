import { useState } from 'react';
import {
    Plus, X, Thermometer, Box, AlertTriangle,
    ShieldAlert, Truck, Search
} from 'lucide-react';

interface GeneralTabProps {
    mode: string;
    onOpenFreight: () => void;
    onOpenEquipment: () => void;
    data: any;
    updateData: (field: string, value: any) => void;
}

export function GeneralTab({ mode, data, updateData, onOpenFreight, onOpenEquipment }: GeneralTabProps) {
    const isEditing = mode !== 'VIEW';

    const labelClass = "block text-[11px] text-[#5e6c84] font-bold uppercase tracking-wider mb-1";
    const inputClass = "h-8 px-2 border border-gray-400 rounded-[3px] text-sm font-bold text-[#172b4d] w-full focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 outline-none disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300 transition-colors";
    const addTableBtn = "flex items-center gap-1 px-2 py-1 bg-white border border-gray-400 rounded text-[10px] font-bold text-[#0052cc] hover:bg-blue-50 transition-all disabled:opacity-50 disabled:bg-gray-100";

    const [refs, setRefs] = useState([
        { id: 1, type: 'Pickup #', value: '99887700' }
    ]);
    const [comments, setComments] = useState([
        { id: 1, type: 'Internal', text: 'Check credit hold before dispatch.' }
    ]);

    const addRef = () => setRefs([...refs, { id: Math.random(), type: '', value: '' }]);
    const deleteRef = (id: number) => setRefs(refs.filter(r => r.id !== id));
    
    const addComment = () => setComments([...comments, { id: Math.random(), type: 'Internal', text: '' }]);
    const deleteComment = (id: number) => setComments(comments.filter(c => c.id !== id));

    return (
        <div className="flex h-full bg-[#f4f5f7]">
            <div className="flex-1 p-6 border-r border-gray-300 overflow-y-auto">
                <div className="max-w-xl mx-auto space-y-6">
                    
                    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-300">
                        <Box className="text-[#0052cc]" size={18} />
                        <h3 className="text-sm font-bold text-[#172b4d] uppercase">Freight Details</h3>
                    </div>

                    <div>
                        <label className={labelClass}>Freight Type</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                className={`${inputClass} bg-gray-50 pr-8`} 
                                placeholder="Select freight..." 
                                value={data.freightType || ''}
                                disabled={true}
                            />
                            <button 
                                disabled={!isEditing} 
                                onClick={onOpenFreight}
                                className="absolute right-0 top-0 bottom-0 px-2 bg-gray-100 border-l border-gray-400 hover:bg-blue-50 hover:text-[#0052cc] transition-colors disabled:opacity-50"
                            >
                                <Search size={14} />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className={labelClass}>Weight (lbs)</label>
                            <input 
                                type="number" 
                                className={inputClass} 
                                value={data.weight}
                                onChange={(e) => updateData('weight', parseFloat(e.target.value) || 0)}
                                disabled={!isEditing}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Pallets</label>
                            <input 
                                type="number" 
                                className={inputClass} 
                                value={data.pallets}
                                onChange={(e) => updateData('pallets', parseInt(e.target.value) || 0)}
                                disabled={!isEditing}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Cases</label>
                            <input 
                                type="number" 
                                className={inputClass} 
                                value={data.cases}
                                onChange={(e) => updateData('cases', parseInt(e.target.value) || 0)}
                                disabled={!isEditing}
                            />
                        </div>
                    </div>

                    <div className="flex gap-4 p-3 bg-white border border-gray-300 rounded shadow-sm">
                        <div className="flex-1 flex items-center gap-2 cursor-pointer" onClick={() => isEditing && updateData('isHazmat', !data.isHazmat)}>
                            <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${data.isHazmat ? 'bg-orange-600 border-orange-700' : 'border-gray-400'}`}>
                                {data.isHazmat && <CheckIcon />}
                            </div>
                            <span className={`text-xs font-bold ${data.isHazmat ? 'text-orange-700' : 'text-gray-600'}`}>HAZMAT</span>
                            {data.isHazmat && <AlertTriangle size={14} className="text-orange-600 ml-auto" />}
                        </div>
                        <div className="w-px bg-gray-300"></div>
                        <div className="flex-1 flex items-center gap-2 cursor-pointer" onClick={() => isEditing && updateData('isHighValue', !data.isHighValue)}>
                            <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${data.isHighValue ? 'bg-blue-600 border-blue-700' : 'border-gray-400'}`}>
                                {data.isHighValue && <CheckIcon />}
                            </div>
                            <span className={`text-xs font-bold ${data.isHighValue ? 'text-blue-700' : 'text-gray-600'}`}>High Value</span>
                            {data.isHighValue && <ShieldAlert size={14} className="text-blue-600 ml-auto" />}
                        </div>
                    </div>

                    <div className="pt-4">
                        <div className="flex justify-between items-center mb-2">
                            <label className={labelClass}>General References</label>
                            <button disabled={!isEditing} onClick={addRef} className={addTableBtn}><Plus size={12} strokeWidth={3} /> Add Ref</button>
                        </div>
                        <div className="border border-gray-400 rounded overflow-hidden bg-white">
                            <table className="w-full text-xs">
                                <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                    <tr>
                                        <th className="px-2 py-1.5 text-left border-r border-gray-300 w-1/3">Type</th>
                                        <th className="px-2 py-1.5 text-left border-r border-gray-300">Value</th>
                                        <th className="w-8"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {refs.map(r => (
                                        <tr key={r.id}>
                                            <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 text-gray-800 font-medium" defaultValue={r.type} /></td>
                                            <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 text-gray-800 font-bold" defaultValue={r.value} /></td>
                                            <td className="p-0 text-center"><button disabled={!isEditing} onClick={() => deleteRef(r.id)} className="text-gray-400 hover:text-red-600 p-1"><X size={14} /></button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>

            <div className="flex-1 p-6 overflow-y-auto">
                <div className="max-w-xl mx-auto space-y-6">

                    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-300">
                        <Truck className="text-[#0052cc]" size={18} />
                        <h3 className="text-sm font-bold text-[#172b4d] uppercase">Requirements</h3>
                    </div>

                    <div>
                        <label className={labelClass}>Equipment Required</label>
                        <div className="relative">
                            <input 
                                type="text" 
                                className={`${inputClass} bg-gray-50 pr-8`} 
                                placeholder="Any Equipment" 
                                value={data.equipmentRequired || ''}
                                disabled={true}
                            />
                            <button 
                                disabled={!isEditing} 
                                onClick={onOpenEquipment}
                                className="absolute right-0 top-0 bottom-0 px-2 bg-gray-100 border-l border-gray-400 hover:bg-blue-50 hover:text-[#0052cc] transition-colors disabled:opacity-50"
                            >
                                <Search size={14} />
                            </button>
                        </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded p-4">
                        <div className="flex justify-between items-center mb-3">
                            <div className="flex items-center gap-2">
                                <Thermometer className="text-blue-600" size={16} />
                                <span className="text-xs font-bold text-blue-800 uppercase">Temperature Control</span>
                            </div>
                            <div className="flex bg-white rounded border border-blue-200 p-0.5 shadow-sm">
                                <button 
                                    onClick={() => isEditing && updateData('tempType', 'F')}
                                    className={`px-3 py-0.5 text-xs font-bold rounded transition-colors ${data.tempType === 'F' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                                >°F</button>
                                <button 
                                    onClick={() => isEditing && updateData('tempType', 'C')}
                                    className={`px-3 py-0.5 text-xs font-bold rounded transition-colors ${data.tempType === 'C' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                                >°C</button>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-[10px] font-bold text-blue-800 uppercase mb-1 block">Min</label>
                                <input 
                                    type="number" 
                                    className="h-8 px-2 border border-blue-300 rounded text-sm font-bold text-blue-900 w-full focus:ring-1 focus:ring-blue-500 outline-none disabled:opacity-50" 
                                    placeholder={data.tempType === 'F' ? "32" : "0"} 
                                    value={data.tempMin || ''}
                                    onChange={(e) => updateData('tempMin', parseFloat(e.target.value) || 0)}
                                    disabled={!isEditing}
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-blue-800 uppercase mb-1 block">Max</label>
                                <input 
                                    type="number" 
                                    className="h-8 px-2 border border-blue-300 rounded text-sm font-bold text-blue-900 w-full focus:ring-1 focus:ring-blue-500 outline-none disabled:opacity-50" 
                                    placeholder={data.tempType === 'F' ? "36" : "4"}
                                    value={data.tempMax || ''}
                                    onChange={(e) => updateData('tempMax', parseFloat(e.target.value) || 0)}
                                    disabled={!isEditing}
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-blue-800 uppercase mb-1 block">Precool</label>
                                <input 
                                    type="number" 
                                    className="h-8 px-2 border border-blue-300 rounded text-sm font-bold text-blue-900 w-full focus:ring-1 focus:ring-blue-500 outline-none disabled:opacity-50" 
                                    placeholder="Temp" 
                                    value={data.precool || ''}
                                    onChange={(e) => updateData('precool', parseFloat(e.target.value) || 0)}
                                    disabled={!isEditing}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-2">
                        <div className="flex justify-between items-center mb-2">
                            <label className={labelClass}>Order Instructions / Comments</label>
                            <button disabled={!isEditing} onClick={addComment} className={addTableBtn}><Plus size={12} strokeWidth={3} /> Add Note</button>
                        </div>
                        <div className="border border-gray-400 rounded overflow-hidden bg-white">
                            <table className="w-full text-xs">
                                <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                    <tr>
                                        <th className="px-2 py-1.5 text-left border-r border-gray-300 w-24">Type</th>
                                        <th className="px-2 py-1.5 text-left">Note</th>
                                        <th className="w-8"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {comments.map(c => (
                                        <tr key={c.id}>
                                            <td className="p-0 border-r border-gray-200">
                                                <select disabled={!isEditing} className="w-full px-1 py-1.5 border-none bg-transparent focus:ring-0 font-medium text-gray-800 text-[11px]" defaultValue={c.type}>
                                                    <option>Internal</option>
                                                    <option>Driver</option>
                                                    <option>Accounting</option>
                                                </select>
                                            </td>
                                            <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 text-gray-800" defaultValue={c.text} /></td>
                                            <td className="p-0 text-center"><button disabled={!isEditing} onClick={() => deleteComment(c.id)} className="text-gray-400 hover:text-red-600 p-1"><X size={14} /></button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}

function CheckIcon() {
    return (
        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
    )
}