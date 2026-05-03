import { Truck, Calendar, Settings, FileText, Map, PieChart } from 'lucide-react';

// 1. Definim ce date primeste Sidebar-ul
interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

// 2. Adaugam props in functie
export function Sidebar({ activePage, onNavigate }: SidebarProps) {

  // Helper pentru stilul butoanelor (Activ vs Inactiv)
  const getButtonClass = (pageName: string) => {
    const isActive = activePage === pageName;
    return `w-12 h-12 flex items-center justify-center rounded-xl transition-all cursor-pointer mb-3 ${isActive
        ? 'bg-[#0052cc] text-white shadow-lg shadow-blue-900/20' // Stil Activ
        : 'text-[#6B778C] hover:bg-white hover:text-[#0052cc] hover:shadow-sm' // Stil Inactiv
      }`;
  };

  return (
    <div className="w-[72px] bg-[#F4F5F7] flex flex-col items-center py-6 h-full border-r border-gray-300 shrink-0 z-50">

      {/* LOGO */}
      <div className="mb-8 p-2.5 bg-blue-100 rounded-xl text-[#0052cc] shadow-sm">
        <Truck size={24} strokeWidth={2.5} />
      </div>

      {/* NAVIGATIE */}
      <nav className="flex-1 w-full flex flex-col items-center">

        {/* Buton ORDER ENTRY */}
        <button
          onClick={() => onNavigate('ORDER_ENTRY')}
          className={getButtonClass('ORDER_ENTRY')}
          title="Order Entry"
        >
          <FileText size={22} strokeWidth={2.5} />
        </button>

        {/* Buton FLEET (Exemplu pentru viitor) */}
        <button
          onClick={() => onNavigate('FLEET')}
          className={getButtonClass('FLEET')}
          title="Fleet Map"
        >
          <Map size={22} strokeWidth={2.5} />
        </button>

        {/* Buton PLANNING (Exemplu) */}
        <button
          onClick={() => onNavigate('PLANNING')}
          className={getButtonClass('PLANNING')}
          title="Planning Board"
        >
          <Calendar size={22} strokeWidth={2.5} />
        </button>

        <button className={getButtonClass('DASHBOARD')} onClick={() => onNavigate('DASHBOARD')}>
          <PieChart size={22} strokeWidth={2.5} />
        </button>

      </nav>

      {/* BOTTOM ACTION */}
      <div className="mt-auto flex flex-col gap-4 items-center mb-2">
        <button className="text-[#6B778C] hover:text-[#172b4d] transition-colors">
          <Settings size={24} />
        </button>
        <div className="w-9 h-9 bg-gray-300 rounded-full border-2 border-white shadow-sm"></div>
      </div>
    </div>
  );
}