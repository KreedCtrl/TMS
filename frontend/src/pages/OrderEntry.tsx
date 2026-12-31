import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StopsTab, type StopItem } from '../components/StopsTab';
import { GeneralTab, type GeneralNoteRow, type GeneralRefRow } from '../components/GeneralTab';
import { OperationsTab } from '../components/OperationsTab';
import {
    RatingTab,
    type RatingChargesData,
    defaultRatingCharges,
    parseRatingCharges,
    serializeRatingCharges,
} from '../components/RatingTab';
import { HistoryTab } from '../components/HistoryTab';
import { OrderToolbar } from '../components/OrderToolbar';
import { OrderHeader } from '../components/OrderHeader';
import { api, confirmOverlap, parseApiError, type OrderLogItem } from '../services/api';
import { FreightSelectModal } from '../components/modals/FreightSelectModal';
import { EquipmentSelectModal } from '../components/modals/EquipmentSelectModal';
import { CustomerSelectModal } from '../components/modals/CustomerSelectModal';
import { DispatcherSelectModal } from '../components/modals/DispatcherSelectModal';
import { OrderSearchListModal, type SearchOrderRow } from '../components/modals/OrderSearchListModal';
import { ProblemsModal, type OrderProblemItem } from '../components/modals/ProblemsModal';
import { isTemperatureControlled } from '../utils/cargoRules';
import { clearErrors, notify, notifyError, notifySuccess } from '../utils/feedback';
import { toIssueMap, validateOrder } from '../utils/orderValidation';
import { CmrPreviewModal } from '../components/modals/CmrPreviewModal';
import {
    formatIsoToTms,
    processDateShortcut,
    processTimeShortcut,
} from '../utils/scheduleShortcuts';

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
    ldm: 0,
    cases: 0,
    isHazmat: false,
    tempType: 'C',
    tempMin: null as number | null,
    tempMax: null as number | null,
    precool: null as number | null,
    isHighValue: false,
    isHold: false,
    holdBy: '',
    holdReason: '',
    addedBy: null as string | null,
    addedAt: null as string | null,
    searchAddedDate: '',
    currency: 'EUR',
    rateMethod: 'Flat Rate',
    rate: 0,
    rateUnits: 1,
    rateQtyUnit: 'Pallets',
    billTo: '',
    revision: 1,
};

const createDefaultOrder = () => ({
    ...emptyOrder,
    orderNumber: 'NEW',
    status: 'AVAILABLE',
    invoiceStatus: 'UNBILLABLE',
    addedBy: 'Admin',
    addedAt: null,
});

const makeInitialStops = (): StopItem[] => [
    {
        id: 1,
        dbId: undefined,
        sequence: 1,
        type: 'PU',
        name: '',
        address: '',
        address2: '',
        country: 'RO',
        city: '',
        state: '',
        zip: '',
        latitude: null,
        longitude: null,
        saveToFrequent: false,
        dateFrom: '',
        timeFrom: '',
        dateTill: '',
        timeTill: '',
        status: 'PENDING',
        miles: 0,
        isStrict: false,
        contactName: '',
        phone: '',
        email: '',
        refs: [],
        comments: [],
        notes: '',
        actualIn: null,
        actualOut: null,
    },
    {
        id: 2,
        dbId: undefined,
        sequence: 2,
        type: 'DEL',
        name: '',
        address: '',
        address2: '',
        country: 'RO',
        city: '',
        state: '',
        zip: '',
        latitude: null,
        longitude: null,
        saveToFrequent: false,
        dateFrom: '',
        timeFrom: '',
        dateTill: '',
        timeTill: '',
        status: 'PENDING',
        miles: 0,
        isStrict: false,
        contactName: '',
        phone: '',
        email: '',
        refs: [],
        comments: [],
        notes: '',
        actualIn: null,
        actualOut: null,
    },
];

interface OrderEntryProps {
    targetOrderId?: number | null;
    onClearTarget?: () => void;
}

