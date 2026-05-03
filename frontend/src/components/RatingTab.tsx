import { useState } from 'react';
import {
    Plus, Trash2, Edit2, Paperclip,
    History, ArrowRight
} from 'lucide-react';

interface ChargeItem {
    id: number;
    type: string;
    description: string;
    hasFile: boolean;
    payDriver: boolean;
    rate: number;
    driverPay: number;
}

export function RatingTab({ mode }: { mode: string }) {
    const isEditing = mode !== 'VIEW';

    const labelClass = "block text-[10px] text-[#5e6c84] font-bold uppercase tracking-wider mb-0.5";
    const inputClass = "h-8 px-2 border border-gray-400 bg-white rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 outline-none disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300 transition-colors w-full";
    const selectClass = "h-8 px-1 border border-gray-400 bg-white rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] outline-none disabled:bg-[#f0f2f5] w-full";

    const toolBtn = "flex items-center gap-1 px-2 py-1 bg-white border border-gray-400 rounded text-[10px] font-bold text-[#172b4d] hover:bg-gray-50 transition-all disabled:opacity-50 disabled:bg-gray-100 disabled:text-gray-400";

    const [rateMethod, setRateMethod] = useState('Flat Rate');
    const [qtyUnit, setQtyUnit] = useState('Weight');
    const [units, setUnits] = useState(0);
    const [rate, setRate] = useState(1500.00);

    const linehaul = rateMethod === 'Flat Rate' ? rate : units * rate;

    const [addCharges, setAddCharges] = useState<ChargeItem[]>([
    ]);

    const [expenses, setExpenses] = useState<ChargeItem[]>([
    ]);

    const [billing, setBilling] = useState({
        billTo: 'CH Robinson Worldwide',
        revision: 2
    });

    const [activityLog] = useState([
        { date: '01/15/26', text: 'Broker paid $700. Total paid $3000.00' },
        { date: '01/12/26', text: 'Invoice 1234-3 sent. Total $3000.00' },
        { date: '01/12/26', text: 'Rebilled order 1234-3' },
    ]);

    const totalAddChargesRevenue = addCharges.reduce((acc, curr) => acc + curr.rate, 0);
    const totalInvoice = linehaul + totalAddChargesRevenue;

    const [selectedChargeId, setSelectedChargeId] = useState<number | null>(null);
    const [selectedExpenseId, setSelectedExpenseId] = useState<number | null>(null);

    const handleDeleteCharge = () => {
        if (selectedChargeId) setAddCharges(addCharges.filter(c => c.id !== selectedChargeId));
        setSelectedChargeId(null);
    };
    const handleDeleteExpense = () => {
        if (selectedExpenseId) setExpenses(expenses.filter(c => c.id !== selectedExpenseId));
        setSelectedExpenseId(null);
    };
    const handleAddToRevenue = () => {
        alert("Logic to copy expense to additional charges would go here.");
    };

    return (
        <div className="flex h-full flex-col bg-white">

            <div className="flex-1 overflow-y-auto">

                <div className="grid grid-cols-2 border-b border-gray-400">

                    <div className="p-6 border-r border-gray-400 flex flex-col gap-6">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                            <h3 className="text-base font-bold text-[#172b4d]">Primary Revenue</h3>
                        </div>

                        <div className="flex gap-4">
                            <div className="w-1/2">
                                <label className={labelClass}>Rate Method</label>
                                <select disabled={!isEditing} className={selectClass} value={rateMethod} onChange={(e) => setRateMethod(e.target.value)}>
                                    <option>Flat Rate</option>
                                    <option>Per Quantity</option>
                                    <option>Per Distance</option>
                                </select>
                            </div>

                            {rateMethod === 'Per Quantity' && (
                                <>
                                    <div className="w-1/3">
                                        <label className={labelClass}>Unit Type</label>
                                        <select disabled={!isEditing} className={selectClass} value={qtyUnit} onChange={(e) => setQtyUnit(e.target.value)}>
                                            <option>Weight (cwt)</option>
                                            <option>Pallets</option>
                                            <option>Cases</option>
                                        </select>
                                    </div>
                                    <div className="w-24">
                                        <label className={labelClass}>Units</label>
                                        <input disabled={!isEditing} type="number" className={inputClass} value={units} onChange={(e) => setUnits(Number(e.target.value))} />
                                    </div>
                                </>
                            )}
                        </div>

                        <div>
                            <label className={labelClass}>Rate {rateMethod !== 'Flat Rate' ? '(Per Unit)' : ''}</label>
                            <div className="relative w-48">
                                <span className="absolute left-2 top-1.5 text-gray-500 font-bold">$</span>
                                <input disabled={!isEditing} type="number" className={`${inputClass} pl-6 text-lg`} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
                            </div>
                        </div>

                        <div className="mt-auto flex justify-between items-end border-t border-gray-200 pt-4">
                            <label className="text-sm font-bold text-gray-500">Total Linehaul</label>
                            <div className="text-2xl font-extrabold text-[#172b4d] flex items-start">
                                <span className="text-lg mt-1 mr-1 text-gray-400">$</span>
                                {linehaul.toFixed(2)}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 flex flex-col gap-6">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                            <h3 className="text-base font-bold text-[#172b4d]">Billing Information</h3>
                        </div>

                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className={labelClass}>Bill To</label>
                                <input disabled={!isEditing} type="text" className={inputClass} value={billing.billTo} onChange={(e) => setBilling({ ...billing, billTo: e.target.value })} />
                            </div>
                            <div className="w-24">
                                <label className={labelClass}>Revision #</label>
                                <div className="flex items-center">
                                    <span className="bg-gray-100 border border-r-0 border-gray-400 text-gray-500 h-8 px-2 flex items-center rounded-l text-xs font-bold">REV</span>
                                    <input disabled={true} type="number" className={`${inputClass} rounded-l-none text-center bg-gray-100 text-gray-500`} value={billing.revision} />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>Total Invoice Amount</label>
                            <div className="relative">
                                <span className="absolute left-2 top-1.5 text-green-600 font-bold">$</span>
                                <input disabled={true} type="text" className={`${inputClass} pl-6 font-extrabold text-green-700 bg-green-50 border-green-200`} value={totalInvoice.toFixed(2)} />
                            </div>
                        </div>

                        <div className="flex-1 border border-gray-300 rounded bg-gray-50 flex flex-col">
                            <div className="px-3 py-2 border-b border-gray-200 bg-gray-100 flex items-center gap-2">
                                <History size={14} className="text-gray-500" />
                                <span className="text-xs font-bold text-gray-600 uppercase">Activity Log</span>
                            </div>
                            <div className="p-2 space-y-2 overflow-y-auto h-24">
                                {activityLog.map((log, idx) => (
                                    <div key={idx} className="flex gap-2 text-xs">
                                        <span className="font-mono text-gray-500 shrink-0">{log.date}</span>
                                        <span className="text-[#172b4d] font-medium">{log.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                </div>

                <div className="grid grid-cols-2">

                    <div className="p-6 border-r border-gray-400 flex flex-col gap-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-base font-bold text-[#172b4d]">Additional Charges</h3>

                            <div className="flex gap-1">
                                <button disabled={!isEditing} className={toolBtn}><Plus size={12} /> Add</button>
                                <button disabled={!isEditing || !selectedChargeId} className={toolBtn}><Edit2 size={12} /> Edit</button>
                                <button disabled={!isEditing || !selectedChargeId} onClick={handleDeleteCharge} className={`${toolBtn} hover:text-red-600`}><Trash2 size={12} /> Delete</button>
                            </div>
                        </div>

                        <div className="border border-gray-300 rounded overflow-hidden flex-1 min-h-[150px]">
                            <table className="w-full text-xs">
                                <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                    <tr>
                                        <th className="px-2 py-1.5 text-left border-r w-24">Type</th>
                                        <th className="px-2 py-1.5 text-left border-r">Description</th>
                                        <th className="px-2 py-1.5 text-center border-r w-10">File</th>
                                        <th className="px-2 py-1.5 text-center border-r w-16">Pay Drv</th>
                                        <th className="px-2 py-1.5 text-right border-r w-20">Rate</th>
                                        <th className="px-2 py-1.5 text-right w-20">Drv Pay</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 bg-white cursor-pointer">
                                    {addCharges.map(chg => (
                                        <tr
                                            key={chg.id}
                                            onClick={() => setSelectedChargeId(chg.id)}
                                            className={`transition-colors ${selectedChargeId === chg.id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                                        >
                                            <td className="p-2 border-r font-medium text-[#172b4d]">{chg.type}</td>
                                            <td className="p-2 border-r text-gray-600 truncate">{chg.description}</td>
                                            <td className="p-2 border-r text-center">
                                                {chg.hasFile ? <Paperclip size={12} className="mx-auto text-blue-600" /> : '-'}
                                            </td>
                                            <td className="p-2 border-r text-center">
                                                {chg.payDriver ? <span className="text-green-600 font-bold">Yes</span> : 'No'}
                                            </td>
                                            <td className="p-2 border-r text-right font-mono font-bold text-green-600">
                                                ${chg.rate.toFixed(2)}
                                            </td>
                                            <td className="p-2 text-right font-mono text-gray-600">
                                                ${chg.driverPay.toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="p-6 flex flex-col gap-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-base font-bold text-[#172b4d]">Expenses</h3>

                            <div className="flex gap-1">
                                <button disabled={!isEditing || !selectedExpenseId} onClick={handleAddToRevenue} className={`${toolBtn} text-blue-600 border-blue-200 bg-blue-50 hover:bg-blue-100`}>
                                    <ArrowRight size={12} className="rotate-[-45deg]" /> Add to Charges
                                </button>
                                <div className="w-px h-5 bg-gray-300 mx-1"></div>
                                <button disabled={!isEditing} className={toolBtn}><Plus size={12} /> Add</button>
                                <button disabled={!isEditing || !selectedExpenseId} className={toolBtn}><Edit2 size={12} /> Edit</button>
                                <button disabled={!isEditing || !selectedExpenseId} onClick={handleDeleteExpense} className={`${toolBtn} hover:text-red-600`}><Trash2 size={12} /> Delete</button>
                            </div>
                        </div>

                        <div className="border border-gray-300 rounded overflow-hidden flex-1 min-h-[150px]">
                            <table className="w-full text-xs">
                                <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                                    <tr>
                                        <th className="px-2 py-1.5 text-left border-r w-24">Type</th>
                                        <th className="px-2 py-1.5 text-left border-r">Description</th>
                                        <th className="px-2 py-1.5 text-center border-r w-10">File</th>
                                        <th className="px-2 py-1.5 text-center border-r w-16">Chg Drv</th>
                                        <th className="px-2 py-1.5 text-right w-20">Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 bg-white cursor-pointer">
                                    {expenses.map(exp => (
                                        <tr
                                            key={exp.id}
                                            onClick={() => setSelectedExpenseId(exp.id)}
                                            className={`transition-colors ${selectedExpenseId === exp.id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                                        >
                                            <td className="p-2 border-r font-medium text-[#172b4d]">{exp.type}</td>
                                            <td className="p-2 border-r text-gray-600 truncate">{exp.description}</td>
                                            <td className="p-2 border-r text-center">
                                                {exp.hasFile ? <Paperclip size={12} className="mx-auto text-blue-600" /> : '-'}
                                            </td>
                                            <td className="p-2 border-r text-center">
                                                {exp.payDriver ? <span className="text-red-600 font-bold">Yes</span> : 'No'}
                                            </td>
                                            <td className="p-2 text-right font-mono font-bold text-red-600">
                                                ${exp.driverPay.toFixed(2)}
                                            </td>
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