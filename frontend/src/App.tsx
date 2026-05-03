import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { OrderEntry } from './pages/OrderEntry';

function App() {
  const [activePage, setActivePage] = useState('ORDER_ENTRY');

  return (
    <div className="flex h-screen w-screen bg-gray-100 overflow-hidden font-sans text-[#172b4d]">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />

      <div className="flex-1 flex flex-col overflow-hidden">
        {activePage === 'ORDER_ENTRY' && <OrderEntry />}
      </div>
    </div>
  );
}

export default App;