export function OrderEntry({ targetOrderId, onClearTarget }: OrderEntryProps = {}) {
    const [mode, setMode] = useState<AppMode>('VIEW');
    const [activeTab, setActiveTab] = useState('stops');
    const [selectedStopId, setSelectedStopId] = useState(1);

    const [headerData, setHeaderData] = useState(emptyOrder);
    const [stops, setStops] = useState<StopItem[]>(makeInitialStops);
    const [generalRefs, setGeneralRefs] = useState<GeneralRefRow[]>([{ id: 1, type: 'CMR #', value: '', units: '' }]);
    const [generalNotes, setGeneralNotes] = useState<GeneralNoteRow[]>([{ id: 1, type: 'Internal', text: '' }]);
    const [problems, setProblems] = useState<OrderProblemItem[]>([]);
    const [ratingCharges, setRatingCharges] = useState<RatingChargesData>(defaultRatingCharges());
    const [orderLogs, setOrderLogs] = useState<OrderLogItem[]>([]);

    const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
    const [orderIds, setOrderIds] = useState<number[]>([]);
    const [currentOrderIdx, setCurrentOrderIdx] = useState<number>(-1);
    const [snapshot, setSnapshot] = useState<{
        header: typeof emptyOrder;
        stops: StopItem[];
        generalRefs: GeneralRefRow[];
        generalNotes: GeneralNoteRow[];
        problems: OrderProblemItem[];
        ratingCharges: RatingChargesData;
    } | null>(null);

    const [searchListRows, setSearchListRows] = useState<SearchOrderRow[]>([]);
    const [listModalOpen, setListModalOpen] = useState(false);
    const [isProblemsOpen, setProblemsOpen] = useState(false);
    const [isCmrOpen, setCmrOpen] = useState(false);
    const [refDuplicate, setRefDuplicate] = useState(false);
    const refCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [isFreightOpen, setFreightOpen] = useState(false);
    const [isEquipOpen, setEquipOpen] = useState(false);
    const [isCustOpen, setCustOpen] = useState(false);
    const [isDispOpen, setDispOpen] = useState(false);

    const totalRouteKm = useMemo(
        () => Math.round(stops.reduce((acc, s) => acc + (Number(s.miles) || 0), 0) * 10) / 10,
        [stops]
    );
    const openProblemsCount = useMemo(
        () => problems.filter((p) => p.status === 'OPEN').length,
        [problems]
    );

    const updateHeader = useCallback((field: string, value: any) => {
        setHeaderData((prev) => ({ ...prev, [field]: value }));
    }, []);

    const handleToggleHold = () => {
        if (!headerData.isHold) {
            if (['IN PROGRESS', 'DELIVERED'].includes(headerData.status)) {
                notifyError(`This order is ${headerData.status} and cannot be put on hold.`);
                return;
            }
            setHeaderData((prev) => ({
                ...prev,
                isHold: true,
                holdBy: prev.addedBy || 'Admin',
            }));
        } else {
            setHeaderData((prev) => ({
                ...prev,
                isHold: false,
                holdBy: '',
                holdReason: '',
            }));
        }
    };

    const resetToBlankView = () => {
        setHeaderData(emptyOrder);
        setStops(makeInitialStops());
        setGeneralRefs([{ id: Date.now(), type: 'CMR #', value: '', units: '' }]);
        setGeneralNotes([{ id: Date.now() + 1, type: 'Internal', text: '' }]);
        setProblems([]);
        setRatingCharges(defaultRatingCharges());
        setOrderLogs([]);
        setCurrentOrderId(null);
        setSnapshot(null);
        setOrderIds([]);
        setCurrentOrderIdx(-1);
        setSearchListRows([]);
        setMode('VIEW');
    };

    const buildPayload = (overrideProblems?: OrderProblemItem[]) => {
        const rateMethod = headerData.rateMethod || 'Flat Rate';
        const rateUnits = rateMethod === 'Flat Rate' ? 1 : Number(headerData.rateUnits ?? 1) || 1;

        return {
            ...headerData,
            currency: 'EUR',
            tempType: 'C',
            ...(isTemperatureControlled(headerData.equipmentRequired, headerData.freightType)
                ? {}
                : { tempMin: null, tempMax: null, precool: null }),
            addedBy: headerData.addedBy || 'Admin',
            addedAt: mode === 'CREATE' ? new Date().toISOString() : undefined,
            orderNumber: headerData.orderNumber || 'NEW',
            rateUnits,
            rateQtyUnit: headerData.rateQtyUnit || 'Pallets',
            extraCharges: serializeRatingCharges(ratingCharges),
            stops: stops.map((s, index) => ({
                id: mode !== 'CREATE' ? s.dbId : undefined,
                sequence: index + 1,
                stopType: s.type,
                locationName: s.name,
                address1: s.address || '',
                address2: s.address2 || '',
                country: (s.country || 'RO').toUpperCase(),
                city: s.city || '',
                state: '',
                zipCode: s.zip || '',
                latitude: s.latitude ?? null,
                longitude: s.longitude ?? null,
                distanceKm: Number(s.miles) || 0,
                saveToFrequent: !!s.saveToFrequent,
                dateFrom: processDateShortcut(s.dateFrom || ''),
                timeFrom: processTimeShortcut(s.timeFrom || ''),
                dateTill: s.dateTill ? processDateShortcut(s.dateTill) : '',
                timeTill: s.timeTill ? processTimeShortcut(s.timeTill) : '',
                contactName: s.contactName || '',
                phone: s.phone || '',
                email: s.email || '',
                isStrict: !!s.isStrict,
                notes: s.notes || '',
                actualIn: s.actualIn ?? null,
                actualOut: s.actualOut ?? null,
                stopMeta: {
                    refs: s.refs || [],
                    comments: s.comments || [],
                    splitPairId: s.splitPairId,
                },
            })),
            generalMeta: {
                generalRefs,
                generalNotes,
                problems: overrideProblems ?? problems,
            },
        };
    };

    // După o salvare refuzată, mesajele rămân lângă câmpuri și dispar pe măsură ce sunt corectate.
    const [showIssues, setShowIssues] = useState(false);
    const issues = useMemo(
        () => (showIssues && (mode === 'EDIT' || mode === 'CREATE') ? toIssueMap(validateOrder(headerData, stops)) : {}),
        [showIssues, mode, headerData, stops]
    );

    const validateBeforeSave = () => {
        const found = validateOrder(headerData, stops);
        setShowIssues(found.length > 0);
        if (found.length === 0) return true;

        const first = found[0];
        if (first.tab) setActiveTab(first.tab);
        if (first.stopId != null) setSelectedStopId(first.stopId);
        // După ce React afișează tabul și oprirea respectivă.
        setTimeout(() => document.querySelector<HTMLElement>(`[data-field="${first.field}"]`)?.focus(), 0);
        const count = new Set(found.map((issue) => issue.field)).size;
        notifyError(`Order not saved. ${count === 1 ? '1 field needs' : `${count} fields need`} your attention.`);
        return false;
    };

    const applyLoadedOrder = (order: any, logs: OrderLogItem[] = []) => {
        let gmRefs: GeneralRefRow[] = [{ id: Date.now(), type: 'CMR #', value: '', units: '' }];
        let gmNotes: GeneralNoteRow[] = [{ id: Date.now() + 1, type: 'Internal', text: '' }];
        let gmProblems: OrderProblemItem[] = [];
        const rawMeta = order.generalMeta ?? order.general_meta;
        if (rawMeta) {
            try {
                const parsed = typeof rawMeta === 'string' ? JSON.parse(rawMeta) : rawMeta;
                if (parsed?.generalRefs?.length) gmRefs = parsed.generalRefs;
                if (parsed?.generalNotes?.length) gmNotes = parsed.generalNotes;
                if (Array.isArray(parsed?.problems)) gmProblems = parsed.problems;
            } catch {
                // ignore
            }
        }

        const parsedCharges = parseRatingCharges(order.extraCharges ?? order.extra_charges);

        const loadedHeader = {
            ...emptyOrder,
            id: order.id,
            orderNumber: order.orderNumber ?? order.order_number ?? '',
            refNumber: order.refNumber ?? order.ref_number ?? '',
            customer: order.customer ?? '',
            dispatcher: order.dispatcher ?? '',
            truck: order.truck ?? '',
            trailer: order.trailer ?? '',
            driver1: order.driver1 ?? '',
            driver2: order.driver2 ?? '',
            status: order.status ?? 'AVAILABLE',
            invoiceStatus: order.invoiceStatus ?? order.invoice_status ?? 'UNBILLABLE',
            freightType: order.freightType ?? order.freight_type ?? '',
            weight: order.weight ?? 0,
            pallets: order.pallets ?? 0,
            ldm: order.ldm ?? 0,
            cases: order.cases ?? 0,
            isHazmat: order.isHazmat ?? order.is_hazmat ?? false,
            isHighValue: order.isHighValue ?? order.is_high_value ?? false,
            tempType: 'C',
            tempMin: order.tempMin ?? order.temp_min ?? null,
            tempMax: order.tempMax ?? order.temp_max ?? null,
            precool: order.precool ?? null,
            equipmentRequired: order.equipmentRequired ?? order.equipment_required ?? '',
            currency: order.currency ?? 'EUR',
            rateMethod: order.rateMethod ?? order.rate_method ?? 'Flat Rate',
            rate: order.rate ?? 0,
            rateUnits: order.rateUnits ?? order.rate_units ?? 1,
            rateQtyUnit: order.rateQtyUnit ?? order.rate_qty_unit ?? 'Pallets',
            billTo: order.billTo ?? order.bill_to ?? '',
            isHold: order.isHold ?? order.is_hold ?? false,
            holdBy: order.holdBy ?? order.hold_by ?? '',
            holdReason: order.holdReason ?? order.hold_reason ?? '',
            addedBy: order.addedBy ?? order.added_by ?? 'Admin',
            addedAt: order.addedAt ?? order.added_at ?? null,
            searchAddedDate: '',
            revision: order.revision ?? 1,
        };

        const rawStops = [...(order.stops || [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
        const loadedStops: StopItem[] = rawStops.map((s: any, index: number) => {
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
                    // ignore
                }
            }
            const actualIn = s.actualIn ?? s.actual_in ?? null;
            const actualOut = s.actualOut ?? s.actual_out ?? null;
            const derivedStatus: StopItem['status'] = actualOut
                ? 'DONE'
                : actualIn
                  ? 'ARRIVED'
                  : 'PENDING';

            return {
                id: s.id ?? index + 1,
                dbId: s.id,
                sequence: s.sequence ?? index + 1,
                type: s.stopType ?? s.stop_type ?? 'PU',
                name: s.locationName ?? s.location_name ?? '',
                address: s.address1 ?? '',
                address2: s.address2 ?? '',
                country: s.country ?? 'RO',
                city: s.city ?? '',
                state: s.state ?? '',
                zip: s.zipCode ?? s.zip_code ?? '',
                latitude: s.latitude ?? null,
                longitude: s.longitude ?? null,
                saveToFrequent: false,
                dateFrom: processDateShortcut(s.dateFrom ?? s.date_from ?? ''),
                timeFrom: processTimeShortcut(s.timeFrom ?? s.time_from ?? ''),
                dateTill: s.dateTill || s.date_till ? processDateShortcut(s.dateTill ?? s.date_till) : '',
                timeTill: s.timeTill || s.time_till ? processTimeShortcut(s.timeTill ?? s.time_till) : '',
                status: derivedStatus,
                miles: Number(s.distanceKm ?? s.distance_km ?? s.distanceMiles ?? s.distance_miles ?? 0),
                isStrict: s.isStrict ?? s.is_strict ?? false,
                contactName: s.contactName ?? s.contact_name ?? '',
                phone: s.phone ?? '',
                email: s.email ?? '',
                refs,
                comments,
                notes: s.notes ?? '',
                splitPairId,
                actualIn,
                actualOut,
            };
        });

        const finalStops = loadedStops.length >= 2 ? loadedStops : makeInitialStops();
        setHeaderData(loadedHeader);
        setStops(finalStops);
        setGeneralRefs(gmRefs);
        setGeneralNotes(gmNotes);
        setProblems(gmProblems);
        setRatingCharges(parsedCharges);
        setOrderLogs(logs);
        setCurrentOrderId(order.id);
        setSnapshot({
            header: loadedHeader,
            stops: JSON.parse(JSON.stringify(finalStops)),
            generalRefs: JSON.parse(JSON.stringify(gmRefs)),
            generalNotes: JSON.parse(JSON.stringify(gmNotes)),
            problems: JSON.parse(JSON.stringify(gmProblems)),
            ratingCharges: JSON.parse(JSON.stringify(parsedCharges)),
        });
    };

    const loadOrderById = useCallback(async (orderId: number) => {
        const [order, logs] = await Promise.all([
            api.getOrder(orderId),
            api.getOrderLogs(orderId).catch(() => [] as OrderLogItem[]),
        ]);
        applyLoadedOrder(order, logs);
        setMode('VIEW');
        setShowIssues(false);
    }, []);

    const handleSave = async () => {
        if (!validateBeforeSave()) return;
        const payload = buildPayload();

        try {
            if (mode === 'EDIT' && headerData.id) {
                const orderId = headerData.id;
                const saved = await confirmOverlap((force) => api.updateOrder(orderId, payload, force));
                if (!saved) return;
                await loadOrderById(headerData.id);
            } else {
                const newOrder = await confirmOverlap((force) => api.createOrder(payload, force));
                if (!newOrder) return;
                await loadOrderById(newOrder.id);
            }
            setMode('VIEW');
            notifySuccess('Order saved.');
        } catch (err: unknown) {
            notifyError(`Order not saved. ${parseApiError(err)}`);
        }
    };

    const handleSaveProblems = async (nextProblems: OrderProblemItem[]) => {
        setProblems(nextProblems);
        if (currentOrderId && mode === 'VIEW') {
            try {
                const payload = buildPayload(nextProblems);
                await api.updateOrder(currentOrderId, payload);
                const logs = await api.getOrderLogs(currentOrderId).catch(() => [] as OrderLogItem[]);
                setOrderLogs(logs);
            } catch (err) {
                notifyError(`Problem not saved. ${parseApiError(err)}`);
            }
        }
    };

    const executeSearch = async () => {
        try {
            const params: Record<string, string> = {};
            if (headerData.orderNumber && headerData.orderNumber !== 'NEW') params.order_number = headerData.orderNumber;
            if (headerData.refNumber?.trim()) params.ref_number = headerData.refNumber.trim();
            if (headerData.customer) params.customer = headerData.customer;
            if (headerData.dispatcher) params.dispatcher = headerData.dispatcher;
            if (headerData.status) params.status = headerData.status;
            if (headerData.invoiceStatus) params.invoice_status = headerData.invoiceStatus;
            if (headerData.addedBy?.trim()) params.added_by = headerData.addedBy.trim();
            if (headerData.searchAddedDate) params.added_date = headerData.searchAddedDate;

            const found = await api.getOrders(params);
            setSearchListRows(found as SearchOrderRow[]);
            if (found.length === 0) {
                notify('No orders match your search. Change or clear a filter and try again.');
                return;
            }
            const ids = found.map((o: any) => o.id);
            setOrderIds(ids);
            setCurrentOrderIdx(0);
            await loadOrderById(ids[0]);
        } catch (err: unknown) {
            notifyError(`Search failed. ${parseApiError(err)}`);
        }
    };

    useEffect(() => {
        if (targetOrderId) {
            loadOrderById(targetOrderId);
            if (onClearTarget) onClearTarget();
        }
    }, [targetOrderId, loadOrderById, onClearTarget]);

    useEffect(() => {
        const ref = String(headerData.refNumber || '').trim();
        if (!ref || mode === 'VIEW' || mode === 'SEARCH') {
            setRefDuplicate(false);
            return;
        }
        if (refCheckTimer.current) clearTimeout(refCheckTimer.current);
        refCheckTimer.current = setTimeout(async () => {
            try {
                const matches = await api.getOrders({ ref_number: ref });
                const exactOthers = matches.filter(
                    (o: any) =>
                        o.id !== currentOrderId &&
                        String(o.refNumber ?? o.ref_number ?? '').trim().toLowerCase() === ref.toLowerCase()
                );
                setRefDuplicate(exactOthers.length > 0);
            } catch {
                setRefDuplicate(false);
            }
        }, 400);
        return () => {
            if (refCheckTimer.current) clearTimeout(refCheckTimer.current);
        };
    }, [headerData.refNumber, mode, currentOrderId]);

    const handleAction = async (action: string) => {
        clearErrors();
        if (['CREATE', 'UPDATE', 'DISCARD', 'SEARCH'].includes(action)) setShowIssues(false);
        switch (action) {
            case 'CREATE':
                setHeaderData(createDefaultOrder());
                setStops(makeInitialStops());
                setGeneralRefs([{ id: Date.now(), type: 'CMR #', value: '', units: '' }]);
                setGeneralNotes([{ id: Date.now() + 1, type: 'Internal', text: '' }]);
                setProblems([]);
                setRatingCharges(defaultRatingCharges());
                setOrderLogs([]);
                setCurrentOrderId(null);
                setSnapshot(null);
                setActiveTab('stops');
                setMode('CREATE');
                break;

            case 'UPDATE':
                if (!currentOrderId) return;
                setSnapshot({
                    header: { ...headerData },
                    stops: JSON.parse(JSON.stringify(stops)),
                    generalRefs: JSON.parse(JSON.stringify(generalRefs)),
                    generalNotes: JSON.parse(JSON.stringify(generalNotes)),
                    problems: JSON.parse(JSON.stringify(problems)),
                    ratingCharges: JSON.parse(JSON.stringify(ratingCharges)),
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
                    setProblems(snapshot.problems);
                    setRatingCharges(snapshot.ratingCharges);
                    setMode('VIEW');
                } else {
                    resetToBlankView();
                }
                break;

            case 'VOID': {
                if (headerData.status !== 'VOID') {
                    if (headerData.status === 'DELIVERED' || ['INVOICED', 'PAID'].includes(headerData.invoiceStatus)) {
                        notifyError('A delivered or invoiced order cannot be voided.');
                        return;
                    }
                    if (stops.some((s) => s.actualIn || s.actualOut)) {
                        notifyError('This order has completed stops and cannot be voided.');
                        return;
                    }
                    setHeaderData((prev) => ({
                        ...prev,
                        status: 'VOID',
                        truck: '',
                        trailer: '',
                        driver1: '',
                        driver2: '',
                    }));
                } else {
                    setHeaderData((prev) => ({
                        ...prev,
                        status: 'AVAILABLE',
                        truck: '',
                        trailer: '',
                        driver1: '',
                        driver2: '',
                    }));
                }
                break;
            }

            case 'SEARCH':
                setHeaderData({ ...emptyOrder, status: '', invoiceStatus: '', addedBy: '' });
                setStops(makeInitialStops());
                setGeneralRefs([{ id: Date.now(), type: 'CMR #', value: '', units: '' }]);
                setGeneralNotes([{ id: Date.now() + 1, type: 'Internal', text: '' }]);
                setProblems([]);
                setRatingCharges(defaultRatingCharges());
                setOrderLogs([]);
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

            case 'AUDIT_TRAIL':
                setActiveTab('history');
                break;

            case 'PROBLEMS':
                setProblemsOpen(true);
                break;

            case 'PRINT_CMR':
                setCmrOpen(true);
                break;

            case 'COPY_ORDER': {
                const clonedStops: StopItem[] = stops.map((s, idx) => ({
                    ...JSON.parse(JSON.stringify(s)),
                    id: Date.now() + idx,
                    dbId: undefined,
                    saveToFrequent: false,
                    status: 'PENDING' as const,
                    actualIn: null,
                    actualOut: null,
                }));
                setHeaderData({
                    ...headerData,
                    id: undefined,
                    orderNumber: 'NEW',
                    refNumber: (headerData.refNumber || '').trim()
                        ? `${headerData.refNumber}-COPY`
                        : 'COPY',
                    status: 'AVAILABLE',
                    invoiceStatus: 'UNBILLABLE',
                    truck: '',
                    trailer: '',
                    driver1: '',
                    driver2: '',
                    isHold: false,
                    holdBy: '',
                    holdReason: '',
                    revision: 1,
                });
                setStops(clonedStops);
                setGeneralRefs(JSON.parse(JSON.stringify(generalRefs)));
                setGeneralNotes(JSON.parse(JSON.stringify(generalNotes)));
                setProblems([]);
                setRatingCharges(JSON.parse(JSON.stringify(ratingCharges)));
                setOrderLogs([]);
                setCurrentOrderId(null);
                setSnapshot(null);
                setMode('CREATE');
                break;
            }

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
        return `px-4 py-2.5 text-xs font-bold uppercase tracking-wide border-b-2 transition-colors cursor-pointer ${
            isActive
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                : 'border-transparent text-gray-500 hover:text-slate-900 hover:bg-gray-50'
        }`;
    };

    const navLabel =
        orderIds.length > 0 && currentOrderIdx >= 0
            ? `${currentOrderIdx + 1} / ${orderIds.length}`
            : undefined;

    return (
        <div className="flex flex-col h-full bg-white relative">
            <OrderToolbar
                mode={mode}
                status={headerData.status}
                hasOrderLoaded={!!currentOrderId}
                searchHasResults={orderIds.length > 0}
                currentPositionLabel={navLabel}
                openProblemsCount={openProblemsCount}
                onAction={handleAction}
            />

            {mode === 'VIEW' && !currentOrderId ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-2 bg-gray-50 text-center px-6">
                    <h2 className="text-lg font-bold text-slate-900">No order open</h2>
                    <p className="text-sm text-slate-600 max-w-md">
                        Search for an existing order, start a new one, or double-click an order on the dispatch board.
                    </p>
                    <div className="flex gap-2 mt-3">
                        <button
                            type="button"
                            onClick={() => handleAction('SEARCH')}
                            className="h-9 px-4 text-xs font-bold rounded-md bg-blue-600 text-white hover:bg-blue-700"
                        >
                            Find an order
                        </button>
                        <button
                            type="button"
                            onClick={() => handleAction('CREATE')}
                            className="h-9 px-4 text-xs font-bold rounded-md border border-gray-300 bg-white text-slate-800 hover:bg-gray-100"
                        >
                            Start a new order
                        </button>
                    </div>
                </div>
            ) : (
                <div className={`flex-1 min-h-0 flex flex-col ${mode === 'VIEW' ? 'tms-view' : ''}`}>
                    <OrderHeader
                        mode={mode}
                        data={{
                            ...headerData,
                            addedAtDisplay: formatIsoToTms(headerData.addedAt),
                        }}
                        setData={updateHeader}
                        onToggleHold={handleToggleHold}
                        onOpenCustomer={() => setCustOpen(true)}
                        onOpenDispatch={() => setDispOpen(true)}
                        isRefDuplicate={refDuplicate}
                        issues={issues}
                    />

                    {mode === 'SEARCH' ? (
                        <p className="flex-1 bg-gray-50 px-6 py-5 text-sm text-slate-600">
                            Fill in one or more fields above, then press Execute Search. Leave everything empty to list all
                            orders.
                        </p>
                    ) : (
                        <>
                            <div className="flex items-center border-b border-gray-300 bg-white px-6">
                                <button type="button" onClick={() => setActiveTab('stops')} className={getTabClass('stops')}>
                                    Stops ({stops.length} · {totalRouteKm} km)
                                </button>
                                <button type="button" onClick={() => setActiveTab('general')} className={getTabClass('general')}>
                                    Cargo &amp; Equipment
                                </button>
                                <button type="button" onClick={() => setActiveTab('ops')} className={getTabClass('ops')}>
                                    Operations
                                </button>
                                <button type="button" onClick={() => setActiveTab('rating')} className={getTabClass('rating')}>
                                    Rating (€)
                                </button>
                                <button type="button" onClick={() => setActiveTab('history')} className={getTabClass('history')}>
                                    Audit History {currentOrderId ? `(${orderLogs.length})` : ''}
                                </button>
                            </div>

                            <div className="flex-1 overflow-hidden flex flex-col relative bg-gray-50">
                                {activeTab === 'stops' && (
                                    <StopsTab
                                        mode={mode}
                                        stops={stops}
                                        setStops={setStops}
                                        selectedId={selectedStopId}
                                        setSelectedId={setSelectedStopId}
                                        issues={issues}
                                    />
                                )}
                                {activeTab === 'general' && (
                                    <GeneralTab
                                        mode={mode}
                                        data={headerData}
                                        updateData={updateHeader}
                                        issues={issues}
                                        onOpenFreight={() => setFreightOpen(true)}
                                        onOpenEquipment={() => setEquipOpen(true)}
                                        generalRefs={generalRefs}
                                        setGeneralRefs={setGeneralRefs}
                                        generalNotes={generalNotes}
                                        setGeneralNotes={setGeneralNotes}
                                    />
                                )}
                                {activeTab === 'ops' && (
                                    <OperationsTab
                                        mode={mode}
                                        data={headerData}
                                        stops={stops}
                                        updateData={updateHeader}
                                    />
                                )}
                                {activeTab === 'rating' && (
                                    <RatingTab
                                        mode={mode}
                                        data={headerData}
                                        totalRouteKm={totalRouteKm}
                                        issues={issues}
                                        updateData={updateHeader}
                                        ratingCharges={ratingCharges}
                                        setRatingCharges={setRatingCharges}
                                        orderLogs={orderLogs}
                                    />
                                )}
                                {activeTab === 'history' && (
                                    <HistoryTab
                                        orderId={currentOrderId}
                                        orderNumber={headerData.orderNumber}
                                        logs={orderLogs}
                                    />
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}

            <FreightSelectModal
                isOpen={isFreightOpen}
                onClose={() => setFreightOpen(false)}
                onSelect={(v) => updateHeader('freightType', v)}
            />
            <EquipmentSelectModal
                isOpen={isEquipOpen}
                onClose={() => setEquipOpen(false)}
                onSelect={(v) => updateHeader('equipmentRequired', v)}
            />
            <CustomerSelectModal
                isOpen={isCustOpen}
                onClose={() => setCustOpen(false)}
                onSelect={(customerName) => {
                    setHeaderData((prev) => ({
                        ...prev,
                        customer: customerName,
                        billTo: prev.billTo || customerName,
                    }));
                }}
            />
            <DispatcherSelectModal
                isOpen={isDispOpen}
                onClose={() => setDispOpen(false)}
                onSelect={(dispatcherName) => updateHeader('dispatcher', dispatcherName)}
            />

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

            <ProblemsModal
                isOpen={isProblemsOpen}
                onClose={() => setProblemsOpen(false)}
                orderNumber={headerData.orderNumber}
                problems={problems}
                onSave={handleSaveProblems}
            />

            <CmrPreviewModal
                isOpen={isCmrOpen}
                onClose={() => setCmrOpen(false)}
                order={headerData}
                stops={stops}
            />
        </div>
    );
}
