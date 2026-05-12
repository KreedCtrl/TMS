import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft, ChevronRight, Search, List,
  AlertTriangle, Flame, Save, Ban, Plus,
  RotateCcw, Play, FileText, MoreHorizontal, CheckCircle2,
  Copy, Printer, History, Truck,
} from 'lucide-react';

interface OrderToolbarProps {
  mode: 'VIEW' | 'CREATE' | 'EDIT' | 'SEARCH';
  status: string;
  hasOrderLoaded: boolean;
  searchHasResults: boolean;
  onAction: (action: string) => void;
}

export function OrderToolbar({ mode, status, hasOrderLoaded, searchHasResults, onAction }: OrderToolbarProps) {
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

  const btnBase = "flex items-center justify-center gap-2 min-w-[110px] px-3 py-2 border rounded text-sm font-bold shadow-sm transition-all whitespace-nowrap disabled:opacity-50 disabled:bg-gray-100 disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400";

  const createBtn = `${btnBase} bg-green-50 text-green-700 border-green-200 hover:bg-green-100`;
  const updateBtn = `${btnBase} bg-blue-50 text-[#0052cc] border-blue-200 hover:bg-blue-100`;
  const searchBtn = `${btnBase} bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100`;

  const saveBtn = `${btnBase} bg-[#0052cc] border-[#0052cc] text-white hover:bg-blue-700`;
  const discardBtn = `${btnBase} bg-white border-red-200 text-red-600 hover:bg-red-50`;

  const secBtnClass = `${btnBase} bg-white border-gray-400 text-[#172b4d] hover:bg-gray-50 font-medium px-5`;
  const flagBtnClass = `${btnBase} px-5 border font-bold transition-all`;

  return (
    <div className="bg-white border-b border-gray-300 h-16 flex items-center px-4 justify-between shrink-0 z-20 shadow-sm">
      <div className="flex items-center gap-3">
        {isView ? (
          <button type="button" onClick={() => onAction('CREATE')} className={createBtn}>
            <Plus size={16} strokeWidth={2.5} /> Create
          </button>
        ) : (
          <button type="button" onClick={() => onAction('SAVE')} className={saveBtn}>
            {mode === 'SEARCH' ? <Play size={16} fill="white" /> : <Save size={16} />}
            {mode === 'SEARCH' ? 'EXECUTE' : 'SAVE'}
          </button>
        )}

        {isView ? (
          <button type="button" onClick={() => onAction('UPDATE')} className={updateBtn}>
            <FileText size={16} strokeWidth={2.5} /> Update
          </button>
        ) : (
          <button type="button" onClick={() => onAction('DISCARD')} className={discardBtn}>
            <RotateCcw size={16} /> Discard
          </button>
        )}

        <button disabled={!isView} type="button" onClick={() => onAction('SEARCH')} className={searchBtn}>
          <Search size={16} strokeWidth={2.5} /> Search
        </button>

        <div className="h-8 w-px bg-gray-300 mx-2"></div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => onAction('PREV')} disabled={isNavDisabled} className="p-2 bg-white border border-gray-400 rounded hover:bg-gray-50 text-secondary disabled:opacity-50 disabled:bg-gray-100 disabled:cursor-not-allowed">
            <ChevronLeft size={20} />
          </button>
          <button type="button" onClick={() => onAction('NEXT')} disabled={isNavDisabled} className="p-2 bg-white border border-gray-400 rounded hover:bg-gray-50 text-secondary disabled:opacity-50 disabled:bg-gray-100 disabled:cursor-not-allowed">
            <ChevronRight size={20} />
          </button>

          <button type="button" disabled={!searchHasResults} onClick={() => onAction('LIST')} className={secBtnClass}>
            <List size={16} /> List
          </button>

          <div className="relative" ref={otherRef}>
            <button
              type="button"
              disabled={!isView}
              onClick={() => setOtherOpen((o) => !o)}
              className={secBtnClass}
            >
              Other <MoreHorizontal size={16} className="ml-1" />
            </button>
            {otherOpen && (
              <div className="absolute left-0 top-full mt-1 w-56 bg-white border border-gray-300 rounded shadow-lg py-1 z-50">
                <button type="button" className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-gray-50 flex items-center gap-2" onClick={() => { setOtherOpen(false); alert('Beta: TONU workflow not implemented yet.'); }}>
                  <Truck size={14} /> TONU
                </button>
                <button type="button" className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-gray-50 flex items-center gap-2" onClick={() => { setOtherOpen(false); onAction('COPY_ORDER'); }}>
                  <Copy size={14} /> Copy Order
                </button>
                <button type="button" className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-gray-50 flex items-center gap-2" onClick={() => { setOtherOpen(false); alert('Beta: print BOL not implemented yet.'); }}>
                  <Printer size={14} /> Print BOL
                </button>
                <button type="button" className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-gray-50 flex items-center gap-2" onClick={() => { setOtherOpen(false); alert('Beta: audit trail not implemented yet.'); }}>
                  <History size={14} /> Audit Trail
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          disabled={!hasOrderLoaded}
          onClick={() => onAction('PROBLEMS')}
          className={`${flagBtnClass} bg-[#FFF7D6] text-[#B54708] border-[#FDE68A] hover:brightness-95 disabled:opacity-50`}
        >
          <AlertTriangle size={16} /> Problems
        </button>

        <button
          type="button"
          disabled={!hasOrderLoaded}
          onClick={() => onAction('OSD')}
          className={`${flagBtnClass} bg-red-50 text-[#de350b] border-red-200 hover:bg-red-100 disabled:opacity-50`}
        >
          <Flame size={16} /> OS&D
        </button>

        <div className="h-8 w-px bg-gray-300 mx-1"></div>

        <button
          type="button"
          onClick={() => onAction('VOID')}
          disabled={isVoidDisabled}
          className={`flex items-center justify-center gap-2 px-4 py-2 border rounded text-sm font-bold shadow-sm whitespace-nowrap transition-all w-[160px] ${status === 'VOID' ? 'bg-green-50 text-green-700 border-green-600' : 'bg-white text-red-600 border-red-200 hover:bg-red-50 disabled:bg-gray-50 disabled:text-gray-400 disabled:border-gray-200 disabled:hover:bg-gray-50'}`}
        >
          {status === 'VOID' ? <CheckCircle2 size={18} /> : <Ban size={18} />}
          {status === 'VOID' ? 'Available Order' : 'Void Order'}
        </button>
      </div>
    </div>
  );
}
