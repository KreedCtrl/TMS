import { useState, useEffect } from 'react';
import { Search, MapPin } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { api } from '../../services/api';

interface LocationSearchModalProps {
   isOpen: boolean;
   onClose: () => void;
   onSelect: (loc: any) => void;
}

export function LocationSearchModal({ isOpen, onClose, onSelect }: LocationSearchModalProps) {
   const [searchTerm, setSearchTerm] = useState('');
   const [locations, setLocations] = useState<any[]>([]);

   useEffect(() => {
      if (isOpen) {
         api.getLocations()
            .then(data => {
               const activeOnly = data.filter((l: any) => l.status !== 'INACTIVE');
               setLocations(activeOnly);
            });
      }
   }, [isOpen]);

   const filtered = locations.filter(l =>
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.city.toLowerCase().includes(searchTerm.toLowerCase())
   );

   return (
      <Modal isOpen={isOpen} onClose={onClose} title="Search Location" size="lg">
         <div className="flex flex-col h-[500px]">
            <div className="p-4 bg-white border-b border-gray-200">
               <div className="flex gap-2">
                  <div className="relative flex-1">
                     <input
                        type="text"
                        placeholder="Enter facility name or city..."
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded shadow-sm focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                     />
                     <Search size={18} className="absolute left-3 top-2.5 text-gray-400" />
                  </div>
               </div>
            </div>
            <div className="flex-1 overflow-y-auto bg-gray-50 p-2 space-y-2">
               {filtered.map((loc) => (
                  <div
                     key={loc.id}
                     onClick={() => { onSelect(loc); onClose(); }}
                     className="bg-white p-3 rounded border border-gray-200 hover:border-blue-400 hover:shadow-md cursor-pointer transition-all flex gap-3 group"
                  >
                     <div className="mt-1"><MapPin size={20} className="text-red-500 group-hover:scale-110 transition-transform" /></div>
                     <div>
                        <div className="font-bold text-[#172b4d] text-sm group-hover:text-blue-700">{loc.name}</div>
                        <div className="text-sm text-gray-600">{loc.address}</div>
                        <div className="text-xs text-gray-500 font-medium mt-1 flex items-center gap-1">
                           {loc.city}, {loc.state} {loc.zip_code} <span className="text-gray-300">|</span> USA
                        </div>
                     </div>
                  </div>
               ))}
            </div>
         </div>
      </Modal>
   );
}