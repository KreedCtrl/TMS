import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { api, parseApiError } from '../services/api';
import { askConfirm, notify, notifyError } from '../utils/feedback';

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
    if (category === 'dispatchers') return item.office ? `Office: ${item.office}` : '';
    if (category === 'customers') {
        const parts = [item.vat_number, [item.country, item.city].filter(Boolean).join('-')].filter(Boolean);
        return parts.join(' · ');
    }
    if (category === 'locations') {
        const loc = [item.country || 'RO', item.zip_code, item.city].filter(Boolean).join(' ');
        const used = typeof item.usage_count === 'number' ? `Used ${item.usage_count}×` : '';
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
                notifyError('Select a truck for this power unit.');
                return;
            }
            if (!d1 && d2) {
                d1 = d2;
                dataToSave.driver_id = d2;
                dataToSave.driver2_id = null;
                notify('Driver 1 was empty, so the co-driver was moved to Driver 1.');
            }
            if (!d1) {
                notifyError('Select a main driver (Driver 1) for this power unit.');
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
            notifyError(`Not saved. ${parseApiError(err)}`);
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePowerUnit = async () => {
        if (!selectedItem || selectedItem.id === -1) return;

        const confirmDelete = await askConfirm({
            title: `Delete ${selectedItem.name}?`,
            message: 'The power unit is removed from the fleet. This cannot be undone.',
            confirmLabel: 'Delete unit',
            danger: true,
        });
        if (!confirmDelete) return;

        setLoading(true);
        try {
            await api.deleteResource('power_units', selectedItem.id);
            setSelectedItemId(null);
            setSelectedItem(null);
            setFormData(null);
            await loadCategoryData(selectedCategory);
        } catch (err: unknown) {
            notifyError(`Not deleted. ${parseApiError(err)}`);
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
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Full name *</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Office</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. Cluj-Napoca / Timișoara"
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
                            Customer / freight forwarder name *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. Dacia Renault Logistics SRL"
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            EU VAT number
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. RO160796 / DE811209876"
                            value={formData.vat_number || ''}
                            onChange={(e) => handleFormChange('vat_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Trade register no. (J / HRB)
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. J03/88/2001 / HRB 44120"
                            value={formData.reg_number || ''}
                            onChange={(e) => handleFormChange('reg_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Payment terms (days)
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
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Credit rating</label>
                        <select
                            disabled={readOnly}
                            value={formData.rating || 'A'}
                            onChange={(e) => handleFormChange('rating', e.target.value)}
                            className={commonInputClass}
                        >
                            {['A', 'B', 'C', 'D', 'F', 'N'].map((r) => (
                                <option key={r} value={r}>
                                    Class {r}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="col-span-2 border-t border-gray-200 pt-3 mt-1">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Billing address
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="Street, number, industrial park..."
                            value={formData.address || ''}
                            onChange={(e) => handleFormChange('address', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-2 col-span-2">
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Country (ISO)</label>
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
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Postal code</label>
                            <input
                                type="text"
                                disabled={readOnly}
                                placeholder="e.g. 400657"
                                value={formData.zip_code || ''}
                                onChange={(e) => handleFormChange('zip_code', e.target.value)}
                                onBlur={(e) => handlePostalBlur(formData.country || 'RO', e.target.value, false)}
                                className={commonInputClass}
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">City</label>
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
                            <span className="font-bold">Frequent hub:</span> recurring locations are sorted
                            by the number of orders that used them.
                        </div>
                        <span className="px-2.5 py-1 rounded bg-blue-600 text-white font-bold shrink-0 ml-3">
                            Used {formData.usage_count ?? 0}×
                        </span>
                    </div>

                    <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Warehouse / logistics hub name *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. Kaufland DC Turda / BMW Werk München"
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-3 col-span-2">
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Country (EU) *</label>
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
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Postal code *</label>
                            <input
                                type="text"
                                disabled={readOnly}
                                placeholder="e.g. 401100 / 80809"
                                value={formData.zip_code || ''}
                                onChange={(e) => handleFormChange('zip_code', e.target.value)}
                                onBlur={(e) => handlePostalBlur(formData.country || 'RO', e.target.value, true)}
                                className={commonInputClass}
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">City *</label>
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
                            Ramp address / industrial park *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="Street, number, gate..."
                            value={formData.address || ''}
                            onChange={(e) => handleFormChange('address', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Latitude (GPS)</label>
                        <input
                            type="number"
                            step="any"
                            disabled={readOnly}
                            placeholder="From postal code"
                            value={formData.latitude ?? ''}
                            onChange={(e) =>
                                handleFormChange('latitude', e.target.value === '' ? null : parseFloat(e.target.value))
                            }
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Longitude (GPS)</label>
                        <input
                            type="number"
                            step="any"
                            disabled={readOnly}
                            placeholder="From postal code"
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
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Driver name *</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            value={formData.name || ''}
                            onChange={(e) => handleFormChange('name', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Phone (EU)</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. +40 744 210 115"
                            value={formData.phone || ''}
                            onChange={(e) => handleFormChange('phone', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            CE licence / tachograph card
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. RO-CE-482910"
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
                            Tractor unit number *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. TRK-101"
                            value={formData.unit_number || formData.unitNumber || ''}
                            onChange={(e) => handleFormChange('unit_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Plate number
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. CJ 10 TMS"
                            value={formData.plate_number || formData.plateNumber || ''}
                            onChange={(e) => handleFormChange('plate_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Make / model (Euro 6)</label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. Volvo FH 500 / Scania R450"
                            value={formData.make_model || ''}
                            onChange={(e) => handleFormChange('make_model', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Chassis number (VIN)</label>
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
                            Trailer unit number *
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. TRL-201"
                            value={formData.unit_number || formData.unitNumber || ''}
                            onChange={(e) => handleFormChange('unit_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Plate number
                        </label>
                        <input
                            type="text"
                            disabled={readOnly}
                            placeholder="e.g. CJ 81 TMS"
                            value={formData.plate_number || formData.plateNumber || ''}
                            onChange={(e) => handleFormChange('plate_number', e.target.value)}
                            className={commonInputClass}
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Trailer type (EU)
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.type || ''}
                            onChange={(e) => handleFormChange('type', e.target.value)}
                            className={commonInputClass}
                        >
                            <option value="">-- Select type --</option>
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
                        Power unit: <span className="font-extrabold">{formData.name || 'PU-NEW'}</span>
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Tractor *</label>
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
                            <option value="">-- Select truck --</option>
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
                        <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Main driver *</label>
                        <select
                            disabled={readOnly}
                            value={formData.driver_id || formData.driverId || ''}
                            onChange={(e) =>
                                handleFormChange('driver_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- Select driver 1 --</option>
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
                            Co-driver (optional)
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.driver2_id || formData.driver2Id || ''}
                            onChange={(e) =>
                                handleFormChange('driver2_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- No co-driver --</option>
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
                            Assigned dispatcher
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.dispatcher_id || formData.dispatcherId || ''}
                            onChange={(e) =>
                                handleFormChange('dispatcher_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- Select dispatcher --</option>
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
                            Trailer (optional)
                        </label>
                        <select
                            disabled={readOnly}
                            value={formData.trailer_id || formData.trailerId || ''}
                            onChange={(e) =>
                                handleFormChange('trailer_id', e.target.value ? parseInt(e.target.value, 10) : null)
                            }
                            className={commonInputClass}
                        >
                            <option value="">-- Solo tractor (no trailer) --</option>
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
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Name *</label>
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
                                placeholder="Search this category..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-8 pr-3 h-8 border border-gray-300 rounded-md text-xs bg-white focus:outline-none focus:border-blue-500"
                            />
                        </div>

                        {/* Segmented Status Filter: All | Active | Inactive */}
                        <div
                            role="group"
                            aria-label="Filter records by status"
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
                            <div className="p-6 text-center text-gray-500 text-xs font-medium">Loading...</div>
                        ) : filteredListItems.length === 0 ? (
                            <div className="p-6 text-center text-gray-400 text-xs italic">
                                No records match this filter.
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
                                                ? 'New record'
                                                : 'Edit record'
                                            : 'Record details'}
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
                            <div className={`flex-1 overflow-y-auto p-6 bg-white border border-gray-200 m-4 rounded-lg shadow-sm ${isEditing ? '' : 'tms-view'}`}>
                                {loading ? (
                                    <div className="text-center text-gray-500 text-xs">Loading...</div>
                                ) : (
                                    renderDetailForm()
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center flex-1 text-gray-400 text-xs font-semibold uppercase tracking-wider">
                            Select a record on the left to view or edit it
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
