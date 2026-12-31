import { Sun, Moon, Monitor, RotateCcw, Globe, Shield, MapPin, FileText, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useTheme, type ThemeChoice } from '../utils/theme';

export function SettingsPage() {
    const { choice, systemTheme, setChoice } = useTheme();
    const [resetNotice, setResetNotice] = useState('');

    const handleResetLayouts = () => {
        try {
            localStorage.removeItem('tms_grid_orders_eu_v1');
            localStorage.removeItem('tms_grid_fleet_eu_v1');
            setResetNotice('Column widths and order for Dispatch Board have been reset to defaults.');
            setTimeout(() => setResetNotice(''), 3500);
        } catch {
            // ignore
        }
    };

    const themeOptions: { value: ThemeChoice; label: string; desc: string; icon: typeof Sun }[] = [
        {
            value: 'system',
            label: `System (${systemTheme === 'dark' ? 'Currently Dark' : 'Currently Light'})`,
            desc: 'Automatically follows your operating system color scheme preference.',
            icon: Monitor,
        },
        {
            value: 'light',
            label: 'Light Theme',
            desc: 'High-contrast daylight slate palette optimized for office monitors.',
            icon: Sun,
        },
        {
            value: 'dark',
            label: 'Dark Theme',
            desc: 'Low-glare dark slate palette designed for night-shift dispatchers.',
            icon: Moon,
        },
    ];

    return (
        <div className="flex-1 overflow-y-auto p-8 bg-gray-100 dark:bg-slate-950">
            <div className="max-w-4xl mx-auto space-y-6">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">System Settings</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Configure visual theme, workspace table preferences, and European TMS regional defaults.
                    </p>
                </div>

                {/* 1. Appearance / Theme */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 shadow-sm">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-4">
                        Appearance &amp; Color Scheme
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {themeOptions.map((opt) => {
                            const Icon = opt.icon;
                            const active = choice === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setChoice(opt.value)}
                                    className={`text-left p-4 rounded-lg border-2 transition-all flex flex-col gap-2 ${
                                        active
                                            ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30 dark:border-blue-500'
                                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div
                                            className={`p-2 rounded-md ${
                                                active
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                            }`}
                                        >
                                            <Icon size={18} />
                                        </div>
                                        {active && <CheckCircle2 size={18} className="text-blue-600 dark:text-blue-400" />}
                                    </div>
                                    <div className="font-bold text-sm text-slate-900 dark:text-slate-100">{opt.label}</div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{opt.desc}</div>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* 2. European Standards Overview */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <Globe size={18} className="text-blue-600" />
                        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                            European Freight Profile (Active)
                        </h2>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                        <div className="p-3 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <div className="text-slate-500 uppercase font-bold text-[10px]">Primary Currency</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">EUR (€)</div>
                        </div>
                        <div className="p-3 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <div className="text-slate-500 uppercase font-bold text-[10px]">Distance &amp; Weight</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">km / kg / EUR Pal / LDM</div>
                        </div>
                        <div className="p-3 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <div className="text-slate-500 uppercase font-bold text-[10px]">Temperature &amp; Date</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">°C · dd/mm/yy HH:mm</div>
                        </div>
                        <div className="p-3 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <div className="text-slate-500 uppercase font-bold text-[10px]">Transport Waybill</div>
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">CMR Convention</div>
                        </div>
                    </div>
                </section>

                {/* 3. Data Grid Layout Preferences */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 shadow-sm flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                            Order Planning Grid Preferences
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Restore default column widths and column positions for Orders and Power Units tables.
                        </p>
                        {resetNotice && (
                            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-2">{resetNotice}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={handleResetLayouts}
                        className="px-4 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-2"
                    >
                        <RotateCcw size={14} /> Reset Column Layouts
                    </button>
                </section>

                {/* 4. Upcoming Thesis Modules Roadmap */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 shadow-sm">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-3">
                        Upcoming Module Configurations (Next Stages)
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="p-3.5 rounded border border-dashed border-slate-300 dark:border-slate-700 flex gap-3">
                            <Shield size={18} className="text-indigo-500 shrink-0 mt-0.5" />
                            <div>
                                <div className="font-bold text-slate-800 dark:text-slate-200">RBAC &amp; Users</div>
                                <div className="text-slate-500 mt-0.5">Role permissions (Admin, Dispatcher, Billing, Driver).</div>
                            </div>
                        </div>
                        <div className="p-3.5 rounded border border-dashed border-slate-300 dark:border-slate-700 flex gap-3">
                            <MapPin size={18} className="text-emerald-500 shrink-0 mt-0.5" />
                            <div>
                                <div className="font-bold text-slate-800 dark:text-slate-200">Geolocation &amp; Routing</div>
                                <div className="text-slate-500 mt-0.5">OSRM routing engine, live GPS map, geofence radius.</div>
                            </div>
                        </div>
                        <div className="p-3.5 rounded border border-dashed border-slate-300 dark:border-slate-700 flex gap-3">
                            <FileText size={18} className="text-amber-500 shrink-0 mt-0.5" />
                            <div>
                                <div className="font-bold text-slate-800 dark:text-slate-200">Document Management</div>
                                <div className="text-slate-500 mt-0.5">CMR, POD &amp; Invoice storage, verification rules.</div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
