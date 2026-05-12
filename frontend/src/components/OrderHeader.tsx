import {
   AlertOctagon, User, Building2,
   Timer, Truck, CheckCircle2, Ban, XCircle, FileText, DollarSign,
   Calendar, UserPlus
} from 'lucide-react';

interface OrderHeaderProps {
   mode: string;
   data: any;
   setData: (field: string, value: any) => void;
   onToggleHold: () => void;
   onOpenCustomer?: () => void;
   onOpenDispatch?: () => void;
   isRefDuplicate?: boolean;
}

export function OrderHeader({ mode, data, setData, onToggleHold, onOpenCustomer, onOpenDispatch, isRefDuplicate }: OrderHeaderProps) {
   const isEditing = mode === 'EDIT' || mode === 'CREATE';
   const isSearchMode = mode === 'SEARCH';

   // --- STILURI ---
   const labelClass = "block text-[11px] text-[#5e6c84] font-bold uppercase tracking-wider mb-1";

   // Input base
   const baseInput = "h-9 px-2 border rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 outline-none transition-colors w-full";
   // Input normal (activ/inactiv)
   const inputClass = `${baseInput} border-gray-400 bg-white disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300`;
   // Input special pentru Search (alb in search, gri in rest)
   const searchInputClass = `${baseInput} ${isSearchMode ? 'bg-white border-gray-400' : 'bg-[#f0f2f5] border-gray-300 text-gray-700'}`;
   // Butoanele din interiorul input-urilor
   const innerBtnClass = "absolute right-1 top-1 bottom-1 aspect-square flex items-center justify-center bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 text-[#0052cc] transition-all cursor-pointer";
   // Hold Reason (Rosu daca e activ)
   const holdReasonClass = `${baseInput} ${data?.isHold ? 'border-red-500 bg-red-50 text-red-600 disabled:text-red-600 disabled:border-red-500 disabled:bg-red-50 font-bold' : 'border-gray-400 disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300'}`;

   // Helpers pentru icoane status
   const getStatusIcon = (status: string) => {
      if (!status) return null;
      switch (status) {
         case 'AVAILABLE': return <Timer size={14} />;
         case 'PREASSIGNED': return <Timer size={14} />;
         case 'IN PROGRESS': return <Truck size={14} />;
         case 'DELIVERED': return <CheckCircle2 size={14} />;
         case 'TONU': return <Truck size={14} />;
         case 'VOID': return <Ban size={14} />;
         default: return <Timer size={14} />;
      }
   };

   const getInvoiceIcon = (status: string) => {
      if (!status) return null;
      switch (status) {
         case 'UNBILLABLE': return <XCircle size={14} />;
         case 'PENDING': return <FileText size={14} />;
         case 'DRAFT': return <FileText size={14} />;
         case 'SENT': return <FileText size={14} />;
         case 'PARTIAL': return <DollarSign size={14} />;
         case 'INVOICED': return <FileText size={14} />;
         case 'PAID': return <DollarSign size={14} />;
         case 'OVERDUE': return <XCircle size={14} />;
         case 'CLAIM': return <AlertOctagon size={14} />;
         case 'REJECTED': return <Ban size={14} />;
         default: return <FileText size={14} />;
      }
   };

   return (
      <div className="bg-[#f4f5f7] border-b border-gray-300 px-6 py-5 shrink-0 z-10">
         <div className="flex gap-6 w-full">

            {/* 1. ORDER & REF */}
            <div className="flex-1 flex flex-col gap-4 border-r border-gray-300 pr-6">
               <div>
                  <label className={labelClass}>Order #</label>
                  <input
                     type="text"
                     // Daca e NEW (mod create), aratam gol vizual, dar pastram valoarea in spate
                     value={data?.orderNumber === 'NEW' ? '' : (data?.orderNumber || '')}
                     placeholder={data?.orderNumber === 'NEW' ? "" : ""}
                     readOnly={!isSearchMode}
                     onChange={(e) => setData('orderNumber', e.target.value)}
                     className={searchInputClass}
                  />
               </div>
               <div>
                  <label className={labelClass}>Customer Order (Ref)</label>
                  <div className="relative w-full">
                     <input
                        type="text"
                        value={data?.refNumber || ''}
                        onChange={(e) => setData('refNumber', e.target.value)}
                        // Activ in Edit, Create si Search
                        disabled={mode === 'VIEW'}
                        className={`${inputClass} ${isRefDuplicate ? 'border-red-500 bg-red-50 text-red-600' : ''}`}
                     />
                     {!!isRefDuplicate && <AlertOctagon size={16} className="absolute right-2 top-2.5 text-red-600 animate-pulse" />}
                  </div>
               </div>
            </div>

            {/* 2. DISPATCH & CUSTOMER */}
            <div className="flex-1 flex flex-col gap-4 border-r border-gray-300 pr-6">
               <div>
                  <label className={labelClass}>Dispatch</label>
                  <div className="relative w-full">
                     <input
                        type="text"
                        value={data?.dispatcher || ''}
                        readOnly={true} // Selectam doar prin modal
                        onClick={() => (isEditing || isSearchMode) && onOpenDispatch && onOpenDispatch()}
                        disabled={mode === 'VIEW'}
                        className={`${inputClass} pr-10 ${(isEditing || isSearchMode) ? 'cursor-pointer hover:bg-gray-50' : ''}`}
                        placeholder={(isEditing || isSearchMode) ? "Select dispatcher..." : ""}
                     />
                     <button
                        disabled={mode === 'VIEW'}
                        className={innerBtnClass}
                        onClick={() => onOpenDispatch && onOpenDispatch()}
                     ><User size={16} strokeWidth={2.5} />
                     </button>
                  </div>
               </div>

               <div>
                  <label className={labelClass}>Customer</label>
                  <div className="relative w-full">
                     <input
                        type="text"
                        value={data?.customer || ''}
                        readOnly={true}
                        onClick={() => (isEditing || isSearchMode) && onOpenCustomer && onOpenCustomer()}
                        disabled={mode === 'VIEW'}
                        className={`${inputClass} pr-10 ${(isEditing || isSearchMode) ? 'cursor-pointer hover:bg-gray-50' : ''}`}
                        placeholder={(isEditing || isSearchMode) ? "Select customer..." : ""}
                     />
                     <button
                        disabled={mode === 'VIEW'}
                        className={innerBtnClass}
                        onClick={() => onOpenCustomer && onOpenCustomer()}
                     >
                        <Building2 size={16} strokeWidth={2.5} />
                     </button>
                  </div>
               </div>
            </div>

            {/* 3. ADDED BY & DATE (COLOANA NOUA) */}
            <div className="flex-1 flex flex-col gap-4 border-r border-gray-300 pr-6">
               <div>
                  <label className={labelClass}>Added By</label>
                  <div className="relative">
                     {isSearchMode ? (
                        // In Search e dropdown/input
                        <input
                           type="text"
                           className={inputClass}
                           placeholder="Search user..."
                           value={data?.addedBy || ''}
                           onChange={(e) => setData('addedBy', e.target.value)}
                        />
                     ) : (
                        // In rest e read-only
                        <input
                           type="text"
                           className={searchInputClass}
                           value={data?.addedBy || ''}
                           readOnly
                        />
                     )}
                     {!isSearchMode && <UserPlus size={14} className="absolute right-2 top-2.5 text-gray-400" />}
                  </div>
               </div>
               <div>
                  <label className={labelClass}>Added At</label>
                  <div className="relative">
                     {isSearchMode ? (
                        // In Search e Data Picker
                        <input
                           type="datetime-local"
                           className={inputClass}
                           value={data?.addedAt || ''}
                           onChange={(e) => setData('addedAt', e.target.value)}
                        />
                     ) : (
                        // In rest e Text read-only
                        <input
                           type="text"
                           className={searchInputClass}
                           // Formatam frumos data daca exista, altfel gol
                           value={data?.addedAt ? data.addedAt.replace('T', ' ') : ''}
                           readOnly
                        />
                     )}
                     {!isSearchMode && <Calendar size={14} className="absolute right-2 top-2.5 text-gray-400" />}
                  </div>
               </div>
            </div>

            {/* 4. STATUSES */}
            <div className="flex-1 flex flex-col justify-between border-r border-gray-300 pr-6">
               <div>
                  <label className={labelClass}>Load Status</label>
                  {isSearchMode ? (
                     // DROPDOWN IN SEARCH
                     <select
                        className={inputClass}
                        value={data?.status || ''}
                        onChange={(e) => setData('status', e.target.value)}
                     >
                        <option value="">Any Status</option>
                        <option value="AVAILABLE">Available</option>
                        <option value="PREASSIGNED">Preassigned</option>
                        <option value="IN PROGRESS">In Progress</option>
                        <option value="DELIVERED">Delivered</option>
                        <option value="TONU">TONU</option>
                        <option value="VOID">Void</option>
                     </select>
                  ) : (
                     // BADGE IN REST
                     <div className={`h-9 px-3 max-w-[140px] flex items-center justify-center gap-2 text-sm font-bold rounded-[3px] border ${data?.status === 'VOID' ? 'bg-red-100 text-red-700 border-red-300' : 'bg-blue-50 text-[#0052cc] border-blue-300'}`}>
                        {getStatusIcon(data?.status)}
                        {data?.status || 'N/A'}
                     </div>
                  )}
               </div>
               <div>
                  <label className={labelClass}>Invoice Status</label>
                  {isSearchMode ? (
                     // DROPDOWN IN SEARCH
                     <select
                        className={inputClass}
                        value={data?.invoiceStatus || ''}
                        onChange={(e) => setData('invoiceStatus', e.target.value)}
                     >
                        <option value="">Any Status</option>
                        <option value="UNBILLABLE">Unbillable</option>
                        <option value="PENDING">Pending</option>
                        <option value="DRAFT">Draft</option>
                        <option value="SENT">Sent</option>
                        <option value="PARTIAL">Partial</option>
                        <option value="INVOICED">Invoiced</option>
                        <option value="PAID">Paid</option>
                        <option value="OVERDUE">Overdue</option>
                        <option value="CLAIM">Claim</option>
                        <option value="REJECTED">Rejected</option>
                     </select>
                  ) : (
                     // BADGE IN REST
                     <div className="h-9 px-3 max-w-[140px] flex items-center justify-center gap-2 text-xs font-bold text-gray-700 bg-white rounded-[3px] border border-gray-400">
                        {getInvoiceIcon(data?.invoiceStatus)}
                        {data?.invoiceStatus || 'N/A'}
                     </div>
                  )}
               </div>
            </div>

            {/* 5. HOLD & REASON */}
            <div className="flex-1 flex flex-col gap-4">
               <div className="flex gap-4">
                  <div className="flex-1">
                     <label className={`${labelClass} cursor-pointer`} onClick={() => isEditing && onToggleHold()}>Hold Status</label>
                     <div className="h-9 flex items-center">
                        <div className="flex items-center gap-2">
                           <div
                              className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors border ${data?.isHold ? 'bg-red-600 border-red-700' : 'bg-gray-300 border-gray-400'} ${!isEditing ? 'opacity-50 cursor-not-allowed' : ''}`}
                              onClick={() => isEditing && onToggleHold()}
                           >
                              <div className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 bg-white rounded-full shadow-sm transition-transform ${data?.isHold ? 'translate-x-5' : ''}`}></div>
                           </div>
                           <span className={`text-xs font-bold ${data?.isHold ? 'text-red-600' : 'text-gray-400'}`}>{data?.isHold ? 'ON' : 'OFF'}</span>
                        </div>
                     </div>
                  </div>

                  <div className="flex-1">
                     <label className={labelClass}>Hold By</label>
                     <input
                        type="text"
                        value={data?.isHold ? "Admin" : ""}
                        disabled={true}
                        className={inputClass}
                     />
                  </div>
               </div>

               <div>
                  <label className={labelClass}>Hold Reason</label>
                  <input
                     type="text"
                     value={data?.holdReason || ''}
                     onChange={(e) => setData('holdReason', e.target.value)}
                     disabled={!isEditing || !data?.isHold}
                     className={holdReasonClass}
                  />
               </div>
            </div>
         </div>
      </div>
   );
}