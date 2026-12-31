import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { OrderEntry } from './pages/OrderEntry';
import { Resources } from './pages/Resources';
import { DispatchBoard } from './pages/DispatchBoard';
import { SettingsPage } from './pages/SettingsPage';
import { FeedbackHost } from './components/ui/FeedbackHost';
import { clearErrors } from './utils/feedback';
import { ThemeProvider } from './utils/theme';

export type NavPage = 'ORDER_ENTRY' | 'DISPATCH_BOARD' | 'RESOURCES' | 'SETTINGS';

function App() {
    const [activePage, setActivePage] = useState<NavPage>('ORDER_ENTRY');
    const [targetOrderId, setTargetOrderId] = useState<number | null>(null);

    const handleNavigate = (page: NavPage, orderId: number | null = null) => {
        clearErrors();
        setActivePage(page);
        setTargetOrderId(orderId);
    };

    return (
        <ThemeProvider>
            <div className="flex h-screen w-screen bg-slate-100 dark:bg-slate-950 overflow-hidden font-sans text-slate-900 dark:text-slate-100">
                <Sidebar activePage={activePage} onNavigate={(p) => handleNavigate(p)} />

                <div className="flex-1 flex flex-col overflow-hidden">
                    {activePage === 'ORDER_ENTRY' && (
                        <OrderEntry
                            targetOrderId={targetOrderId}
                            onClearTarget={() => setTargetOrderId(null)}
                        />
                    )}
                    {activePage === 'RESOURCES' && <Resources />}
                    {activePage === 'DISPATCH_BOARD' && (
                        <DispatchBoard
                            onOpenOrder={(id) => handleNavigate('ORDER_ENTRY', id)}
                        />
                    )}
                    {activePage === 'SETTINGS' && <SettingsPage />}
                </div>
            </div>
            <FeedbackHost />
        </ThemeProvider>
    );
}

export default App;
