import {
  ChevronLeft, ChevronRight, Search, List,
  AlertTriangle, Flame, Save, Ban, Plus,
  RotateCcw, Play, FileText, MoreHorizontal, CheckCircle2
} from 'lucide-react';

interface OrderToolbarProps {
  mode: 'VIEW' | 'CREATE' | 'EDIT' | 'SEARCH';
  status: string;
  onAction: (action: string) => void;
}

export function OrderToolbar({ mode, status, onAction }: OrderToolbarProps) {
  const isView = mode === 'VIEW';
  // Navigatia e dezactivata daca NU suntem in View
  const isNavDisabled = mode !== 'VIEW';
  // Void e dezactivat daca NU suntem in Edit (deci trebuie sa dai Update intai)
  const isVoidDisabled = mode !== 'EDIT';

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
          <button onClick={() => onAction('CREATE')} className={createBtn}>
            <Plus size={16} strokeWidth={2.5} /> Create
          </button>
        ) : (
          <button onClick={() => onAction('SAVE')} className={saveBtn}>
            {mode === 'SEARCH' ? <Play size={16} fill="white" /> : <Save size={16} />}
            {mode === 'SEARCH' ? 'EXECUTE' : 'SAVE'}
          </button>
        )}

        {isView ? (
          <button onClick={() => onAction('UPDATE')} className={updateBtn}>
            <FileText size={16} strokeWidth={2.5} /> Update
          </button>
        ) : (
          <button onClick={() => onAction('DISCARD')} className={discardBtn}>
            <RotateCcw size={16} /> Discard
          </button>
        )}

        <button disabled={!isView} onClick={() => onAction('SEARCH')} className={searchBtn}>
          <Search size={16} strokeWidth={2.5} /> Search
        </button>

        <div className="h-8 w-px bg-gray-300 mx-2"></div>

        <div className="flex items-center gap-2">
          <button onClick={() => onAction('PREV')} disabled={isNavDisabled} className="p-2 bg-white border border-gray-400 rounded hover:bg-gray-50 text-secondary disabled:opacity-50 disabled:bg-gray-100 disabled:cursor-not-allowed">
            <ChevronLeft size={20} />
          </button>
          <button onClick={() => onAction('NEXT')} disabled={isNavDisabled} className="p-2 bg-white border border-gray-400 rounded hover:bg-gray-50 text-secondary disabled:opacity-50 disabled:bg-gray-100 disabled:cursor-not-allowed">
            <ChevronRight size={20} />
          </button>

          <button disabled={isNavDisabled} className={secBtnClass}>
            <List size={16} /> List
          </button>

          <button disabled={isNavDisabled} className={secBtnClass}>
            Other <MoreHorizontal size={16} className="ml-1" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className={`${flagBtnClass} bg-[#FFF7D6] text-[#B54708] border-[#FDE68A] hover:brightness-95`}>
          <AlertTriangle size={16} /> Problems
        </button>

        <button className={`${flagBtnClass} bg-red-50 text-[#de350b] border-red-200 hover:bg-red-100`}>
          <Flame size={16} /> OS&D
        </button>

        <div className="h-8 w-px bg-gray-300 mx-1"></div>

        <button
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