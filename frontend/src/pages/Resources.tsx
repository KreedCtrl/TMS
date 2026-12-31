import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { api, parseApiError } from '../services/api';

type ResourceCategory =
    | 'dispatchers'
    | 'customers'
    | 'locations'
    | 'drivers'
    | 'trucks'
    | 'trailers'
    | 'equipment_types'
    | 'freight_types'
    | 'power_units';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

const EU_COUNTRIES = [
    'RO', 'DE', 'AT', 'HU', 'PL', 'CZ', 'SK', 'IT', 'FR', 'ES', 'NL', 'BE', 'BG', 'HR', 'SI',
];

const EU_TRAILER_TYPES = ['Tautliner', 'Reefer', 'Mega', 'Flatbed', 'Box'];

interface ResourceItem {
    id: number;
    name?: string;
    unitNumber?: string;
    unit_number?: string;
    status?: 'ACTIVE' | 'INACTIVE';
    office?: string;
    [key: string]: any;
}

interface ListItemRowData {
    id: number;
    displayName: string;
    subtitle: string;
    status: 'ACTIVE' | 'INACTIVE';
    usageCount?: number;
}

const categories: { value: ResourceCategory; label: string }[] = [
    { value: 'dispatchers', label: 'Dispatchers' },
    { value: 'customers', label: 'Customers (EU)' },
    { value: 'locations', label: 'Frequent Hubs' },
    { value: 'drivers', label: 'Drivers' },
    { value: 'trucks', label: 'Trucks' },
    { value: 'trailers', label: 'Trailers' },
    { value: 'equipment_types', label: 'Equipment Types' },
    { value: 'freight_types', label: 'Freight Types' },
    { value: 'power_units', label: 'Power Units' },
];

function buildSubtitle(category: ResourceCategory, item: ResourceItem): string {
    if (category === 'dispatchers') return item.office ? `Birou: ${item.office}` : '';
    if (category === 'customers') {
        const parts = [item.vat_number, [item.country, item.city].filter(Boolean).join('-')].filter(Boolean);
        return parts.join(' · ');
    }
    if (category === 'locations') {
        const loc = [item.country || 'RO', item.zip_code, item.city].filter(Boolean).join(' ');
        const used = typeof item.usage_count === 'number' ? `Utilizat ${item.usage_count}×` : '';
        return [loc, used].filter(Boolean).join(' · ');
    }
    if (category === 'drivers') return item.phone || item.license_number || '';
    if (category === 'trucks') return [item.plate_number, item.make_model].filter(Boolean).join(' · ');
    if (category === 'trailers') return [item.plate_number, item.type].filter(Boolean).join(' · ');
    return '';
}

