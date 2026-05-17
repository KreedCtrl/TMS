import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { OrderEntry } from './pages/OrderEntry';
import { Resources } from './pages/Resources'; 
import { DispatchBoard } from './pages/DispatchBoard';

function App() {
  const [activePage, setActivePage] = useState('ORDER_ENTRY');
  const [targetOrderId, setTargetOrderId] = useState<number | null>(null);

  const handleNavigate = (page: string, orderId: number | null = null) => {
    setActivePage(page);
    setTargetOrderId(orderId);
  };

  return (
    <div className="flex h-screen w-screen bg-gray-100 overflow-hidden font-sans text-[#172b4d]">
      <Sidebar activePage={activePage} onNavigate={(p) => handleNavigate(p)} />

      <div className="flex-1 flex flex-col overflow-hidden">
        {activePage === 'ORDER_ENTRY' && (
            <OrderEntry 
                targetOrderId={targetOrderId} 
                onClearTarget={() => setTargetOrderId(null)} 
            />
        )}
        {activePage === 'RESOURCES' && <Resources />} 
        {activePage === 'DispatchBoard' && (
            <DispatchBoard 
                onOpenOrder={(id) => handleNavigate('ORDER_ENTRY', id)} 
            />
        )}
      </div>
    </div>
  );
}

export default App;