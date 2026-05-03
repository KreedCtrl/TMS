import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { OrderToolbar } from './components/OrderToolbar';
import { OrderHeader } from './components/OrderHeader';
import { MapPin, Box, Truck, DollarSign, Clock } from 'lucide-react';
import { StopsTab } from './components/StopsTab';
import { GeneralTab } from './components/GeneralTab';
import { OperationsTab } from './components/OperationsTab';
import { RatingTab } from './components/RatingTab';
import { HistoryTab } from './components/HistoryTab';
import { CustomerSelectModal } from './components/modals/CutomerSelectModal';
import { DispatcherSelectModal } from './components/modals/DispatcherSelectModal';
import { EquipmentSelectModal } from './components/modals/EquipmentSelectModal';
import { FreightSelectModal } from './components/modals/FreightSelectModal';

type AppMode = 'VIEW' | 'CREATE' | 'EDIT' | 'SEARCH';

const emptyOrder = {
  orderNumber: '',
  refNumber: '',
  customer: '',
  dispatcher: '',
  status: '',
  invoiceStatus: 'UNBILLABLE',
  isHold: false,
  holdReason: '',
  freightType: '',
  equipmentRequired: '',
  weight: 0,
  pallets: 0,
  cases: 0
};

interface StopItem {
  id: number;
  sequence: number;
  type: 'PU' | 'DEL' | 'SPLIT_PU' | 'SPLIT_DO' | 'OTHER';
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  contactName: string;
  phone: string;
  email: string;
  dateFrom: string;
  timeFrom: string;
  dateTill: string;
  timeTill: string;
  status: 'PENDING' | 'DONE';
  miles: number;
  isStrict: boolean;
  refs: any[];
  comments: any[];
  notes?: string;
}

