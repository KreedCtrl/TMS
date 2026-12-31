import { useEffect, useRef, useState } from 'react';
import {
    ChevronLeft, ChevronRight, Search, List,
    AlertTriangle, Save, Ban, Plus,
    RotateCcw, Play, FileText, MoreHorizontal, CheckCircle2,
    Copy, Printer, History,
} from 'lucide-react';

interface OrderToolbarProps {
    mode: 'VIEW' | 'CREATE' | 'EDIT' | 'SEARCH';
    status: string;
    hasOrderLoaded: boolean;
    searchHasResults: boolean;
    currentPositionLabel?: string;
    openProblemsCount?: number;
    onAction: (action: string) => void;
}

export function OrderToolbar({
    mode,
    status,
    hasOrderLoaded,
    searchHasResults,
    currentPositionLabel,
    openProblemsCount = 0,
    onAction,
}: OrderToolbarProps) {
    const isView = mode === 'VIEW';
    const isNavDisabled = mode !== 'VIEW' || !searchHasResults;
    const isVoidDisabled = mode !== 'EDIT';
    const [otherOpen, setOtherOpen] = useState(false);
    const otherRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const close = (e: MouseEvent) => {
            if (otherRef.current && !otherRef.current.contains(e.target as Node)) setOtherOpen(false);
        };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, []);

    const btnBase =
        'flex items-center justify-center gap-2 min-w-[112px] h-9 px-3.5 border rounded-md text-xs font-bold shadow-sm transition-all whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed';

    const createBtn = `${btnBase} bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700`;
    const updateBtn = `${btnBase} bg-blue-600 text-white border-blue-700 hover:bg-blue-700`;
    const searchBtn = `${btnBase} bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700 hover:bg-indigo-100`;

    const saveBtn = `${btnBase} bg-blue-600 border-blue-700 text-white hover:bg-blue-700`;
    const discardBtn = `${btnBase} bg-white border-red-300 text-red-600 hover:bg-red-50`;

    const secBtnClass = `${btnBase} min-w-[90px] bg-white border-gray-300 text-slate-800 hover:bg-gray-50`;

    return (
        <div className="bg-white border-b border-gray-300 h-14 flex items-center px-5 justify-between shrink-0 z-20 shadow-sm">
            <div className="flex items-center gap-2.5">
                {isView ? (
                    <button type="button" onClick={() => onAction('CREATE')} className={createBtn}>
                        <Plus size={16} strokeWidth={2.5} /> New Order
                    </button>
                ) : (
                    <button type="button" onClick={() => onAction('SAVE')} className={saveBtn}>
                        {mode === 'SEARCH' ? <Play size={15} fill="white" /> : <Save size={15} />}
                        {mode === 'SEARCH' ? 'Execute Search' : 'Save Order'}
                    </button>
                )}

                {isView ? (
                    <button
                        type="button"
                        disabled={!hasOrderLoaded}
                        onClick={() => onAction('UPDATE')}
                        className={updateBtn}
                    >
                        <FileText size={15} strokeWidth={2.5} /> Edit Order
                    </button>
                ) : (
                    <button type="button" onClick={() => onAction('DISCARD')} className={discardBtn}>
                        <RotateCcw size={15} /> Discard
                    </button>
                )}

                <button disabled={!isView} type="button" onClick={() => onAction('SEARCH')} className={searchBtn}>
                    <Search size={15} strokeWidth={2.5} /> Search
                </button>

                <div className="h-7 w-px bg-gray-300 mx-1" />

                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => onAction('PREV')}
                        disabled={isNavDisabled}
                        className="h-9 w-9 flex items-center justify-center bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Previous search result"
                    >
                        <ChevronLeft size={18} />
                    </button>
                    {currentPositionLabel && (
                        <span className="text-xs font-bold text-gray-500 px-1.5 select-none">{currentPositionLabel}</span>
                    )}
                    <button
                        type="button"
                        onClick={() => onAction('NEXT')}
                        disabled={isNavDisabled}
                        className="h-9 w-9 flex items-center justify-center bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        title="Next search result"
                    >
                        <ChevronRight size={18} />
                    </button>

                    <button
                        type="button"
                        disabled={!searchHasResults}
                        onClick={() => onAction('LIST')}
                        className={secBtnClass}
                    >
                        <List size={15} /> Results List
                    </button>

                    <div className="relative" ref={otherRef}>
                        <button
                            type="button"
                            disabled={!isView || !hasOrderLoaded}
                            onClick={() => setOtherOpen((o) => !o)}
                            className={secBtnClass}
                        >
                            Actions <MoreHorizontal size={15} />
                        </button>
                        {otherOpen && (
                            <div className="absolute left-0 top-full mt-1 w-56 bg-white dark:bg-slate-900 border border-gray-300 rounded-md shadow-lg py-1 z-50">
                                <button
                                    type="button"
                                    className="w-full text-left px-3.5 py-2 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                                    onClick={() => {
                                        setOtherOpen(false);
                                        onAction('PRINT_CMR');
                                    }}
                                >
                                    <Printer size={14} className="text-blue-600" /> Print CMR Waybill
                                </button>
                                <button
                                    type="button"
                                    className="w-full text-left px-3.5 py-2 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                                    onClick={() => {
                                        setOtherOpen(false);
                                        onAction('COPY_ORDER');
                                    }}
                                >
                                    <Copy size={14} className="text-emerald-600" /> Duplicate Order
                                </button>
                                <button
                                    type="button"
                                    className="w-full text-left px-3.5 py-2 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                                    onClick={() => {
                                        setOtherOpen(false);
                                        onAction('AUDIT_TRAIL');
                                    }}
                                >
                                    <History size={14} className="text-indigo-600" /> View Audit Trail
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <button
                    type="button"
                    disabled={!hasOrderLoaded}
                    onClick={() => onAction('PROBLEMS')}
                    className={`${btnBase} ${
                        openProblemsCount > 0
                            ? 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-100'
                    }`}
                >
                    <AlertTriangle size={15} />
                    Problems {openProblemsCount > 0 ? `(${openProblemsCount})` : ''}
                </button>

                <div className="h-7 w-px bg-gray-300" />

                <button
                    type="button"
                    onClick={() => onAction('VOID')}
                    disabled={isVoidDisabled}
                    className={`${btnBase} w-[148px] ${
                        status === 'VOID'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-500'
                            : 'bg-white text-red-600 border-red-300 hover:bg-red-50'
                    }`}
                >
                    {status === 'VOID' ? <CheckCircle2 size={16} /> : <Ban size={16} />}
                    {status === 'VOID' ? 'Restore Order' : 'Void Order'}
                </button>
            </div>
        </div>
    );
}
