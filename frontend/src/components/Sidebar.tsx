import { Truck, Calendar, Settings, FileText, Database, Sun, Moon } from 'lucide-react';
import type { NavPage } from '../App';
import { useTheme } from '../utils/theme';

interface SidebarProps {
    activePage: NavPage;
    onNavigate: (page: NavPage) => void;
}

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
    const { resolved, toggleQuickTheme } = useTheme();

    const getButtonClass = (pageName: NavPage) => {
        const isActive = activePage === pageName;
        return `w-[76px] h-14 flex flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer mb-1.5 ${
            isActive
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 hover:shadow-sm'
        }`;
    };

    return (
        <div className="w-[88px] bg-slate-100 dark:bg-[#0f131a] flex flex-col items-center py-5 h-full border-r border-slate-300 dark:border-[#242b38] shrink-0 z-50 select-none">
            <div
                className="mb-7 p-2.5 bg-blue-600 text-white rounded-xl shadow-md"
                title="EuroTMS — Transport Management System"
            >
                <Truck size={24} strokeWidth={2.4} />
            </div>

            <nav className="flex-1 w-full flex flex-col items-center">
                <button
                    type="button"
                    onClick={() => onNavigate('ORDER_ENTRY')}
                    className={getButtonClass('ORDER_ENTRY')}
                    title="Order Entry"
                >
                    <FileText size={20} strokeWidth={2.2} />
                    Orders
                </button>

                <button
                    type="button"
                    onClick={() => onNavigate('DISPATCH_BOARD')}
                    className={getButtonClass('DISPATCH_BOARD')}
                    title="Order Planning & Dispatch Board"
                >
                    <Calendar size={20} strokeWidth={2.2} />
                    Dispatch
                </button>

                <button
                    type="button"
                    onClick={() => onNavigate('RESOURCES')}
                    className={getButtonClass('RESOURCES')}
                    title="Master Resources & Fleet"
                >
                    <Database size={20} strokeWidth={2.2} />
                    Resources
                </button>
            </nav>

            <div className="mt-auto flex flex-col gap-3 items-center">
                <button
                    type="button"
                    onClick={toggleQuickTheme}
                    title={resolved === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
                    className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-600 dark:text-amber-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                >
                    {resolved === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                    <span className="tms-sr-only">
                        {resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => onNavigate('SETTINGS')}
                    className={getButtonClass('SETTINGS')}
                    title="Settings"
                >
                    <Settings size={20} strokeWidth={2.2} />
                    Settings
                </button>

                <div
                    title="Logged in: Admin"
                    className="w-9 h-9 bg-blue-600 text-white text-xs font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-slate-700 shadow-sm"
                >
                    AD
                </div>
            </div>
        </div>
    );
}
