import { useCallback, useEffect, useRef, useState } from 'react';
import { StopsTab } from '../components/StopsTab';
import { GeneralTab, type GeneralNoteRow, type GeneralRefRow } from '../components/GeneralTab';
import { OperationsTab } from '../components/OperationsTab';
import { RatingTab } from '../components/RatingTab';
import { HistoryTab } from '../components/HistoryTab';
import { OrderToolbar } from '../components/OrderToolbar';
import { OrderHeader } from '../components/OrderHeader';
import { api } from '../services/api';
import { FreightSelectModal } from '../components/modals/FreightSelectModal';
import { EquipmentSelectModal } from '../components/modals/EquipmentSelectModal';
import { CustomerSelectModal } from '../components/modals/CutomerSelectModal';
import { DispatcherSelectModal } from '../components/modals/DispatcherSelectModal';
import { OrderSearchListModal, type SearchOrderRow } from '../components/modals/OrderSearchListModal';

type AppMode = 'VIEW' | 'CREATE' | 'EDIT' | 'SEARCH';

const emptyOrder = {
    id: undefined as number | undefined,
    orderNumber: '',
    refNumber: '',
    customer: '',
    dispatcher: '',
    truck: '',
    trailer: '',
    driver1: '',
    driver2: '',
    status: 'AVAILABLE',
    invoiceStatus: 'UNBILLABLE',
    freightType: '',
    equipmentRequired: '',
    weight: 0,
    pallets: 0,
    cases: 0,
    isHazmat: false,
    tempType: 'F',
    tempMin: 0,
    tempMax: 0,
    precool: 0,
    isHighValue: false,
    isHold: false,
    holdReason: '',
    addedBy: null as string | null,
    holdBy: '',
    addedAt: null as string | null,
    rateMethod: 'Flat Rate',
    rate: 0,
    rateUnits: 1,
    rateQtyUnit: 'Weight',
    billTo: '',
    revision: 1,
};

const createDefaultOrder = () => ({
    ...emptyOrder,
    orderNumber: 'NEW',
    status: 'AVAILABLE',
    invoiceStatus: 'UNBILLABLE',
    addedBy: 'Admin',
    addedAt: null
});

const initialStops = [
    {
        id: 1,
        sequence: 1,
        type: 'PU',
        name: '',
        address: '',
        address2: '',
        city: '',
        state: '',
        zip: '',
        dateFrom: '',
        timeFrom: '',
        dateTill: '',
        timeTill: '',
        status: 'PENDING' as const,
        miles: 0,
        isStrict: false,
        contactName: '',
        phone: '',
        email: '',
        refs: [] as { id: number; type: string; value: string; units: string }[],
        comments: [] as { id: number; type: string; text: string }[],
        notes: '',
    },
    {
        id: 2,
        sequence: 2,
        type: 'DEL',
        name: '',
        address: '',
        address2: '',
        city: '',
        state: '',
        zip: '',
        dateFrom: '',
        timeFrom: '',
        dateTill: '',
        timeTill: '',
        status: 'PENDING' as const,
        miles: 0,
        isStrict: false,
        contactName: '',
        phone: '',
        email: '',
        refs: [],
        comments: [],
        notes: '',
    },
];

function formatAddedAtForInput(raw: unknown): string {
    if (raw == null) return '';
    if (typeof raw === 'string') {
        if (raw.includes('T') && raw.length >= 16) return raw.slice(0, 16);
        return raw;
    }
    try {
        const d = new Date(raw as string);
        if (Number.isNaN(d.getTime())) return '';
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
        return '';
    }
}

const formatTMSDate = (dateStr: string | null | undefined) => {
    if (!dateStr || dateStr === "") return "";

    // Dacă este deja formatată manual (ex: la stopuri), o returnăm așa cum este
    if (dateStr.includes('/') && !dateStr.includes('T')) return dateStr;

    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;

    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yy = String(date.getFullYear()).slice(-2);
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');

    // Rezultat: 05/12/26 1500
    return `${dd}/${mm}/${yy} ${hh}${min}`;
};

interface OrderEntryProps {
    targetOrderId?: number | null;
    onClearTarget?: () => void;
}

