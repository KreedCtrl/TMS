import { useState } from 'react';
import {
   FileText, Search, Download,
   PlusCircle, Edit3, Truck, DollarSign, Trash2, AlertCircle
} from 'lucide-react';

type ActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'FINANCE' | 'OPS' | 'SYSTEM';

interface HistoryItem {
   id: number;
   user: string;
   userRole: string;
   actionType: ActionType;
   title: string;
   details: string;
   timestamp: string;
}

export function HistoryTab() {

   const [history] = useState<HistoryItem[]>([
      {
         id: 1, user: 'Admin', userRole: 'Dispatcher',
         actionType: 'UPDATE',
         title: 'Updated Stop #2 Schedule',
         details: 'Changed from 01/16/26 10:00 to 01/16/26 14:00 (Strict)',
         timestamp: 'Jan 20, 2026 14:35'
      },
      {
         id: 2, user: 'Admin', userRole: 'Dispatcher',
         actionType: 'OPS',
         title: 'Unassigned Asset',
         details: 'Unassigned Driver Frank Gordon from Load',
         timestamp: 'Jan 20, 2026 14:30'
      },
      {
         id: 3, user: 'System', userRole: 'Automation',
         actionType: 'SYSTEM',
         title: 'MacroPoint Update',
         details: 'Truck 147 arrived at pickup location (Geofence)',
         timestamp: 'Jan 20, 2026 12:15'
      },
      {
         id: 4, user: 'Harvey Specter', userRole: 'Admin',
         actionType: 'FINANCE',
         title: 'Updated Primary Revenue',
         details: 'Rate changed from $1400.00 to $1500.00',
         timestamp: 'Jan 20, 2026 09:45'
      },
      {
         id: 5, user: 'Admin', userRole: 'Dispatcher',
         actionType: 'OPS',
         title: 'Preassigned Asset',
         details: 'Assigned Truck 147 / Trailer 1005',
         timestamp: 'Jan 19, 2026 16:20'
      },
      {
         id: 6, user: 'Admin', userRole: 'Dispatcher',
         actionType: 'CREATE',
         title: 'Order Created',
         details: 'Initial order creation from Customer Portal',
         timestamp: 'Jan 19, 2026 08:30'
      },
   ]);

   const getActionStyle = (type: ActionType) => {
      switch (type) {
         case 'CREATE': return { icon: PlusCircle, bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' };
         case 'UPDATE': return { icon: Edit3, bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' };
         case 'DELETE': return { icon: Trash2, bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' };
         case 'FINANCE': return { icon: DollarSign, bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' };
         case 'OPS': return { icon: Truck, bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' };
         case 'SYSTEM': return { icon: AlertCircle, bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' };
         default: return { icon: FileText, bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200' };
      }
   };

   return (
      <div className="flex h-full flex-col bg-white">

         <div className="bg-[#f4f5f7] border-b border-gray-300 p-4 shrink-0 flex justify-between items-center">

            <div className="flex items-center gap-4">
               <h2 className="text-base font-bold text-[#172b4d]">Activity History</h2>

               <div className="relative">
                  <input
                     type="text"
                     placeholder="Search log..."
                     className="pl-8 pr-3 py-1.5 text-sm border border-gray-400 rounded bg-white w-64 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                  <Search size={14} className="absolute left-2.5 top-2 text-gray-400" />
               </div>

               <div className="flex bg-white rounded border border-gray-300 p-0.5">
                  <button className="px-3 py-1 text-xs font-bold text-white bg-[#0052cc] rounded-sm shadow-sm">All</button>
                  <button className="px-3 py-1 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-sm">Financial</button>
                  <button className="px-3 py-1 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-sm">Operations</button>
               </div>
            </div>

            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-400 rounded text-sm font-bold text-[#172b4d] hover:bg-gray-50 shadow-sm transition-all">
               <Download size={16} /> Export Audit Log
            </button>
         </div>

         <div className="flex-1 overflow-y-auto p-6 bg-white">
            <div className="max-w-4xl mx-auto relative">

               <div className="absolute left-6 top-4 bottom-4 w-px bg-gray-200"></div>

               <div className="flex flex-col gap-6">
                  {history.map((item) => {
                     const style = getActionStyle(item.actionType);
                     const Icon = style.icon;

                     return (
                        <div key={item.id} className="relative flex gap-6 group">

                           <div className={`relative z-10 w-12 h-12 rounded-full border-4 border-white flex items-center justify-center shrink-0 shadow-sm ${style.bg} ${style.text}`}>
                              <Icon size={20} strokeWidth={2.5} />
                           </div>

                           <div className="flex-1 bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md hover:border-blue-300 transition-all">
                              <div className="flex justify-between items-start mb-1">
                                 <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${style.bg} ${style.text} ${style.border}`}>
                                       {item.actionType}
                                    </span>
                                    <h3 className="text-sm font-bold text-[#172b4d]">{item.title}</h3>
                                 </div>
                                 <span className="text-xs font-mono font-medium text-gray-400">{item.timestamp}</span>
                              </div>

                              <p className="text-sm text-gray-600 mb-3 pl-1 border-l-2 border-gray-100">
                                 {item.details}
                              </p>

                              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                                 <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-600">
                                    {item.user.charAt(0)}{item.user.split(' ')[1]?.charAt(0)}
                                 </div>
                                 <div className="flex flex-col leading-none">
                                    <span className="text-xs font-bold text-gray-700">{item.user}</span>
                                    <span className="text-[10px] text-gray-400">{item.userRole}</span>
                                 </div>
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>

            </div>
         </div>

      </div>
   );
}