export function Resources() {
    const [selectedCategory, setSelectedCategory] = useState<ResourceCategory>('dispatchers');
    const [rawItems, setRawItems] = useState<ResourceItem[]>([]);
    const [listItems, setListItems] = useState<ListItemRowData[]>([]);
    const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
    const [selectedItem, setSelectedItem] = useState<ResourceItem | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<ResourceItem | null>(null);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

    const [trucks, setTrucks] = useState<ResourceItem[]>([]);
    const [drivers, setDrivers] = useState<ResourceItem[]>([]);
    const [trailers, setTrailers] = useState<ResourceItem[]>([]);
    const [dispatchers, setDispatchers] = useState<ResourceItem[]>([]);

    const loadCategoryData = useCallback(async (category: ResourceCategory, reselectId?: number | null) => {
        setLoading(true);
        if (!reselectId) {
            setSelectedItemId(null);
            setSelectedItem(null);
            setFormData(null);
            setIsEditing(false);
        }

        try {
            const data: ResourceItem[] =
                category === 'locations'
                    ? (await api.getLocations('', 300)) || []
                    : (await api.getResourceList(category)) || [];
            setRawItems(data);
            const rows: ListItemRowData[] = data.map((item) => ({
                id: item.id,
                displayName: item.name || item.unitNumber || item.unit_number || `#${item.id}`,
                subtitle: buildSubtitle(category, item),
                status: (item.status || 'ACTIVE').toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
                usageCount: item.usage_count,
            }));
            setListItems(rows);

            if (reselectId) {
                const found = data.find((d) => d.id === reselectId);
                if (found) {
                    setSelectedItemId(found.id);
                    setSelectedItem(found);
                    setFormData({ ...found });
                }
            }
        } catch (err) {
            console.error(`Failed to load ${category}:`, err);
            setRawItems([]);
            setListItems([]);
        } finally {
            setLoading(false);
        }
    }, []);

    const loadPowerUnitDependencies = useCallback(async () => {
        try {
            const [truckData, driverData, trailerData, dispatcherData] = await Promise.all([
                api.getResourceList('trucks'),
                api.getResourceList('drivers'),
                api.getResourceList('trailers'),
                api.getResourceList('dispatchers'),
            ]);
            setTrucks(truckData || []);
            setDrivers(driverData || []);
            setTrailers(trailerData || []);
            setDispatchers(dispatcherData || []);
        } catch (err) {
            console.error('Failed to load Power Unit dependencies:', err);
        }
    }, []);

    useEffect(() => {
        loadCategoryData(selectedCategory);
        if (selectedCategory === 'power_units') {
            loadPowerUnitDependencies();
        }
    }, [selectedCategory, loadCategoryData, loadPowerUnitDependencies]);

    const handleSelectItem = (itemId: number) => {
        setSelectedItemId(itemId);
        const found = rawItems.find((d) => d.id === itemId);
        if (found) {
            setSelectedItem(found);
            setFormData({ ...found });
        }
        setIsEditing(false);
    };

    const handleAddNew = () => {
        let defaults: ResourceItem = { id: -1, status: 'ACTIVE' };
        if (selectedCategory === 'locations') {
            defaults = { id: -1, status: 'ACTIVE', country: 'RO', state: '', usage_count: 0 };
        } else if (selectedCategory === 'customers') {
            defaults = { id: -1, status: 'ACTIVE', country: 'RO', payment_terms: 30, rating: 'A' };
        } else if (selectedCategory === 'trailers') {
            defaults = { id: -1, status: 'ACTIVE', type: 'Tautliner' };
        }
        setSelectedItem(defaults);
        setFormData(defaults);
        setSelectedItemId(-1);
        setIsEditing(true);
    };

    const handleEditClick = () => {
        if (!selectedItem) return;
        setFormData({ ...selectedItem });
        setIsEditing(true);
    };

    const handleFormChange = (field: string, value: any) => {
        if (formData) {
            setFormData({ ...formData, [field]: value });
        }
    };

    const handlePostalBlur = async (country: string, postalCode: string, includeCoords: boolean) => {
        if (!isEditing || !postalCode.trim()) return;
        try {
            const res = await api.lookupPostalCode(country || 'RO', postalCode.trim());
            if (res?.found && formData) {
                setFormData((prev) => {
                    if (!prev) return prev;
                    const updated: ResourceItem = {
                        ...prev,
                        city: res.city || prev.city || '',
                    };
                    if (includeCoords) {
                        if (res.latitude !== undefined && res.latitude !== null) updated.latitude = res.latitude;
                        if (res.longitude !== undefined && res.longitude !== null) updated.longitude = res.longitude;
                    }
                    return updated;
                });
            }
        } catch {
            // ignore lookup failure
        }
    };

    const handleSave = async () => {
        if (!formData) return;

        const dataToSave = { ...formData };
        if (selectedCategory === 'locations' && dataToSave.state === undefined) {
            dataToSave.state = '';
        }

        if (selectedCategory === 'power_units') {
            const trkId = dataToSave.truck_id || dataToSave.truckId;
            let d1 = dataToSave.driver_id || dataToSave.driverId;
            const d2 = dataToSave.driver2_id || dataToSave.driver2Id;

            if (!trkId) {
                alert('Selectați un Camion (Truck) pentru Power Unit.');
                return;
            }
            if (!d1 && d2) {
                d1 = d2;
                dataToSave.driver_id = d2;
                dataToSave.driver2_id = null;
                alert('Notă: Driver 1 fiind gol, Co-Driver a fost promovat ca Driver Principal.');
            }
            if (!d1) {
                alert('Selectați un Șofer Principal (Driver 1) pentru Power Unit.');
                return;
            }
            const selectedTruck = trucks.find((t) => t.id === trkId);
            const tNum = selectedTruck ? selectedTruck.unit_number || selectedTruck.unitNumber || '' : '';
            if (!dataToSave.name && tNum) {
                dataToSave.name = `PU-${tNum}`;
            }
        }

        setLoading(true);
        try {
            const saved = await api.saveResource(selectedCategory, dataToSave);
            setIsEditing(false);
            await loadCategoryData(selectedCategory, saved?.id ?? dataToSave.id);
        } catch (err: unknown) {
            alert(`Eroare la salvare: ${parseApiError(err)}`);
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePowerUnit = async () => {
        if (!selectedItem || selectedItem.id === -1) return;

        const confirmDelete = window.confirm(`Sigur doriți să ștergeți această unitate (${selectedItem.name})?`);
        if (!confirmDelete) return;

        setLoading(true);
        try {
            await api.deleteResource('power_units', selectedItem.id);
            setSelectedItemId(null);
            setSelectedItem(null);
            setFormData(null);
            await loadCategoryData(selectedCategory);
        } catch (err: unknown) {
            alert(`Eroare la ștergere: ${parseApiError(err)}`);
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        if (selectedItem?.id === -1) {
            setSelectedItem(null);
            setFormData(null);
            setSelectedItemId(null);
        } else {
            setFormData(selectedItem ? { ...selectedItem } : null);
        }
        setIsEditing(false);
    };

    const searchMatchedItems = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return listItems;
        return listItems.filter(
            (item) => item.displayName.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
        );
    }, [listItems, searchTerm]);

    const statusCounts = useMemo(() => {
        const active = searchMatchedItems.filter((i) => i.status === 'ACTIVE').length;
        const inactive = searchMatchedItems.filter((i) => i.status === 'INACTIVE').length;
        return {
            all: searchMatchedItems.length,
            active,
            inactive,
        };
    }, [searchMatchedItems]);

    const filteredListItems = useMemo(() => {
        if (statusFilter === 'ALL') return searchMatchedItems;
        return searchMatchedItems.filter((item) => item.status === statusFilter);
    }, [searchMatchedItems, statusFilter]);

    const renderDetailForm = () => {
        if (!formData) return null;

        const readOnly = !isEditing;
        const commonInputClass = `w-full px-3 h-9 border border-gray-300 rounded-md text-xs transition-colors ${
            readOnly
                ? 'bg-gray-100 text-gray-600 cursor-default'
                : 'bg-white text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none'
        }`;

        const StatusField = () => (
            <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Status</label>
                <select
                    disabled={readOnly}
                    value={formData.status || 'ACTIVE'}
                    onChange={(e) => handleFormChange('status', e.target.value)}
                    className={commonInputClass}
                >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                </select>
            </div>
        );

        if (selectedCategory === 'dispatchers') {
            return (
                <div className="grid grid-cols-2 gap-4 max-w-2xl">
                    <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Nume Complet *</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Birou Operațional</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: Cluj-Napoca / Timișoara"
                            value={formData.office || ''}
                            onChange={(e) => handleFormChange('office', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Manager</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            value={formData.manager || ''}
                            onChange={(e) => handleFormChange('manager', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <StatusField />
                </div>
            );
        }

        if (selectedCategory === 'customers') {
            return (
                <div className="grid grid-cols-2 gap-4 max-w-3xl">
                    <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Denumire Client / Casă de Expediții *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: Dacia Renault Logistics SRL"
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Cod TVA / CUI (EU VAT)
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: RO160796 / DE811209876"
                            value={formData.vat_number || ''}
                            onChange={(e) => handleFormChange('vat_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Nr. Reg. Comerțului (J / HRB)
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: J03/88/2001 / HRB 44120"
                            value={formData.reg_number || ''}
                            onChange={(e) => handleFormChange('reg_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Termen de Plată (Zile)
                        </label>
                        <input
                            type="number"
                            min={0}
                            max={180}
                            disabled={readOnly}
                            value={formData.payment_terms ?? 30}
                            onChange={(e) => handleFormChange('payment_terms', parseInt(e.target.value, 10) || 0)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Rating Credit</label>
                        <select
                            disabled={readOnly}
                            value={formData.rating || 'A'}
                            onChange={(e) => handleFormChange('rating', e.target.value)}
                            className={commonInputClass}
                        >
                            {['A', 'B', 'C', 'D', 'F', 'N'].map((r) => (
                                <option key={r} value={r}>
                                    Clasa {r}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-span-2 border-t border-gray-200 pt-3 mt-1">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Adresă Sediu Facturare
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="Stradă, număr, parc industrial..."
                            value={formData.address || ''}
                            onChange={(e) => handleFormChange('address', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-2 col-span-2">
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Țară (ISO)</label>
                            <select
                                disabled={readOnly}
                                value={formData.country || 'RO'}
                                onChange={(e) => handleFormChange('country', e.target.value)}
                                className={commonInputClass}
                            >
                                {EU_COUNTRIES.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Cod Poștal</label>
                            <input
                                type="text"
                                disabled={readOnly}
                                placeholder="ex: 400657"
                                value={formData.zip_code || ''}
                                onChange={(e) => handleFormChange('zip_code', e.target.value)}
                                onBlur={(e) => handlePostalBlur(formData.country || 'RO', e.target.value, false)}
                                className={commonInputClass}
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Oraș</label>
                            <input
                                type="text"
                                disabled={readOnly}
                                value={formData.city || ''}
                                onChange={(e) => handleFormChange('city', e.target.value)}
                                className={commonInputClass}
                            />
                        </div>
                    </div>
                    <StatusField />
                </div>
            );
        }

        if (selectedCategory === 'locations') {
            return (
                <div className="grid grid-cols-2 gap-4 max-w-3xl">
                    <div className="col-span-2 bg-blue-50 border border-blue-200 rounded-md px-3.5 py-2.5 flex items-center justify-between text-xs text-blue-900">
                        <div>
                            <span className="font-bold">Depozit / Hub Frecvent:</span> Locațiile recurente sunt ordonate
                            automat după numărul de comenzi în care au fost utilizate.
                        </div>
                        <span className="px-2.5 py-1 rounded bg-blue-600 text-white font-bold shrink-0 ml-3">
                            Utilizat {formData.usage_count ?? 0}×
                        </span>
                    </div>

                    <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Denumire Depozit / Hub Logistic *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: Kaufland DC Turda / BMW Werk München"
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-3 col-span-2">
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Țară (EU) *</label>
                            <select
                                disabled={readOnly}
                                value={formData.country || 'RO'}
                                onChange={(e) => handleFormChange('country', e.target.value)}
                                className={commonInputClass}
                            >
                                {EU_COUNTRIES.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Cod Poștal *</label>
                            <input
                                type="text"
                                disabled={readOnly}
                                placeholder="ex: 401100 / 80809"
                                value={formData.zip_code || ''}
                                onChange={(e) => handleFormChange('zip_code', e.target.value)}
                                onBlur={(e) => handlePostalBlur(formData.country || 'RO', e.target.value, true)}
                                className={commonInputClass}
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Oraș *</label>
                            <input
                                type="text"
                                disabled={readOnly}
                                value={formData.city || ''}
                                onChange={(e) => handleFormChange('city', e.target.value)}
                                className={commonInputClass}
                            />
                        </div>
                    </div>

                    <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Adresă Rampă / Parc Industrial *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="Stradă, număr, poartă acces..."
                            value={formData.address || ''}
                            onChange={(e) => handleFormChange('address', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Latitudine (GPS)</label>
                        <input
                            type="number"
                            step="any"
                            disabled={readOnly}
                            placeholder="Auto din cod poștal"
                            value={formData.latitude ?? ''}
                            onChange={(e) =>
                                handleFormChange('latitude', e.target.value === '' ? null : parseFloat(e.target.value))
                            }
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Longitudine (GPS)</label>
                        <input
                            type="number"
                            step="any"
                            disabled={readOnly}
                            placeholder="Auto din cod poștal"
                            value={formData.longitude ?? ''}
                            onChange={(e) =>
                                handleFormChange('longitude', e.target.value === '' ? null : parseFloat(e.target.value))
                            }
                            className={commonInputClass}
                        />
                    </div>
                    <StatusField />
                </div>
            );
        }

        if (selectedCategory === 'drivers') {
            return (
                <div className="grid grid-cols-2 gap-4 max-w-2xl">
                    <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Nume Șofer *</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Telefon (EU)</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: +40 744 210 115"
                            value={formData.phone || ''}
                            onChange={(e) => handleFormChange('phone', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Permis Cat. CE / Card Tahograf
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: RO-CE-482910"
                            value={formData.license_number || ''}
                            onChange={(e) => handleFormChange('license_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <StatusField />
                </div>
            );
        }

        if (selectedCategory === 'trucks') {
            return (
                <div className="grid grid-cols-2 gap-4 max-w-2xl">
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Indicativ Cap Tractor *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: TRK-101"
                            value={formData.unit_number || formData.unitNumber || ''}
                            onChange={(e) => handleFormChange('unit_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Nr. Înmatriculare
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: CJ 10 TMS"
                            value={formData.plate_number || formData.plateNumber || ''}
                            onChange={(e) => handleFormChange('plate_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Marcă / Model Euro 6</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: Volvo FH 500 / Scania R450"
                            value={formData.make_model || ''}
                            onChange={(e) => handleFormChange('make_model', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Serie Șasiu (VIN)</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            value={formData.vin || ''}
                            onChange={(e) => handleFormChange('vin', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <StatusField />
                </div>
            );
        }

        if (selectedCategory === 'trailers') {
            return (
                <div className="grid grid-cols-2 gap-4 max-w-2xl">
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Indicativ Semiremorcă *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: TRL-201"
                            value={formData.unit_number || formData.unitNumber || ''}
                            onChange={(e) => handleFormChange('unit_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Nr. Înmatriculare
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="ex: CJ 81 TMS"
                            value={formData.plate_number || formData.plateNumber || ''}
                            onChange={(e) => handleFormChange('plate_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Tip Semiremorcă (EU)
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.type || ''}
                            onChange={(e) => handleFormChange('type', e.target.value)}
                            className={commonInputClass}
                        >
                            <option value="">-- Selectați Tipul --</option>
                            {EU_TRAILER_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </div>
                    <StatusField />
                </div>
            );
        }

        if (selectedCategory === 'power_units') {
            return (
                <div className="grid grid-cols-2 gap-4 max-w-2xl">
                    <div className="col-span-2 bg-blue-50 p-3 rounded-md border border-blue-200 text-xs text-blue-900 font-medium">
                        Ansamblu Operațional: <span className="font-extrabold">{formData.name || 'PU-NEW'}</span>
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Cap Tractor *</label>
                        <select
                            disabled={readOnly}
                            value={formData.truck_id || formData.truckId || ''}
                            onChange={(e) => {
                                const val = e.target.value ? parseInt(e.target.value, 10) : null;
                                const selectedTruck = trucks.find((t) => t.id === val);
                                const tNum = selectedTruck ? selectedTruck.unit_number || selectedTruck.unitNumber || '' : '';
                                setFormData({
                                    ...formData,
                                    truck_id: val,
                                    name: tNum ? `PU-${tNum}` : '',
                                });
                            }}
                            className={commonInputClass}
                        >
                            <option value="">-- Selectați Camionul --</option>
                            {trucks
                                .filter((t) => t.status !== 'INACTIVE' || t.id === formData.truck_id)
                                .map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.unit_number || t.unitNumber} ({t.plate_number || t.make_model || 'Euro 6'})
                                    </option>
                                ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Șofer Principal *</label>
                        <select
                            disabled={readOnly}
                            value={formData.driver_id || formData.driverId || ''}
                            onChange={(e) =>
                                handleFormChange('driver_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- Selectați Șofer 1 --</option>
                            {drivers
                                .filter(
                                    (d) =>
                                        (d.status !== 'INACTIVE' || d.id === formData.driver_id) &&
                                        d.id !== (formData.driver2_id || formData.driver2Id)
                                )
                                .map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name}
                                    </option>
                                ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Șofer 2 / Echipaj (Opțional)
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.driver2_id || formData.driver2Id || ''}
                            onChange={(e) =>
                                handleFormChange('driver2_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- Fără Co-Driver --</option>
                            {drivers
                                .filter(
                                    (d) =>
                                        (d.status !== 'INACTIVE' || d.id === formData.driver2_id) &&
                                        d.id !== (formData.driver_id || formData.driverId)
                                )
                                .map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name}
                                    </option>
                                ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Dispecer Alocat
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.dispatcher_id || formData.dispatcherId || ''}
                            onChange={(e) =>
                                handleFormChange('dispatcher_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- Selectați Dispecerul --</option>
                            {dispatchers
                                .filter((d) => d.status !== 'INACTIVE' || d.id === formData.dispatcher_id)
                                .map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name} {d.office ? `(${d.office})` : ''}
                                    </option>
                                ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Semiremorcă (Opțional)
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.trailer_id || formData.trailerId || ''}
                            onChange={(e) =>
                                handleFormChange('trailer_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- Cap Tractor Solo (Fără remorcă) --</option>
                            {trailers
                                .filter((t) => t.status !== 'INACTIVE' || t.id === formData.trailer_id)
                                .map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.unit_number || t.unitNumber} ({t.type || 'Trailer'})
                                    </option>
                                ))}
                        </select>
                    </div>
                    <StatusField />
                </div>
            );
        }

        return (
            <div className="grid grid-cols-2 gap-4 max-w-xl">
                <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Denumire *</label>
                    <input
                        type="text"
                        disabled={readOnly}
                        value={formData.name || ''}
                        onChange={(e) => handleFormChange('name', e.target.value)}
                        className={commonInputClass}
                    />
                </div>
                <StatusField />
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-white">
            <div className="flex border-b border-gray-300 bg-gray-50 px-3 pt-2 shrink-0 overflow-x-auto gap-1">
                {categories.map((cat) => (
                    <button
                        type="button"
                        key={cat.value}
                        onClick={() => setSelectedCategory(cat.value)}
                        className={`px-4 py-2 text-xs font-bold border-t border-x rounded-t-md transition-colors whitespace-nowrap ${
                            selectedCategory === cat.value
                                ? 'bg-white border-gray-300 text-blue-600 -mb-px pb-[9px]'
                                : 'bg-gray-100 border-transparent text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* LEFT PANE: RESOURCE LIST + STATUS FILTER */}
                <div className="w-80 border-r border-gray-300 bg-white flex flex-col shrink-0">
                    <div className="p-3 border-b border-gray-200 flex flex-col gap-2.5 bg-gray-50">
                        <div className="relative">
                            <Search size={14} className="absolute left-2.5 top-2.5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Caută în categorie..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-8 pr-3 h-8 border border-gray-300 rounded-md text-xs bg-white focus:outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* Segmented Status Filter: All | Active | Inactive */}
                        <div
                            role="group"
                            aria-label="Filtru status înregistrări"
                            className="grid grid-cols-3 gap-1 p-1 bg-slate-200/80 rounded-md"
                        >
                            {(
                                [
                                    { key: 'ALL', label: `All (${statusCounts.all})` },
                                    { key: 'ACTIVE', label: `Active (${statusCounts.active})` },
                                    { key: 'INACTIVE', label: `Inactive (${statusCounts.inactive})` },
                                ] as { key: StatusFilter; label: string }[]
                            ).map((opt) => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => setStatusFilter(opt.key)}
                                    className={`h-7 px-1.5 rounded text-[11px] font-bold transition-colors truncate ${
                                        statusFilter === opt.key
                                            ? 'bg-white text-blue-700 shadow-sm'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={handleAddNew}
                            className="w-full h-8 bg-blue-600 text-white text-xs font-bold rounded-md hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-1.5 shadow-sm"
                        >
                            <Plus size={14} /> Add New
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="p-6 text-center text-gray-500 text-xs font-medium">Se încarcă...</div>
                        ) : filteredListItems.length === 0 ? (
                            <div className="p-6 text-center text-gray-400 text-xs italic">
                                Nicio înregistrare pentru filtrul selectat.
                            </div>
                        ) : (
                            <ul className="divide-y divide-gray-200">
                                {filteredListItems.map((item) => (
                                    <li
                                        key={item.id}
                                        onClick={() => handleSelectItem(item.id)}
                                        className={`px-3.5 py-2.5 cursor-pointer text-xs transition-colors ${
                                            selectedItemId === item.id
                                                ? 'bg-blue-50 border-l-4 border-l-blue-600'
                                                : 'hover:bg-gray-50'
                                        }`}
                                    >
                                        <div className="flex justify-between items-center gap-2">
                                            <div className="font-bold text-slate-800 truncate">{item.displayName}</div>
                                            <span
                                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 border ${
                                                    item.status === 'ACTIVE'
                                                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                                        : 'bg-slate-200 text-slate-600 border-slate-300'
                                                }`}
                                            >
                                                {item.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                                            </span>
                                        </div>
                                        {item.subtitle && (
                                            <div className="text-[11px] text-gray-500 font-medium mt-0.5 truncate">
                                                {item.subtitle}
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* RIGHT PANE: RESOURCE DETAILS / EDITOR */}
                <div className="flex-1 bg-gray-50 flex flex-col overflow-hidden">
                    {selectedItem ? (
                        <>
                            <div className="px-6 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0">
                                <div className="flex items-center gap-3">
                                    <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                                        {isEditing
                                            ? selectedItem.id === -1
                                                ? 'Creare Înregistrare Nouă'
                                                : 'Editare Specificații'
                                            : 'Specificații Înregistrare'}
                                    </h3>
                                    {selectedItem.id !== -1 && (
                                        <span
                                            className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${
                                                (formData?.status || 'ACTIVE') === 'ACTIVE'
                                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                                    : 'bg-slate-200 text-slate-600 border-slate-300'
                                            }`}
                                        >
                                            {(formData?.status || 'ACTIVE') === 'ACTIVE' ? 'Active' : 'Inactive'}
                                        </span>
                                    )}
                                </div>
                                <div className="flex gap-2">
                                    {!isEditing ? (
                                        <>
                                            {selectedCategory === 'power_units' && selectedItem.id !== -1 && (
                                                <button
                                                    type="button"
                                                    onClick={handleDeletePowerUnit}
                                                    className="px-3.5 h-8 bg-red-600 text-white text-xs font-bold rounded-md hover:bg-red-700 transition-colors"
                                                >
                                                    Delete Unit
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handleEditClick}
                                                className="px-4 h-8 bg-blue-600 text-white text-xs font-bold rounded-md hover:bg-blue-700 transition-colors"
                                            >
                                                Edit
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                onClick={handleSave}
                                                disabled={loading}
                                                className="px-4 h-8 bg-emerald-600 text-white text-xs font-bold rounded-md hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                                            >
                                                Save Changes
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleCancel}
                                                disabled={loading}
                                                className="px-4 h-8 bg-slate-500 text-white text-xs font-bold rounded-md hover:bg-slate-600 disabled:opacity-50 transition-colors"
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 bg-white border border-gray-200 m-4 rounded-lg shadow-sm">
                                {loading ? (
                                    <div className="text-center text-gray-500 text-xs">Se încarcă...</div>
                                ) : (
                                    renderDetailForm()
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center flex-1 text-gray-400 text-xs font-semibold uppercase tracking-wider">
                            Selectați o înregistrare din stânga pentru a vizualiza sau edita detaliile
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