function App() {
  const [mode, setMode] = useState<AppMode>('VIEW');
  const [activeTab, setActiveTab] = useState('stops');
  const [loadData, setLoadData] = useState(emptyOrder);

  const [isCustomerModalOpen, setCustomerModalOpen] = useState(false);
  const [isDispatcherModalOpen, setDispatcherModalOpen] = useState(false);
  const [isEquipmentOpen, setEquipmentOpen] = useState(false);
  const [isFreightOpen, setFreightOpen] = useState(false);
  const [stops, setStops] = useState<StopItem[]>([
    {
      id: 1, sequence: 1, type: 'PU', name: 'Costco Chicago Hub', address: '2746 N Clybourn Ave', city: 'Chicago', state: 'IL', zip: '60614',
      contactName: 'Shipping Mgr', phone: '555-0199', email: '',
      dateFrom: '01/12', timeFrom: '08:00', dateTill: '01/12', timeTill: '10:00', status: 'DONE', miles: 0, isStrict: true,
      refs: [], comments: []
    },
    {
      id: 2, sequence: 2, type: 'DEL', name: 'Walmart DC 45', address: '5900 Elm St', city: 'Detroit', state: 'MI', zip: '48201',
      contactName: 'Receiving', phone: '', email: '',
      dateFrom: '01/13', timeFrom: '14:00', dateTill: '01/13', timeTill: '16:00', status: 'PENDING', miles: 285, isStrict: false,
      refs: [], comments: []
    },
  ]);

  const handleDispatchSelect = (name: string) => {
    setLoadData(prev => ({ ...prev, dispatcher: name }));
  };

  const updateData = (field: string, value: any) => {
    setLoadData(prev => ({ ...prev, [field]: value }));
  };

  const handleCustomerSelect = (customerName: string, refNumber: string) => {
    setLoadData(prev => ({
      ...prev,
      customer: customerName,
      refNumber: refNumber
    }));
  };

  const handleSave = async () => {
    if (!loadData.customer || !loadData.dispatcher) {
      alert("Customer and Dispatcher are required!");
      return;
    }

    const mappedStops = stops.map((stop: StopItem) => ({
      sequence: stop.sequence,
      stopType: stop.type,
      locationName: stop.name || "",
      address1: stop.address || "",
      city: stop.city || "",
      state: stop.state || "",
      zipCode: stop.zip || "",
      dateFrom: stop.dateFrom || "",
      timeFrom: stop.timeFrom || "",
      dateTill: stop.dateTill || null,
      timeTill: stop.timeTill || null,
      contactName: stop.contactName || null,
      phone: stop.phone || null,
      email: stop.email || null,
      isStrict: stop.isStrict,
      notes: null
    }));

    const payload = {
      ...loadData,
      stops: mappedStops
    };

    try {
      const response = await fetch('http://127.0.0.1:8000/orders/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        alert(`Error: ${JSON.stringify(errData)}`);
        return;
      }
      const savedOrder = await response.json();
      alert(`Order ${savedOrder.orderNumber} saved!`);
      setMode('VIEW');

    } catch (error) {
      console.error(error);
      alert("Failed to save.");
    }
  };

  const handleAction = async (action: string) => {
    console.log("Action triggered:", action);

    switch (action) {
      case 'CREATE':
        setMode('CREATE');
        setLoadData({
          ...emptyOrder,
          orderNumber: 'NEW',
          status: 'AVAILABLE'
        });
        setStops([
          {
            id: 1, sequence: 1, type: 'PU', name: '', address: '', city: '', state: '', zip: '',
            contactName: '', phone: '', email: '', dateFrom: '', timeFrom: '', dateTill: '', timeTill: '',
            status: 'PENDING', miles: 0, isStrict: false, refs: [], comments: []
          },
          {
            id: 2, sequence: 2, type: 'DEL', name: '', address: '', city: '', state: '', zip: '',
            contactName: '', phone: '', email: '', dateFrom: '', timeFrom: '', dateTill: '', timeTill: '',
            status: 'PENDING', miles: 0, isStrict: false, refs: [], comments: []
          },
        ]);
        break;

      case 'SAVE':
        await handleSave();
        break;

      case 'EDIT':
      case 'UPDATE':
        setMode('EDIT');
        break;

      case 'SEARCH':
        setMode('SEARCH');
        setLoadData(prev => ({ ...prev, orderNumber: '', refNumber: '', customer: '' }));
        break;

      case 'DISCARD':
      case 'CANCEL':
        setMode('VIEW');
        break;

      case 'VOID':
        updateData('status', loadData.status === 'VOID' ? 'AVAILABLE' : 'VOID');
        break;

      default:
        console.warn(`Unknown action: ${action}`);
    }
  };

  return (
    <div className="flex h-screen bg-[#F4F5F7] font-sans text-[#172b4d] overflow-hidden select-none">
      <Sidebar />

      <div className="flex-1 flex flex-col relative p-2">
        <div className="flex-1 bg-white rounded-lg shadow-2xl border border-gray-300 flex flex-col overflow-hidden">

          <OrderToolbar mode={mode} status={loadData.status} onAction={handleAction} />

          <OrderHeader
            mode={mode}
            data={loadData}
            setData={updateData}
            onToggleHold={() => updateData('isHold', !loadData.isHold)}
            onOpenCustomer={() => {
              if (mode === 'CREATE' || mode === 'EDIT') {
                setCustomerModalOpen(true);
              }
            }}
            onOpenDispatch={() => {
              if (mode === 'CREATE' || mode === 'EDIT') {
                setDispatcherModalOpen(true);
              }
            }}
          />

          <div className="bg-white border-b border-gray-300 flex px-2 gap-1 pt-2 shrink-0">
            {[
              { id: 'stops', label: 'STOPS', icon: MapPin },
              { id: 'general', label: 'GENERAL', icon: Box },
              { id: 'ops', label: 'OPERATIONS', icon: Truck },
              { id: 'rating', label: 'RATING', icon: DollarSign },
              { id: 'history', label: 'HISTORY', icon: Clock },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-t-md font-bold text-[13px] uppercase tracking-wide transition-all relative top-[1px] ${activeTab === tab.id
                  ? 'bg-[#f4f5f7] border-t border-l border-r border-gray-300 text-[#0052cc] z-10'
                  : 'text-[#5e6c84] hover:text-[#172b4d] hover:bg-gray-50 border border-transparent'
                  }`}
              >
                <tab.icon size={16} strokeWidth={2.5} className={activeTab === tab.id ? 'text-[#0052cc]' : 'text-gray-400'} />
                {tab.label}
                {activeTab === tab.id && <div className="absolute top-0 left-0 w-full h-[3px] bg-[#0052cc] rounded-t-md"></div>}
              </button>
            ))}
          </div>

          <div className="flex-1 bg-white overflow-hidden flex flex-col">
            {activeTab === 'stops' ? (
              <StopsTab
                mode={mode}
                stops={stops}
                setStops={setStops}
              />
            ) :
              activeTab === 'general' ? (
                <GeneralTab
                  mode={mode}
                  data={loadData}
                  updateData={updateData}
                  onOpenEquipment={() => setEquipmentOpen(true)}
                  onOpenFreight={() => setFreightOpen(true)}
                />
              ) :
                activeTab === 'ops' ? <OperationsTab mode={mode} /> :
                  activeTab === 'rating' ? <RatingTab mode={mode} /> :
                    activeTab === 'history' ? <HistoryTab /> :
                      null}
          </div>

        </div>
      </div>

      <CustomerSelectModal
        isOpen={isCustomerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        onSelect={handleCustomerSelect}
      />
      <DispatcherSelectModal
        isOpen={isDispatcherModalOpen}
        onClose={() => setDispatcherModalOpen(false)}
        onSelect={handleDispatchSelect}
      />
      <EquipmentSelectModal
        isOpen={isEquipmentOpen}
        onClose={() => setEquipmentOpen(false)}
        onSelect={(val) => updateData('equipmentRequired', val)}
      />
      {<FreightSelectModal
        isOpen={isFreightOpen}
        onClose={() => setFreightOpen(false)}
        onSelect={(val) => updateData('freightType', val)}
      />
      }
    </div>
  );
}

export default App;