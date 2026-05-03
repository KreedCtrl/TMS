import { useState } from 'react';
import { StopsTab } from '../components/StopsTab';
import { GeneralTab } from '../components/GeneralTab';
import { OperationsTab } from '../components/OperationsTab';
import { RatingTab } from '../components/RatingTab';
import { HistoryTab } from '../components/HistoryTab';
import { OrderToolbar } from '../components/OrderToolbar';
import { OrderHeader } from '../components/OrderHeader';
import { api } from '../services/api';
// Modale
import { FreightSelectModal } from '../components/modals/FreightSelectModal';
import { EquipmentSelectModal } from '../components/modals/EquipmentSelectModal';
import { CustomerSelectModal } from '../components/modals/CutomerSelectModal';
import { DispatcherSelectModal } from '../components/modals/DispatcherSelectModal';

// Definim tipul exact ca in Toolbar
type AppMode = 'VIEW' | 'CREATE' | 'EDIT' | 'SEARCH';

const emptyOrder = {
    id: undefined as number | undefined,
    orderNumber: 'NEW', refNumber: '', customer: '', dispatcher: '', status: 'AVAILABLE', invoiceStatus: 'UNBILLABLE',
    freightType: '', equipmentRequired: '', weight: 0, pallets: 0, cases: 0,
    isHazmat: false, tempType: 'F', tempMin: 0, tempMax: 0, precool: 0,
    isHighValue: false, isHold: false, holdReason: '', addedBy: 'Admin', holdBy: ''
};

const initialStops = [
    { id: 1, sequence: 1, type: 'PU', name: '', address: '', city: '', state: '', zip: '', dateFrom: '', timeFrom: '', dateTill: '', timeTill: '', status: 'PENDING', miles: 0, isStrict: false, contactName: '', phone: '', email: '', refs: [], comments: [] },
    { id: 2, sequence: 2, type: 'DEL', name: '', address: '', city: '', state: '', zip: '', dateFrom: '', timeFrom: '', dateTill: '', timeTill: '', status: 'PENDING', miles: 0, isStrict: false, contactName: '', phone: '', email: '', refs: [], comments: [] },
];