export function OrderEntry({ targetOrderId, onClearTarget }: OrderEntryProps = {}) {
    const [mode, setMode] = useState<AppMode>('VIEW');
    const [activeTab, setActiveTab] = useState('stops');

    const [headerData, setHeaderData] = useState(emptyOrder);
    const [stops, setStops] = useState<any[]>(initialStops);
    const [generalRefs, setGeneralRefs] = useState<GeneralRefRow[]>([{ id: 1, type: '', value: '', units: '' }]);
    const [generalNotes, setGeneralNotes] = useState<GeneralNoteRow[]>([{ id: 1, type: 'Internal', text: '' }]);

    const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
    const [orderIds, setOrderIds] = useState<number[]>([]);
    const [currentOrderIdx, setCurrentOrderIdx] = useState<number>(-1);
    const [snapshot, setSnapshot] = useState<{
        header: any;
        stops: any[];
        generalRefs: GeneralRefRow[];
        generalNotes: GeneralNoteRow[];
    } | null>(null);

    const [searchListRows, setSearchListRows] = useState<SearchOrderRow[]>([]);
    const [listModalOpen, setListModalOpen] = useState(false);
    const [refDuplicate, setRefDuplicate] = useState(false);
    const refCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    //const refCheckTimer = useRef<NodeJS.Timeout | null>(null);

    const [isFreightOpen, setFreightOpen] = useState(false);
    const [isEquipOpen, setEquipOpen] = useState(false);
    const [isCustOpen, setCustOpen] = useState(false);
    const [isDispOpen, setDispOpen] = useState(false);

    const updateHeader = useCallback((field: string, value: any) => {
        setHeaderData((prev) => ({ ...prev, [field]: value }));
    }, []);

    const resetToBlankView = () => {
        setHeaderData(emptyOrder);
        setStops(initialStops);
        setGeneralRefs([{ id: Date.now(), type: '', value: '', units: '' }]);
        setGeneralNotes([{ id: Date.now(), type: 'Internal', text: '' }]);
        setCurrentOrderId(null);
        setSnapshot(null);
        setOrderIds([]);
        setCurrentOrderIdx(-1);
        setSearchListRows([]);
        setMode('VIEW');
    };

    const buildPayload = () => {
        const rateMethod = headerData.rateMethod || 'Flat Rate';
        const rateUnits = rateMethod === 'Flat Rate' ? 1 : Number(headerData.rateUnits ?? 0) || 0;

        // IMPORTANT: Pentru baza de date, addedAt trebuie să fie ISO.
        // Dacă headerData.addedAt conține deja formatul scurt (din UI), 
        // lăsăm backend-ul să decidă sau trimitem data curentă la Create.
        let finalAddedAt = headerData.addedAt;
        if (mode === 'CREATE' && (!finalAddedAt || finalAddedAt === "")) {
            finalAddedAt = new Date().toISOString();
        }

        return {
            ...headerData,
            addedBy: headerData.addedBy || 'Admin',
            addedAt: finalAddedAt, // Trimitem ISO la server
            orderNumber: headerData.orderNumber || 'NEW',
            rateUnits,
            stops: stops.map((s, index) => ({
                sequence: index + 1,
                stopType: s.type,
                locationName: s.name,
                address1: s.address || '',
                address2: s.address2 || '',
                city: s.city || '',
                state: s.state || '',
                zipCode: s.zip || '',
                // Aici trimitem exact ce a scris utilizatorul (ex: 05/12/26)
                dateFrom: s.dateFrom || '',
                timeFrom: s.timeFrom || '',
                dateTill: s.dateTill || '',
                timeTill: s.timeTill || '',
                contactName: s.contactName || '',
                phone: s.phone || '',
                email: s.email || '',
                isStrict: !!s.isStrict,
                notes: s.notes || '',
                stopMeta: {
                    refs: s.refs || [],
                    comments: s.comments || [],
                    splitPairId: s.splitPairId,
                },
            })),
            generalMeta: {
                generalRefs,
                generalNotes,
            },
        };
    };

    // Transformă formatul dd.mm.yy și hhmm într-un obiect Date pentru comparare
    const parseToDate = (dateStr: string, timeStr: string): Date | null => {
        try {
            // Presupunem format dd.mm.yy
            const parts = dateStr.split('.');
            if (parts.length !== 3) return null;

            const d = parseInt(parts[0]);
            const m = parseInt(parts[1]);
            const y = 2000 + parseInt(parts[2]);
            const hh = parseInt(timeStr.substring(0, 2));
            const mm = parseInt(timeStr.substring(2, 4));

            const date = new Date(y, m - 1, d, hh, mm);
            return isNaN(date.getTime()) ? null : date;
        } catch {
            return null;
        }
    };

    const validateBeforeSave = () => {
        // 1. Validare Header
        if (!headerData.refNumber?.trim()) { alert("Eroare: 'Customer Order (Ref)' este obligatoriu."); return false; }
        if (!headerData.customer?.trim()) { alert("Eroare: Selectați un Customer."); return false; }
        if (!headerData.dispatcher?.trim()) { alert("Eroare: Selectați un Dispatcher."); return false; }

        // Regex pentru formate
        const dateRegex = /^\d{2}[./]\d{2}[./]\d{2}$/; // dd.mm.yy or dd/mm/yy
        const timeRegex = /^\d{4}$/;               // hhmm

        // 2. Validare Stopuri
        for (let i = 0; i < stops.length; i++) {
            const s = stops[i];
            const label = `Stop ${i + 1} (${s.type})`;

            // Verificare câmpuri goale (Adresă completă)
            if (!s.address?.trim()) { alert(`Eroare: Adresa pentru ${label} este obligatorie.`); return false; }
            if (!s.city?.trim()) { alert(`Eroare: Orașul pentru ${label} este obligatoriu.`); return false; }
            if (!s.state?.trim()) { alert(`Eroare: Statul (State) pentru ${label} este obligatoriu.`); return false; }
            if (!s.zip?.trim()) { alert(`Eroare: Codul poștal (Zip) pentru ${label} este obligatoriu.`); return false; }

            // Verificare formate Date/Time
            if (!dateRegex.test(s.dateFrom)) {
                alert(`Eroare: Format dată invalid la ${label}. Folosiți dd.mm.yy (ex: 31.12.26)`);
                return false;
            }
            if (!timeRegex.test(s.timeFrom)) {
                alert(`Eroare: Format oră invalid la ${label}. Folosiți hhmm (ex: 0830 sau 1400)`);
                return false;
            }

            // Verificare cronologică (From vs To) dacă există date de final
            if (s.dateTill && s.timeTill) {
                if (!dateRegex.test(s.dateTill) || !timeRegex.test(s.timeTill)) {
                    alert(`Eroare: Format 'Date/Time Till' invalid la ${label}.`);
                    return false;
                }
                const fromDate = parseToDate(s.dateFrom, s.timeFrom);
                const toDate = parseToDate(s.dateTill, s.timeTill);
                if (fromDate && toDate && fromDate > toDate) {
                    alert(`Eroare la ${label}: Data 'From' nu poate fi după 'To'!`);
                    return false;
                }
            }
        }
        return true;
    };

    const applyLoadedOrder = (order: any) => {
        let gmRefs: GeneralRefRow[] = [{ id: Date.now(), type: '', value: '', units: '' }];
        let gmNotes: GeneralNoteRow[] = [{ id: Date.now(), type: 'Internal', text: '' }];
        const rawMeta = order.generalMeta ?? order.general_meta;
        if (rawMeta) {
            try {
                const parsed = typeof rawMeta === 'string' ? JSON.parse(rawMeta) : rawMeta;
                if (parsed?.generalRefs?.length) gmRefs = parsed.generalRefs;
                if (parsed?.generalNotes?.length) gmNotes = parsed.generalNotes;
            } catch {
                /* ignore */
            }
        }

        const loadedHeader = {
            ...emptyOrder,
            id: order.id,
            orderNumber: order.orderNumber ?? order.order_number ?? '',
            refNumber: order.refNumber ?? order.ref_number ?? '',
            customer: order.customer ?? '',
            dispatcher: order.dispatcher ?? '',
            status: order.status ?? 'AVAILABLE',
            invoiceStatus: order.invoiceStatus ?? order.invoice_status ?? 'UNBILLABLE',
            freightType: order.freightType ?? order.freight_type ?? '',
            weight: order.weight ?? 0,
            pallets: order.pallets ?? 0,
            cases: order.cases ?? 0,
            isHazmat: order.isHazmat ?? order.is_hazmat ?? false,
            isHighValue: order.isHighValue ?? order.is_high_value ?? false,
            tempType: order.tempType ?? order.temp_type ?? 'F',
            tempMin: order.tempMin ?? order.temp_min ?? 0,
            tempMax: order.tempMax ?? order.temp_max ?? 0,
            precool: order.precool ?? 0,
            equipmentRequired: order.equipmentRequired ?? order.equipment_required ?? '',
            rateMethod: order.rateMethod ?? order.rate_method ?? 'Flat Rate',
            rate: order.rate ?? 0,
            rateUnits: order.rateUnits ?? order.rate_units ?? 1,
            rateQtyUnit: order.rateQtyUnit ?? 'Weight',
            billTo: order.billTo ?? order.bill_to ?? '',
            isHold: order.isHold ?? order.is_hold ?? false,
            holdReason: order.holdReason ?? order.hold_reason ?? '',
            addedBy: order.addedBy ?? order.added_by ?? 'Admin',
            addedAt: formatAddedAtForInput(order.addedAt ?? order.added_at),
            revision: order.revision ?? 1,
        };

        const loadedStops = (order.stops || []).map((s: any, index: number) => {
            let refs = s.refs ?? [];
            let comments = s.comments ?? [];
            let splitPairId: number | undefined;
            const ex = s.extraJson ?? s.extra_json;
            if (ex && typeof ex === 'string') {
                try {
                    const meta = JSON.parse(ex);
                    refs = meta.refs ?? refs;
                    comments = meta.comments ?? comments;
                    splitPairId = meta.splitPairId;
                } catch {
                    /* ignore */
                }
            }
            return {
                id: s.id ?? index + 1,
                sequence: s.sequence ?? index + 1,
                type: s.stopType ?? s.stop_type ?? 'PU',
                name: s.locationName ?? s.location_name ?? '',
                address: s.address1 ?? '',
                address2: s.address2 ?? '',
                city: s.city ?? '',
                state: s.state ?? '',
                zip: s.zipCode ?? s.zip_code ?? '',
                dateFrom: s.dateFrom ?? s.date_from ?? '',
                timeFrom: s.timeFrom ?? s.time_from ?? '',
                dateTill: s.dateTill ?? s.date_till ?? '',
                timeTill: s.timeTill ?? s.time_till ?? '',
                status: 'PENDING',
                miles: 0,
                isStrict: s.isStrict ?? s.is_strict ?? false,
                contactName: s.contactName ?? s.contact_name ?? '',
                phone: s.phone ?? '',
                email: s.email ?? '',
                refs,
                comments,
                notes: s.notes ?? '',
                splitPairId,
            };
        });

        setHeaderData(loadedHeader);
        setStops(loadedStops.length > 0 ? loadedStops : initialStops);
        setGeneralRefs(gmRefs);
        setGeneralNotes(gmNotes);
        setCurrentOrderId(order.id);
        setSnapshot({
            header: loadedHeader,
            stops: loadedStops.length > 0 ? loadedStops : initialStops,
            generalRefs: gmRefs,
            generalNotes: gmNotes,
        });
    };

    const loadOrderById = async (orderId: number) => {
        const order = await api.getOrder(orderId);
        applyLoadedOrder(order);
        setMode('VIEW');
    };

    const handleSave = async () => {
        if (!validateBeforeSave()) {
            return;
        }

        const payload = buildPayload();

        try {
            if (mode === 'EDIT' && headerData.id) {
                await api.updateOrder(headerData.id, payload);
                alert('Order Updated Successfully!');

                if (typeof loadOrderById === 'function') {
                    await loadOrderById(headerData.id);
                }
            } else {
                const newOrder = await api.createOrder(payload);
                alert(`Order Created Successfully! ID: ${newOrder.id}`);
                if (typeof loadOrderById === 'function') {
                    await loadOrderById(newOrder.id);
                }
            }
            setMode('VIEW');
        } catch (err: any) {
            alert('Validation Error from Backend:\n\n' + err.message);
            console.error("Save Error:", err.message);
        }
    };

    const executeSearch = async () => {
        const params: Record<string, string> = {};
        if (headerData.orderNumber && headerData.orderNumber !== 'NEW') params.order_number = headerData.orderNumber;
        if (headerData.refNumber?.trim()) params.ref_number = headerData.refNumber.trim();
        if (headerData.customer) params.customer = headerData.customer;
        if (headerData.dispatcher) params.dispatcher = headerData.dispatcher;
        if (headerData.status) params.status = headerData.status;
        if (headerData.invoiceStatus) params.invoice_status = headerData.invoiceStatus;
        const found = await api.getOrders(params);
        setSearchListRows(found as SearchOrderRow[]);
        if (found.length === 0) {
            alert('No loads found for selected criteria.');
            return;
        }
        const ids = found.map((o: any) => o.id);
        setOrderIds(ids);
        setCurrentOrderIdx(0);
        await loadOrderById(ids[0]);
    };

    useEffect(() => {
        if (targetOrderId) {
            loadOrderById(targetOrderId);
            // Ștergem ID-ul din memoria App.tsx ca să nu rămână blocat
            if (onClearTarget) onClearTarget(); 
        }
    }, [targetOrderId]);

    useEffect(() => {
        const ref = String(headerData.refNumber || '').trim();
        if (!ref || mode === 'VIEW') {
            setRefDuplicate(false);
            return;
        }
        if (refCheckTimer.current) clearTimeout(refCheckTimer.current);
        refCheckTimer.current = setTimeout(async () => {
            try {
                const matches = await api.getOrders({ ref_number: ref });
                const others = matches.filter((o: any) => o.id !== currentOrderId);
                setRefDuplicate(others.length > 0);
            } catch {
                setRefDuplicate(false);
            }
        }, 450);
        return () => {
            if (refCheckTimer.current) clearTimeout(refCheckTimer.current);
        };
    }, [headerData.refNumber, mode, currentOrderId]);

    const handleAction = async (action: string) => {
        switch (action) {
            case 'CREATE':
                setMode('CREATE');
                setHeaderData(createDefaultOrder());
                setStops(initialStops);
                break;

            case 'UPDATE':
                if (!currentOrderId) {
                    alert('Select a load first, then Update.');
                    return;
                }
                setSnapshot({
                    header: { ...headerData },
                    stops: JSON.parse(JSON.stringify(stops)),
                    generalRefs: JSON.parse(JSON.stringify(generalRefs)),
                    generalNotes: JSON.parse(JSON.stringify(generalNotes)),
                });
                setMode('EDIT');
                break;

            case 'SAVE':
                if (mode === 'SEARCH') {
                    await executeSearch();
                } else {
                    await handleSave();
                }
                break;

            case 'DISCARD':
                if (mode === 'EDIT' && snapshot) {
                    setHeaderData(snapshot.header);
                    setStops(snapshot.stops);
                    setGeneralRefs(snapshot.generalRefs);
                    setGeneralNotes(snapshot.generalNotes);
                    setMode('VIEW');
                } else {
                    resetToBlankView();
                }
                break;

            case 'VOID':
                updateHeader('status', headerData.status === 'VOID' ? 'AVAILABLE' : 'VOID');
                break;

            case 'SEARCH':
                setHeaderData({ ...emptyOrder, status: '', invoiceStatus: '' });
                setStops(initialStops);
                setGeneralRefs([{ id: Date.now(), type: '', value: '', units: '' }]);
                setGeneralNotes([{ id: Date.now(), type: 'Internal', text: '' }]);
                setCurrentOrderId(null);
                setSnapshot(null);
                setOrderIds([]);
                setCurrentOrderIdx(-1);
                setSearchListRows([]);
                setMode('SEARCH');
                break;

            case 'LIST':
                setListModalOpen(true);
                break;

            case 'PROBLEMS':
                alert('Beta: Problems grid will open here when backend data exists.');
                break;

            case 'OSD':
                alert('Beta: OS&D exceptions UI will open here when backend data exists.');
                break;

            case 'COPY_ORDER':
                setHeaderData({
                    ...headerData,
                    id: undefined,
                    orderNumber: '',
                    refNumber: (headerData.refNumber || '').trim()
                        ? `${headerData.refNumber}-COPY`
                        : 'COPY',
                    status: 'AVAILABLE',
                });
                setStops(JSON.parse(JSON.stringify(stops)));
                setGeneralRefs(JSON.parse(JSON.stringify(generalRefs)));
                setGeneralNotes(JSON.parse(JSON.stringify(generalNotes)));
                setCurrentOrderId(null);
                setSnapshot(null);
                setMode('CREATE');
                break;

            case 'PREV':
                if (currentOrderIdx > 0) {
                    const idx = currentOrderIdx - 1;
                    setCurrentOrderIdx(idx);
                    await loadOrderById(orderIds[idx]);
                }
                break;

            case 'NEXT':
                if (currentOrderIdx >= 0 && currentOrderIdx < orderIds.length - 1) {
                    const idx = currentOrderIdx + 1;
                    setCurrentOrderIdx(idx);
                    await loadOrderById(orderIds[idx]);
                }
                break;

            default:
                break;
        }
    };

    const getTabClass = (tabName: string) => {
        const isActive = activeTab === tabName;
        return `px-4 py-2 text-sm font-bold border-b-2 transition-colors cursor-pointer ${isActive ? 'border-[#0052cc] text-[#0052cc] bg-blue-50/50' : 'border-transparent text-gray-500 hover:text-[#172b4d] hover:bg-gray-50'
            }`;
    };

    return (
        <div className="flex flex-col h-full bg-white relative">
            <div className="bg-gradient-to-r from-[#0052cc] to-[#0747a6] text-white text-[11px] font-bold px-4 py-1 flex justify-between items-center shrink-0">
                <span>Order Entry 2.0 Beta</span>
            </div>

            <OrderToolbar
                mode={mode}
                status={headerData.status}
                hasOrderLoaded={!!currentOrderId}
                searchHasResults={orderIds.length > 0}
                onAction={handleAction}
            />

            <OrderHeader
                mode={mode}
                // Trimitem o copie a datelor cu data formatată pentru afișare
                data={{
                    ...headerData,
                    addedAt: formatTMSDate(headerData.addedAt)
                }}
                setData={updateHeader}
                onToggleHold={() => updateHeader('isHold', !headerData.isHold)}
                onOpenCustomer={() => setCustOpen(true)}
                onOpenDispatch={() => setDispOpen(true)}
                isRefDuplicate={refDuplicate}
            />

            <div className="flex items-center border-b border-gray-300 bg-white px-6">
                <button type="button" onClick={() => setActiveTab('stops')} className={getTabClass('stops')}>
                    Stops
                </button>
                <button type="button" onClick={() => setActiveTab('general')} className={getTabClass('general')}>
                    General
                </button>
                <button type="button" onClick={() => setActiveTab('ops')} className={getTabClass('ops')}>
                    Operations
                </button>
                <button type="button" onClick={() => setActiveTab('rating')} className={getTabClass('rating')}>
                    Rating
                </button>
                <button type="button" onClick={() => setActiveTab('history')} className={getTabClass('history')}>
                    History
                </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col relative bg-[#f4f5f7]">
                {activeTab === 'stops' && <StopsTab mode={mode} stops={stops} setStops={setStops} />}
                {activeTab === 'general' && (
                    <GeneralTab
                        mode={mode}
                        data={headerData}
                        updateData={updateHeader}
                        onOpenFreight={() => setFreightOpen(true)}
                        onOpenEquipment={() => setEquipOpen(true)}
                        generalRefs={generalRefs}
                        setGeneralRefs={setGeneralRefs}
                        generalNotes={generalNotes}
                        setGeneralNotes={setGeneralNotes}
                    />
                )}
                {activeTab === 'ops' && <OperationsTab mode={mode} data={headerData} updateData={updateHeader} />}
                {activeTab === 'rating' && <RatingTab mode={mode} data={headerData} updateData={updateHeader} />}
                {activeTab === 'history' && <HistoryTab />}
            </div>

            <FreightSelectModal isOpen={isFreightOpen} onClose={() => setFreightOpen(false)} onSelect={(v) => updateHeader('freightType', v)} />
            <EquipmentSelectModal isOpen={isEquipOpen} onClose={() => setEquipOpen(false)} onSelect={(v) => updateHeader('equipmentRequired', v)} />
            <CustomerSelectModal isOpen={isCustOpen} onClose={() => setCustOpen(false)} onSelect={(customerName) => updateHeader('customer', customerName)} />
            <DispatcherSelectModal isOpen={isDispOpen} onClose={() => setDispOpen(false)} onSelect={(dispatcherName) => updateHeader('dispatcher', dispatcherName)} />

            <OrderSearchListModal
                isOpen={listModalOpen}
                rows={searchListRows}
                onClose={() => setListModalOpen(false)}
                onSelect={(id) => {
                    const idx = orderIds.indexOf(id);
                    if (idx >= 0) setCurrentOrderIdx(idx);
                    loadOrderById(id);
                }}
            />
        </div>
    );
}
