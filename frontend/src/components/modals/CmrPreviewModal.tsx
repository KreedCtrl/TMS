import { useEffect } from 'react';
import { Printer } from 'lucide-react';
import { Modal } from '../ui/Modal';
import type { StopItem } from '../StopsTab';
import { isTemperatureControlled } from '../../utils/cargoRules';

interface CmrPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    order: any;
    stops: StopItem[];
}

export function CmrPreviewModal({ isOpen, onClose, order, stops }: CmrPreviewModalProps) {
    // Documentul se tipărește mereu pe alb, și dacă aplicația este pe tema întunecată.
    useEffect(() => {
        if (!isOpen) return;
        const root = document.documentElement;
        let wasDark = false;
        const beforePrint = () => {
            wasDark = root.classList.contains('dark');
            root.classList.remove('dark');
        };
        const afterPrint = () => root.classList.toggle('dark', wasDark);
        window.addEventListener('beforeprint', beforePrint);
        window.addEventListener('afterprint', afterPrint);
        return () => {
            window.removeEventListener('beforeprint', beforePrint);
            window.removeEventListener('afterprint', afterPrint);
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const firstStop = stops[0];
    const lastStop = stops[stops.length - 1];
    const showTemperature =
        isTemperatureControlled(order.equipmentRequired, order.freightType) &&
        (order.tempMin != null || order.tempMax != null);
    const totalKm = stops.reduce((s, st) => s + (Number(st.miles) || 0), 0).toFixed(1);

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`International Consignment Note (CMR) — #${order.orderNumber}`} size="xl">
            <div className="flex flex-col max-h-[82vh]">
                <div className="px-5 py-3 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                        Standard European Road Waybill (equivalent to US Bill of Lading; signed Box 24 serves as POD).
                    </span>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-4 py-1.5 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 flex items-center gap-1.5"
                    >
                        <Printer size={14} /> Print / Save PDF
                    </button>
                </div>

                <div className="p-6 overflow-y-auto bg-white text-slate-900">
                    <div className="tms-print-area border-2 border-red-700 p-5 space-y-4 text-xs font-sans max-w-4xl mx-auto">
                        <div className="flex justify-between items-start border-b-2 border-red-700 pb-3">
                            <div>
                                <div className="text-[10px] font-bold uppercase text-red-700">
                                    International Consignment Note · Scrisoare de Trăsură Internațională
                                </div>
                                <div className="text-2xl font-black tracking-wider text-red-700 mt-0.5">CMR</div>
                            </div>
                            <div className="text-right">
                                <div className="text-[10px] uppercase font-bold text-slate-500">Order / CMR Ref</div>
                                <div className="text-base font-bold font-mono">
                                    #{order.orderNumber} / {order.refNumber}
                                </div>
                                <div className="text-[11px] text-slate-500">Route Distance: {totalKm} km</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="border border-red-700/60 p-3">
                                <div className="text-[10px] font-bold text-red-700 uppercase mb-1">
                                    1. Sender (Name, Address, Country) — Pickup
                                </div>
                                <div className="font-bold text-sm">{firstStop?.name || order.customer}</div>
                                <div>{firstStop?.address} {firstStop?.address2}</div>
                                <div className="font-semibold">
                                    {firstStop?.country}-{firstStop?.zip} {firstStop?.city}
                                </div>
                            </div>

                            <div className="border border-red-700/60 p-3">
                                <div className="text-[10px] font-bold text-red-700 uppercase mb-1">
                                    16. Carrier (Transport Operator)
                                </div>
                                <div className="font-bold text-sm">EuroTMS Logistics Operations</div>
                                <div>Dispatcher: {order.dispatcher || '—'}</div>
                                <div>Customer / Bill-To: {order.billTo || order.customer}</div>
                            </div>

                            <div className="border border-red-700/60 p-3">
                                <div className="text-[10px] font-bold text-red-700 uppercase mb-1">
                                    2. Consignee (Name, Address, Country) — Delivery
                                </div>
                                <div className="font-bold text-sm">{lastStop?.name || 'Consignee Facility'}</div>
                                <div>{lastStop?.address} {lastStop?.address2}</div>
                                <div className="font-semibold">
                                    {lastStop?.country}-{lastStop?.zip} {lastStop?.city}
                                </div>
                            </div>

                            <div className="border border-red-700/60 p-3">
                                <div className="text-[10px] font-bold text-red-700 uppercase mb-1">
                                    17. Vehicle &amp; Driver Identification
                                </div>
                                <div>
                                    <span className="font-semibold">Tractor / Trailer:</span>{' '}
                                    {order.truck || 'Unassigned'} / {order.trailer || '—'} ({order.equipmentRequired || 'Standard'})
                                </div>
                                <div>
                                    <span className="font-semibold">Driver(s):</span>{' '}
                                    {order.driver1 || '—'} {order.driver2 ? `& ${order.driver2}` : ''}
                                </div>
                            </div>

                            <div className="border border-red-700/60 p-3">
                                <div className="text-[10px] font-bold text-red-700 uppercase mb-1">
                                    4. Place &amp; Date of Taking Over the Goods
                                </div>
                                <div className="font-semibold">
                                    {firstStop?.country}-{firstStop?.zip} {firstStop?.city} · {firstStop?.dateFrom} {firstStop?.timeFrom}
                                </div>
                            </div>

                            <div className="border border-red-700/60 p-3">
                                <div className="text-[10px] font-bold text-red-700 uppercase mb-1">
                                    3. Place Designated for Delivery
                                </div>
                                <div className="font-semibold">
                                    {lastStop?.country}-{lastStop?.zip} {lastStop?.city} · {lastStop?.dateFrom} {lastStop?.timeFrom}
                                </div>
                            </div>
                        </div>

                        <div className="border border-red-700/60">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-red-50 text-red-800 border-b border-red-700/60">
                                    <tr>
                                        <th className="p-2 border-r border-red-700/40">6-9. Nature of Goods</th>
                                        <th className="p-2 border-r border-red-700/40">7. EUR Pallets</th>
                                        <th className="p-2 border-r border-red-700/40">8. Packages (Colli)</th>
                                        <th className="p-2 border-r border-red-700/40">11. Gross Weight (kg)</th>
                                        <th className="p-2">12. Floor Space (LDM)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="font-bold">
                                        <td className="p-2.5 border-r border-red-700/40">
                                            {order.freightType || 'General Cargo'}
                                            {order.isHazmat ? ' [ADR HAZARDOUS]' : ''}
                                        </td>
                                        <td className="p-2.5 border-r border-red-700/40">{order.pallets || 0} PAL</td>
                                        <td className="p-2.5 border-r border-red-700/40">{order.cases || 0}</td>
                                        <td className="p-2.5 border-r border-red-700/40">{Number(order.weight || 0).toLocaleString()} kg</td>
                                        <td className="p-2.5">{order.ldm || 0} LDM</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="border border-red-700/60 p-3">
                            <div className="text-[10px] font-bold text-red-700 uppercase mb-1">
                                13. Sender&apos;s Instructions (Temperature / Customs / Handling)
                            </div>
                            <div>
                                Equipment: {order.equipmentRequired || 'Standard'}
                                {showTemperature
                                    ? ` | Controlled Temperature: ${order.tempMin ?? '—'}°C to ${order.tempMax ?? '—'}°C${
                                          order.precool != null ? ` (Precool ${order.precool}°C)` : ''
                                      }`
                                    : ''}
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 pt-2">
                            <div className="border border-red-700/60 p-3 h-24 flex flex-col justify-between">
                                <span className="text-[10px] font-bold text-red-700 uppercase">
                                    22. Signature &amp; Stamp of Sender
                                </span>
                                <span className="text-[10px] text-slate-400">
                                    Actual In/Out: {firstStop?.actualIn || '________'}
                                </span>
                            </div>
                            <div className="border border-red-700/60 p-3 h-24 flex flex-col justify-between">
                                <span className="text-[10px] font-bold text-red-700 uppercase">
                                    23. Signature &amp; Stamp of Carrier
                                </span>
                                <span className="text-[10px] text-slate-400">{order.driver1 || '________'}</span>
                            </div>
                            <div className="border border-red-700/60 p-3 h-24 flex flex-col justify-between bg-red-50/30">
                                <span className="text-[10px] font-bold text-red-700 uppercase">
                                    24. Goods Received — POD Stamp &amp; Signature
                                </span>
                                <span className="text-[10px] text-slate-500">
                                    Delivered: {lastStop?.actualOut || '________'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