export function OrderEntry() {
    const [mode, setMode] = useState<AppMode>('VIEW');
    const [activeTab, setActiveTab] = useState('stops');

    const [headerData, setHeaderData] = useState(emptyOrder);
    const [stops, setStops] = useState<any[]>(initialStops);
    const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
    const [orderIds, setOrderIds] = useState<number[]>([]);
    const [currentOrderIdx, setCurrentOrderIdx] = useState<number>(-1);
    const [snapshot, setSnapshot] = useState<{ header: any; stops: any[] } | null>(null);

    // Modale State
    const [isFreightOpen, setFreightOpen] = useState(false);
    const [isEquipOpen, setEquipOpen] = useState(false);
    const [isCustOpen, setCustOpen] = useState(false);
    const [isDispOpen, setDispOpen] = useState(false);

    const updateHeader = (field: string, value: any) => {
        setHeaderData(prev => ({ ...prev, [field]: value }));
    };

    const resetToBlankView = () => {
        setHeaderData(emptyOrder);
        setStops(initialStops);
        setCurrentOrderId(null);
        setSnapshot(null);
        setMode('VIEW');
    };

    const buildPayload = () => ({
        ...headerData,
        orderNumber: headerData.orderNumber || 'NEW',
        stops: stops.map((s, index) => ({
            sequence: s.sequence ?? index + 1,
            stopType: s.type,
            locationName: s.name,
            address1: s.address || '',
            address2: '',
            city: s.city || '',
            state: s.state || '',
            zipCode: s.zip || '',
            dateFrom: s.dateFrom || '',
            timeFrom: s.timeFrom || '',
            dateTill: s.dateTill || '',
            timeTill: s.timeTill || '',
            contactName: s.contactName || '',
            phone: s.phone || '',
            email: s.email || '',
            isStrict: !!s.isStrict,
            notes: s.notes || '',
        })),
    });

    const applyLoadedOrder = (order: any) => {
        const loadedHeader = {
            ...emptyOrder,
            id: order.id,
            orderNumber: order.orderNumber ?? order.order_number ?? '',
            refNumber: order.refNumber ?? order.ref_number ?? '',
            customer: order.customer ?? '',
            dispatcher: order.dispatcher ?? '',
            status: order.status ?? 'AVAILABLE',
            freightType: order.freightType ?? order.freight_type ?? '',
            weight: order.weight ?? 0,
            pallets: order.pallets ?? 0,
            cases: order.cases ?? 0,
            isHazmat: order.isHazmat ?? order.is_hazmat ?? false,
            tempType: order.tempType ?? order.temp_type ?? 'F',
            tempMin: order.tempMin ?? order.temp_min ?? 0,
            tempMax: order.tempMax ?? order.temp_max ?? 0,
            precool: order.precool ?? 0,
            equipmentRequired: order.equipmentRequired ?? order.equipment_required ?? '',
            rateMethod: order.rateMethod ?? order.rate_method ?? 'Flat Rate',
            rate: order.rate ?? 0,
            billTo: order.billTo ?? order.bill_to ?? '',
            isHold: order.isHold ?? order.is_hold ?? false,
            holdReason: order.holdReason ?? order.hold_reason ?? '',
        };
        const loadedStops = (order.stops || []).map((s: any, index: number) => ({
            id: s.id ?? index + 1,
            sequence: s.sequence ?? index + 1,
            type: s.stopType ?? s.stop_type ?? 'PU',
            name: s.locationName ?? s.location_name ?? '',
            address: s.address1 ?? '',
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
            refs: [],
            comments: [],
            notes: s.notes ?? '',
        }));
        setHeaderData(loadedHeader);
        setStops(loadedStops.length > 0 ? loadedStops : initialStops);
        setCurrentOrderId(order.id);
        setSnapshot({ header: loadedHeader, stops: loadedStops.length > 0 ? loadedStops : initialStops });
    };

    const loadOrderById = async (orderId: number) => {
        const order = await api.getOrder(orderId);
        applyLoadedOrder(order);
        setMode('VIEW');
    };

    const handleSave = async () => {
        const payload = buildPayload();
        try {
            if (mode === 'EDIT' && currentOrderId) {
                await api.updateOrder(currentOrderId, payload);
                await loadOrderById(currentOrderId);
            } else {
                const created = await api.createOrder(payload);
                await loadOrderById(created.id);
            }
            alert('Order Saved Successfully!');
        } catch (err: any) {
            alert('Error saving order: ' + err.message);
        }
    };

    const executeSearch = async () => {
        const params: Record<string, string> = {};
        if (headerData.orderNumber && headerData.orderNumber !== 'NEW') params.order_number = headerData.orderNumber;
        if (headerData.customer) params.customer = headerData.customer;
        if (headerData.dispatcher) params.dispatcher = headerData.dispatcher;
        if (headerData.status) params.status = headerData.status;
        const found = await api.getOrders(params);
        if (found.length === 0) {
            alert('No loads found for selected criteria.');
            return;
        }
        const ids = found.map((o: any) => o.id);
        setOrderIds(ids);
        setCurrentOrderIdx(0);
        await loadOrderById(ids[0]);
    };

    const handleAction = async (action: string) => {
        switch (action) {
            case 'CREATE':
                setMode('CREATE');
                setHeaderData(emptyOrder);
                setStops(initialStops);
                setCurrentOrderId(null);
                setSnapshot(null);
                break;

            case 'UPDATE':
                if (!currentOrderId) {
                    alert('Select a load first, then Update.');
                    return;
                }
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
                    setMode('VIEW');
                } else {
                    resetToBlankView();
                }
                break;

            case 'VOID':
                // Doar schimbam statusul
                updateHeader('status', headerData.status === 'VOID' ? 'AVAILABLE' : 'VOID');
                break;

            case 'SEARCH':
                resetToBlankView();
                setMode('SEARCH');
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
        }
    };

    const getTabClass = (tabName: string) => {
        const isActive = activeTab === tabName;
        return `px-4 py-2 text-sm font-bold border-b-2 transition-colors cursor-pointer ${isActive
                ? 'border-[#0052cc] text-[#0052cc] bg-blue-50/50'
                : 'border-transparent text-gray-500 hover:text-[#172b4d] hover:bg-gray-50'
            }`;
    };

    return (
        <div className="flex flex-col h-full bg-white relative">

            {/* 1. TOOLBAR */}
            <OrderToolbar
                mode={mode}
                status={headerData.status} // Pasam statusul pentru butonul VOID
                onAction={handleAction}
            />

            {/* 2. HEADER */}
            <OrderHeader
                mode={mode}
                data={headerData}
                setData={updateHeader}
                onToggleHold={() => updateHeader('isHold', !headerData.isHold)}
                onOpenCustomer={() => setCustOpen(true)}
                onOpenDispatch={() => setDispOpen(true)}
            />

            {/* 3. TABS */}
            <div className="flex items-center border-b border-gray-300 bg-white px-6">
                <button onClick={() => setActiveTab('stops')} className={getTabClass('stops')}>Stops</button>
                <button onClick={() => setActiveTab('general')} className={getTabClass('general')}>General</button>
                <button onClick={() => setActiveTab('ops')} className={getTabClass('ops')}>Operations</button>
                <button onClick={() => setActiveTab('rating')} className={getTabClass('rating')}>Rating</button>
                <button onClick={() => setActiveTab('history')} className={getTabClass('history')}>History</button>
            </div>

            {/* 4. CONTENT */}
            <div className="flex-1 overflow-hidden flex flex-col relative bg-[#f4f5f7]">
                {activeTab === 'stops' && (
                    <StopsTab
                        mode={mode}
                        stops={stops}
                        setStops={setStops}
                    />
                )}
                {activeTab === 'general' && (
                    <GeneralTab
                        mode={mode}
                        data={headerData}
                        updateData={updateHeader}
                        onOpenFreight={() => setFreightOpen(true)}
                        onOpenEquipment={() => setEquipOpen(true)}
                    />
                )}
                {activeTab === 'ops' && <OperationsTab mode={mode} />}
                {activeTab === 'rating' && <RatingTab mode={mode} />}
                {activeTab === 'history' && <HistoryTab />}
            </div>

            {/* MODALE */}
            <FreightSelectModal isOpen={isFreightOpen} onClose={() => setFreightOpen(false)} onSelect={(v) => updateHeader('freightType', v)} />
            <EquipmentSelectModal isOpen={isEquipOpen} onClose={() => setEquipOpen(false)} onSelect={(v) => updateHeader('equipmentRequired', v)} />
            <CustomerSelectModal isOpen={isCustOpen} onClose={() => setCustOpen(false)} onSelect={(customerName) => updateHeader('customer', customerName)} />
            <DispatcherSelectModal isOpen={isDispOpen} onClose={() => setDispOpen(false)} onSelect={(dispatcherName) => updateHeader('dispatcher', dispatcherName)} />
        </div>
    );
}