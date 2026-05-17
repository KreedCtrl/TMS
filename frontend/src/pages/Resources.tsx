import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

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
    status: 'ACTIVE' | 'INACTIVE';
    office?: string;
}

const categories: { value: ResourceCategory; label: string }[] = [
    { value: 'dispatchers', label: 'Dispatchers' },
    { value: 'customers', label: 'Customers' },
    { value: 'locations', label: 'Locations' },
    { value: 'drivers', label: 'Drivers' },
    { value: 'trucks', label: 'Trucks' },
    { value: 'trailers', label: 'Trailers' },
    { value: 'equipment_types', label: 'Equipment Types' },
    { value: 'freight_types', label: 'Freight Types' },
    { value: 'power_units', label: 'Power Units' },
];

export function Resources() {
    const [selectedCategory, setSelectedCategory] = useState<ResourceCategory>('dispatchers');
    const [listItems, setListItems] = useState<ListItemRowData[]>([]);
    const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
    const [selectedItem, setSelectedItem] = useState<ResourceItem | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<ResourceItem | null>(null);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [trucks, setTrucks] = useState<ResourceItem[]>([]);
    const [drivers, setDrivers] = useState<ResourceItem[]>([]);
    const [trailers, setTrailers] = useState<ResourceItem[]>([]);

    const loadCategoryData = useCallback(async (category: ResourceCategory) => {
        setLoading(true);
        setSelectedItemId(null);
        setSelectedItem(null);
        setFormData(null);
        setIsEditing(false);

        try {
            const data = await api.getResourceList(category);
            const rows: ListItemRowData[] = (data || []).map((item: ResourceItem) => ({
                id: item.id,
                displayName: item.name || item.unitNumber || item.unit_number || `#${item.id}`,
                status: item.status || 'ACTIVE',
                office: item.office || '',
            }));
            setListItems(rows);
        } catch (err) {
            console.error(`Failed to load ${category}:`, err);
            setListItems([]);
        } finally {
            setLoading(false);
        }
    }, []);

    const loadPowerUnitDependencies = useCallback(async () => {
        try {
            const [truckData, driverData, trailerData] = await Promise.all([
                api.getResourceList('trucks'),
                api.getResourceList('drivers'),
                api.getResourceList('trailers'),
            ]);
            setTrucks(truckData || []);
            setDrivers(driverData || []);
            setTrailers(trailerData || []);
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

    const loadItemDetails = useCallback(
        async (itemId: number) => {
            setLoading(true);
            try {
                const data = await api.getResourceList(selectedCategory);
                const item = data.find((d: ResourceItem) => d.id === itemId);
                if (item) {
                    setSelectedItem(item);
                    setFormData({ ...item });
                }
            } catch (err) {
                console.error('Failed to load item details:', err);
            } finally {
                setLoading(false);
            }
        },
        [selectedCategory]
    );

    const handleSelectItem = (itemId: number) => {
        setSelectedItemId(itemId);
        loadItemDetails(itemId);
        setIsEditing(false);
    };

    const handleAddNew = () => {
        const newItem: ResourceItem = { id: -1, status: 'ACTIVE' };
        setSelectedItem(newItem);
        setFormData(newItem);
        setSelectedItemId(-1);
        setIsEditing(true);
    };

    const handleEditClick = () => {
        setFormData({ ...selectedItem! });
        setIsEditing(true);
    };

    const handleFormChange = (field: string, value: any) => {
        if (formData) {
            setFormData({ ...formData, [field]: value });
        }
    };

    const handleSave = async () => {
        if (!formData) return;

        let dataToSave = { ...formData };

        // Logică specială pentru Power Units: dacă Driver 1 e gol dar Driver 2 are valoare, D2 devine D1
        if (selectedCategory === 'power_units') {
            const d1 = dataToSave.driver_id || dataToSave.driverId;
            const d2 = dataToSave.driver2_id || dataToSave.driver2Id;

            if (!d1 && d2) {
                dataToSave.driver_id = d2;
                dataToSave.driverId = d2;
                dataToSave.driver2_id = null;
                dataToSave.driver2Id = null;
                alert("Notă: Driver 1 fiind gol, Co-Driver a fost promovat ca Driver Principal.");
            }
        }

        setLoading(true);
        try {
            await api.saveResource(selectedCategory, dataToSave);
            alert('Resource saved successfully!');
            setIsEditing(false);
            await loadCategoryData(selectedCategory);
            if (dataToSave.id && dataToSave.id !== -1) {
                await loadItemDetails(dataToSave.id);
            }
        } catch (err: any) {
            alert(`Failed to save: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePowerUnit = async () => {
        if (!selectedItem || selectedItem.id === -1) return;

        const confirmDelete = window.confirm(`Sigur doriți să ștergeți acest Power Unit (${selectedItem.name})?`);
        if (!confirmDelete) return;

        // NOTĂ: Aici se va insera verificarea viitoare pentru statusul 'In Progress' / 'Preassigned'
        setLoading(true);
        try {
            await api.deleteResource('power_units', selectedItem.id);
            alert('Power Unit a fost șters cu succes!');
            setSelectedItemId(null);
            setSelectedItem(null);
            setFormData(null);
            await loadCategoryData(selectedCategory);
        } catch (err: any) {
            alert(`Eroare la ștergere: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        setIsEditing(false);
        setFormData(selectedItem);
    };

    const filteredListItems = listItems.filter((item) =>
        item.displayName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const renderDetailForm = () => {
        if (!formData) return null;

        const readOnly = !isEditing;
        const commonInputClass = `w-full px-3 py-1.5 border border-gray-300 rounded text-xs ${readOnly ? 'bg-gray-100 text-gray-600 cursor-default' : 'bg-white text-gray-900 focus:border-blue-500 focus:outline-none'
            }`;

        const StatusField = () => (
            <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Status</label>
                <select
                    disabled={readOnly}
                    value={formData.status || 'ACTIVE'}
                    onChange={(e) => handleFormChange('status', e.target.value)}
                    className={commonInputClass}
                >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                </select>
            </div>
        );

        // 1. DISPATCHERS
        if (selectedCategory === 'dispatchers') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Name *</label>
                        <input type="text" disabled={readOnly} value={formData.name || ''} onChange={(e) => handleFormChange('name', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Office</label>
                        <input type="text" disabled={readOnly} value={formData.office || ''} onChange={(e) => handleFormChange('office', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Manager</label>
                        <input type="text" disabled={readOnly} value={formData.manager || ''} onChange={(e) => handleFormChange('manager', e.target.value)} className={commonInputClass} />
                    </div>
                    <StatusField />
                </div>
            );
        }

        // 2. CUSTOMERS
        if (selectedCategory === 'customers') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Customer Name *</label>
                        <input type="text" disabled={readOnly} value={formData.name || ''} onChange={(e) => handleFormChange('name', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">MC Number (MC#)</label>
                        <input type="text" disabled={readOnly} value={formData.mc_number || formData.mcNumber || ''} onChange={(e) => handleFormChange('mc_number', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">DOT Number (DOT#)</label>
                        <input type="text" disabled={readOnly} value={formData.dot_number || formData.dotNumber || ''} onChange={(e) => handleFormChange('dot_number', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Rating</label>
                        <select disabled={readOnly} value={formData.rating || 'N'} onChange={(e) => handleFormChange('rating', e.target.value)} className={commonInputClass}>
                            {['A', 'B', 'C', 'D', 'F', 'N'].map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>
                    <StatusField />
                    <div className="col-span-2 border-t pt-2 mt-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Address</label>
                        <input type="text" disabled={readOnly} value={formData.address || ''} onChange={(e) => handleFormChange('address', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">City</label>
                        <input type="text" disabled={readOnly} value={formData.city || ''} onChange={(e) => handleFormChange('city', e.target.value)} className={commonInputClass} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">State</label>
                            <input type="text" disabled={readOnly} value={formData.state || ''} onChange={(e) => handleFormChange('state', e.target.value)} className={commonInputClass} />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Zip Code</label>
                            <input type="text" disabled={readOnly} value={formData.zip_code || formData.zipCode || ''} onChange={(e) => handleFormChange('zip_code', e.target.value)} className={commonInputClass} />
                        </div>
                    </div>
                </div>
            );
        }

        // 3. LOCATIONS
        if (selectedCategory === 'locations') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Facility Name *</label>
                        <input type="text" disabled={readOnly} value={formData.name || ''} onChange={(e) => handleFormChange('name', e.target.value)} className={commonInputClass} />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Address *</label>
                        <input type="text" disabled={readOnly} value={formData.address || ''} onChange={(e) => handleFormChange('address', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">City *</label>
                        <input type="text" disabled={readOnly} value={formData.city || ''} onChange={(e) => handleFormChange('city', e.target.value)} className={commonInputClass} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">State *</label>
                            <input type="text" disabled={readOnly} value={formData.state || ''} onChange={(e) => handleFormChange('state', e.target.value)} className={commonInputClass} />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Zip Code *</label>
                            <input type="text" disabled={readOnly} value={formData.zip_code || formData.zipCode || ''} onChange={(e) => handleFormChange('zip_code', e.target.value)} className={commonInputClass} />
                        </div>
                    </div>
                </div>
            );
        }

        // 4. DRIVERS
        if (selectedCategory === 'drivers') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Driver Name *</label>
                        <input type="text" disabled={readOnly} value={formData.name || ''} onChange={(e) => handleFormChange('name', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Phone</label>
                        <input type="text" disabled={readOnly} value={formData.phone || ''} onChange={(e) => handleFormChange('phone', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">CDL / License Number</label>
                        <input type="text" disabled={readOnly} value={formData.license_number || ''} onChange={(e) => handleFormChange('license_number', e.target.value)} className={commonInputClass} />
                    </div>
                    <StatusField />
                </div>
            );
        }

        // 5. TRUCKS
        if (selectedCategory === 'trucks') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Truck Unit # *</label>
                        <input type="text" disabled={readOnly} value={formData.unit_number || formData.unitNumber || ''} onChange={(e) => handleFormChange('unit_number', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">License Plate #</label>
                        <input type="text" disabled={readOnly} value={formData.plate_number || formData.plateNumber || ''} onChange={(e) => handleFormChange('plate_number', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Make / Model</label>
                        <input type="text" disabled={readOnly} value={formData.make_model || ''} onChange={(e) => handleFormChange('make_model', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">VIN</label>
                        <input type="text" disabled={readOnly} value={formData.vin || ''} onChange={(e) => handleFormChange('vin', e.target.value)} className={commonInputClass} />
                    </div>
                    <StatusField />
                </div>
            );
        }

        // 6. TRAILERS
        if (selectedCategory === 'trailers') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Trailer Unit # *</label>
                        <input type="text" disabled={readOnly} value={formData.unit_number || formData.unitNumber || ''} onChange={(e) => handleFormChange('unit_number', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">License Plate #</label>
                        <input type="text" disabled={readOnly} value={formData.plate_number || formData.plateNumber || ''} onChange={(e) => handleFormChange('plate_number', e.target.value)} className={commonInputClass} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Trailer Type</label>
                        <select disabled={readOnly} value={formData.type || ''} onChange={(e) => handleFormChange('type', e.target.value)} className={commonInputClass}>
                            <option value="">-- Select Type --</option>
                            <option value="Reefer">Reefer</option>
                            <option value="Dry Van">Dry Van</option>
                            <option value="Flatbed">Flatbed</option>
                        </select>
                    </div>
                    <StatusField />
                </div>
            );
        }

        // 7. POWER UNITS
        if (selectedCategory === 'power_units') {
            return (
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 bg-blue-50 p-2.5 rounded border border-blue-200 text-xs text-blue-800 font-medium">
                        Operational Name asignat automat: <span className="font-bold">{formData.name || 'NEW_UNIT'}</span>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Truck *</label>
                        <select
                            disabled={readOnly}
                            value={formData.truck_id || formData.truckId || ''}
                            onChange={(e) => {
                                const val = e.target.value ? parseInt(e.target.value) : null;
                                const selectedTruck = trucks.find(t => t.id === val);
                                const tNum = selectedTruck ? (selectedTruck.unit_number || selectedTruck.unitNumber || '') : '';
                                if (formData) {
                                    setFormData({ ...formData, truck_id: val, truckId: val, name: tNum });
                                }
                            }}
                            className={commonInputClass}
                        >
                            <option value="">-- Select Truck --</option>
                            {trucks.map(t => (
                                <option key={t.id} value={t.id}>{t.unit_number || t.unitNumber}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Driver 1 *</label>
                        <select
                            disabled={readOnly}
                            value={formData.driver_id || formData.driverId || ''}
                            onChange={(e) => handleFormChange('driver_id', e.target.value ? parseInt(e.target.value) : null)}
                            className={commonInputClass}
                        >
                            <option value="">-- Select Driver --</option>
                            {drivers
                                .filter(d => d.id !== (formData.driver_id2 || formData.driver2_id || formData.driver2Id))
                                .map(d => (
                                    <option key={d.id} value={d.id}>{d.name}</option>
                                ))
                            }
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Co-Driver (Optional)</label>
                        <select
                            disabled={readOnly}
                            value={formData.driver2_id || formData.driver2Id || ''}
                            onChange={(e) => handleFormChange('driver2_id', e.target.value ? parseInt(e.target.value) : null)}
                            className={commonInputClass}
                        >
                            <option value="">-- None --</option>
                            {/* FILTRU: Afișăm în Driver 2 doar șoferii care NU sunt selectați ca Driver 1 */}
                            {drivers
                                .filter(d => d.id !== (formData.driver_id || formData.driverId))
                                .map(d => (
                                    <option key={d.id} value={d.id}>{d.name}</option>
                                ))
                            }
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Assigned Dispatcher</label>
                        <select
                            disabled={readOnly}
                            value={formData.dispatcher_id || formData.dispatcherId || ''}
                            onChange={(e) => handleFormChange('dispatcher_id', e.target.value ? parseInt(e.target.value) : null)}
                            className={commonInputClass}
                        >
                            <option value="">-- Select Dispatcher --</option>
                            <option value="1">Exemplu Dispatcher</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Trailer (Optional)</label>
                        <select
                            disabled={readOnly}
                            value={formData.trailer_id || formData.trailerId || ''}
                            onChange={(e) => handleFormChange('trailer_id', e.target.value ? parseInt(e.target.value) : null)}
                            className={commonInputClass}
                        >
                            <option value="">-- None --</option>
                            {trailers.map(t => (
                                <option key={t.id} value={t.id}>{t.unit_number || t.unitNumber}</option>
                            ))}
                        </select>
                    </div>
                    <StatusField />
                </div>
            );
        }

        return (
            <div className="space-y-4">
                <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">Name *</label>
                    <input type="text" disabled={readOnly} value={formData.name || ''} onChange={(e) => handleFormChange('name', e.target.value)} className={commonInputClass} />
                </div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-white">
            {/* Top Horizontal Tabs */}
            <div className="flex border-b border-gray-300 bg-gray-50 px-2 pt-1 shrink-0">
                {categories.map((cat) => (
                    <button
                        key={cat.value}
                        onClick={() => setSelectedCategory(cat.value)}
                        className={`px-4 py-2 text-xs font-bold border-t border-x rounded-t-md mr-1 transition-colors ${selectedCategory === cat.value
                            ? 'bg-white border-gray-300 border-b-white text-blue-600'
                            : 'bg-gray-100 border-transparent text-gray-500 hover:bg-gray-200'
                            }`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Left Pane - List View */}
                <div className="w-64 border-r border-gray-300 bg-white flex flex-col shrink-0">
                    <div className="p-3 border-b border-gray-200 flex flex-col gap-2 bg-gray-50">
                        <input
                            type="text"
                            placeholder="Search resource..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:border-blue-500"
                        />
                        <button
                            onClick={handleAddNew}
                            className="w-full py-1.5 bg-blue-500 text-white text-xs font-bold rounded hover:bg-blue-600 transition-colors"
                        >
                            + Add New
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="p-4 text-center text-gray-500 text-xs">Loading...</div>
                        ) : filteredListItems.length === 0 ? (
                            <div className="p-4 text-center text-gray-400 text-xs">No items</div>
                        ) : (
                            <ul className="divide-y divide-gray-200">
                                {filteredListItems.map((item) => (
                                    <li
                                        key={item.id}
                                        onClick={() => handleSelectItem(item.id)}
                                        className={`px-4 py-2.5 cursor-pointer text-xs transition-colors ${selectedItemId === item.id ? 'bg-blue-50 border-l-2 border-l-blue-500' : 'hover:bg-gray-50'
                                            }`}
                                    >
                                        <div className="flex justify-between items-center gap-1">
                                            <div className="font-bold text-gray-700 truncate">{item.displayName}</div>
                                            {/* Status Badge informativ pe fiecare rand in lista */}
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${item.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
                                                }`}>
                                                {item.status === 'ACTIVE' ? 'Act' : 'Inact'}
                                            </span>
                                        </div>
                                        {/* Afisare auxiliara pentru office la dispatcheri */}
                                        {selectedCategory === 'dispatchers' && item.office && (
                                            <div className="text-[10px] text-gray-400 font-medium mt-0.5">Office: {item.office}</div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Right Pane - Detail View */}
                <div className="flex-1 bg-gray-50 flex flex-col overflow-hidden">
                    {selectedItem ? (
                        <>
                            <div className="px-6 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0">
                                <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                                    {isEditing ? 'Edit' : 'View'} Details
                                </h3>
                                <div className="flex gap-2">
                                    {!isEditing ? (
                                        <>
                                            {/* Buton de Delete operational dedicat exclusiv pentru Power Units */}
                                            {selectedCategory === 'power_units' && selectedItem.id !== -1 && (
                                                <button
                                                    onClick={handleDeletePowerUnit}
                                                    className="px-3 py-1.5 bg-red-500 text-white text-xs font-bold rounded hover:bg-red-600 transition-colors"
                                                >
                                                    Delete Unit
                                                </button>
                                            )}
                                            <button
                                                onClick={handleEditClick}
                                                className="px-4 py-1.5 bg-blue-500 text-white text-xs font-bold rounded hover:bg-blue-600 transition-colors"
                                            >
                                                Edit
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button
                                                onClick={handleSave}
                                                disabled={loading}
                                                className="px-4 py-1.5 bg-green-500 text-white text-xs font-bold rounded hover:bg-green-600 disabled:bg-gray-400 transition-colors"
                                            >
                                                Save
                                            </button>
                                            <button
                                                onClick={handleCancel}
                                                disabled={loading}
                                                className="px-4 py-1.5 bg-gray-400 text-white text-xs font-bold rounded hover:bg-gray-500 disabled:bg-gray-300 transition-colors"
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 bg-white border-m m-4 rounded shadow-sm">
                                {loading ? (
                                    <div className="text-center text-gray-500 text-xs">Loading...</div>
                                ) : (
                                    renderDetailForm()
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center flex-1 text-gray-400 text-xs uppercase tracking-wider">
                            Select an item from the list to view specifications
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}