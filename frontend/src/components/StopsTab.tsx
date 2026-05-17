import { useState } from 'react';
import {
   Plus, ArrowUp, ArrowDown, Trash2, Split,
   Search, Phone, Mail, X
} from 'lucide-react';
import { LocationSearchModal } from './modals/LocationSearchModal';

// --- DEFINITII DE TIPURI ---
interface Reference { id: number; type: string; value: string; units: string; }
interface Comment { id: number; type: string; text: string; }

interface StopItem {
   id: number;
   sequence: number;
   type: any;
   name: string;
   address: string;
   address2: string;
   city: string;
   state: string;
   zip: string;
   splitPairId?: number;
   contactName: string;
   phone: string;
   email: string;
   dateFrom: string;
   timeFrom: string;
   dateTill: string;
   timeTill: string;
   status: 'PENDING' | 'DONE';
   miles: number;
   isStrict: boolean;
   refs: Reference[];
   comments: Comment[];
   notes?: string;
}

// Props pe care le primim din App.tsx
interface StopsTabProps {
   mode: string;
   stops: StopItem[];               // <--- LISTA DE OPRIRI DIN PARENTE
   setStops: (stops: StopItem[]) => void; // <--- FUNCTIA DE MODIFICARE DIN PARENTE
}

export function StopsTab({ mode, stops, setStops }: StopsTabProps) {
   const isEditing = mode !== 'VIEW';

   // State local doar pentru UI (ce stop este selectat, daca e deschis modalul)
   const [selectedId, setSelectedId] = useState<number>(stops[0]?.id || 1);
   const [isLocModalOpen, setLocModalOpen] = useState(false);

   // Determinam stop-ul curent pe baza ID-ului selectat
   // Folosim un fallback la stops[0] sau un obiect gol ca sa nu crape daca stergem tot
   const currentStop = stops.find(s => s.id === selectedId) || stops[0];

   // --- FUNCTIA UNIVERSALA DE UPDATE ---
   // Aceasta functie trimite modificarile inapoi in App.tsx
   const updateField = (field: keyof StopItem, value: any) => {
      const newStops = stops.map(s =>
         s.id === currentStop.id ? { ...s, [field]: value } : s
      );
      setStops(newStops);
   };

   const processDateShortcut = (input: string): string => {
      const today = new Date();
      const regex = /^t(?:([+-])(\d+))?$/i;
      const match = input.toLowerCase().trim().match(regex);

      if (!match) return input; // Dacă nu e shortcut, returnăm ce a scris userul

      const operation = match[1]; // + sau -
      const days = match[2] ? parseInt(match[2]) : 0;
      const targetDate = new Date(today);

      if (operation === '+') targetDate.setDate(today.getDate() + days);
      else if (operation === '-') targetDate.setDate(today.getDate() - days);

      const d = String(targetDate.getDate()).padStart(2, '0');
      const m = String(targetDate.getMonth() + 1).padStart(2, '0');
      const y = String(targetDate.getFullYear()).slice(-2);

      return `${d}/${m}/${y}`;
   };

   // --- LOGICA MODAL LOCATIE ---
   const handleLocationSelect = (loc: any) => {
      // Cand alegem o locatie, actualizam mai multe campuri deodata
      const newStops = stops.map(s => s.id === currentStop.id ? {
         ...s,
         name: loc.name,
         address: loc.address,
         city: loc.city,
         state: loc.state,
         zip: loc.zip_code
      } : s);
      setStops(newStops);
   };

   // --- LOGICA HELPERS (Strict, Delete) ---
   const toggleStrict = () => {
      updateField('isStrict', !currentStop.isStrict);
   };

   const handleDeleteStop = () => {
      if (stops.length <= 2) {
         alert("Cannot delete stop. Minimum 2 stops required.");
         return;
      }
      const pairId = currentStop.splitPairId;
      const filtered = stops.filter((s) => {
         if (s.id === currentStop.id) return false;
         if (pairId != null && s.splitPairId === pairId) return false;
         return true;
      });
      const seq = resequenceStops(filtered);
      setStops(seq);
      setSelectedId(seq[0]?.id ?? selectedId);
   };

   const makeEmptyStop = (sequence: number, type: string, splitPairId?: number): StopItem => ({
      id: Date.now() + Math.floor(Math.random() * 1000),
      sequence,
      type,
      name: '',
      address: '',
      address2: '',
      city: '',
      state: '',
      zip: '',
      splitPairId,
      contactName: '',
      phone: '',
      email: '',
      dateFrom: '',
      timeFrom: '',
      dateTill: '',
      timeTill: '',
      status: 'PENDING',
      miles: 0,
      isStrict: false,
      refs: [],
      comments: [],
      notes: '',
   });

   const resequenceStops = (items: StopItem[]) =>
      items.map((stop, idx) => ({ ...stop, sequence: idx + 1 }));

   const handleAddBelow = () => {
      const idx = stops.findIndex(s => s.id === currentStop.id);
      if (idx < 0) return;
      const inserted = makeEmptyStop(idx + 2, 'DEL');
      const next = resequenceStops([...stops.slice(0, idx + 1), inserted, ...stops.slice(idx + 1)]);
      setStops(next);
      setSelectedId(inserted.id);
   };

   const handleAddAbove = () => {
      const idx = stops.findIndex(s => s.id === currentStop.id);
      if (idx < 0) return;
      const inserted = makeEmptyStop(idx + 1, 'PU');
      const next = resequenceStops([...stops.slice(0, idx), inserted, ...stops.slice(idx)]);
      setStops(next);
      setSelectedId(inserted.id);
   };

   const handleMove = (direction: 'up' | 'down') => {
      const idx = stops.findIndex(s => s.id === currentStop.id);
      if (idx < 0) return;
      if (direction === 'up' && idx === 0) return;
      if (direction === 'down' && idx === stops.length - 1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      const next = [...stops];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      setStops(resequenceStops(next));
   };

   const handleSplitLoad = () => {
      const idx = stops.findIndex(s => s.id === currentStop.id);
      if (idx < 0) return;
      const pairId = Date.now();
      const splitPu = makeEmptyStop(idx + 1, 'SPLIT-PU', pairId);
      const splitDrop = makeEmptyStop(idx + 2, 'SPLIT-DROP', pairId);
      const next = resequenceStops([
         ...stops.slice(0, idx + 1),
         splitPu,
         splitDrop,
         ...stops.slice(idx + 1),
      ]);
      setStops(next);
      setSelectedId(splitPu.id);
   };

   // --- LOGICA REFS & COMMENTS (Tabelele mici) ---
   // Aici lucram cu array-uri imbricate, deci logica e putin mai complexa

   const addRef = () => {
      const newRef = { id: Math.random(), type: '', value: '', units: '' };
      updateField('refs', [...(currentStop.refs || []), newRef]);
   };

   const deleteRef = (refId: number) => {
      updateField('refs', currentStop.refs.filter(r => r.id !== refId));
   };

   const updateRefField = (refId: number, field: keyof Reference, val: string) => {
      const newRefs = currentStop.refs.map(r => r.id === refId ? { ...r, [field]: val } : r);
      updateField('refs', newRefs);
   };

   const addComment = () => {
      const newComm = { id: Math.random(), type: 'Driver Note', text: '' };
      updateField('comments', [...(currentStop.comments || []), newComm]);
   };

   const deleteComment = (commId: number) => {
      updateField('comments', currentStop.comments.filter(c => c.id !== commId));
   };

   const updateCommentField = (commId: number, field: keyof Comment, val: string) => {
      const newComms = currentStop.comments.map(c => c.id === commId ? { ...c, [field]: val } : c);
      updateField('comments', newComms);
   };

   // --- STILURI CSS ---
   const labelClass = "block text-[11px] text-[#5e6c84] font-bold uppercase tracking-wider mb-1";
   const inputClass = "h-9 px-2 border border-gray-400 bg-white rounded-[3px] text-sm font-bold text-[#172b4d] focus:border-[#0052cc] focus:ring-1 focus:ring-blue-200 outline-none disabled:bg-[#f0f2f5] disabled:text-gray-700 disabled:border-gray-300 transition-colors w-full";
   const toolBtnBase = "flex items-center justify-center gap-1.5 py-1.5 px-1 text-[11px] font-bold border rounded shadow-sm transition-all cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed";
   const addTableBtn = "flex items-center gap-1 px-2 py-1 bg-white border border-gray-400 rounded text-[10px] font-bold text-[#0052cc] hover:bg-blue-50 transition-all disabled:opacity-50 disabled:bg-gray-100";
   const strictInputClass = `${inputClass} ${currentStop?.isStrict ? 'border-red-500 bg-red-50 disabled:border-red-500 disabled:bg-red-50 disabled:text-red-700' : ''}`;

   // Daca cumva nu avem niciun stop (caz extrem), afisam un mesaj
   if (!currentStop) return <div className="p-4 text-red-500">No stop selected or available.</div>;

   return (
      <div className="flex h-full border-t border-gray-300">

         {/* --- LISTA DIN STANGA --- */}
         <div className="w-[450px] border-r border-gray-300 bg-[#f4f5f7] flex flex-col shrink-0">
            <div className="bg-[#f4f5f7] border-b border-gray-300 px-4 py-3 shrink-0">
               <h2 className="text-base font-bold text-[#172b4d] flex items-center gap-2">All stops</h2>
            </div>

            <div className="p-3 border-b border-gray-300 bg-white grid grid-cols-3 gap-2 shadow-sm z-10">
               <div className="flex flex-col gap-2">
                  <button disabled={!isEditing} onClick={handleAddAbove} className={`${toolBtnBase} bg-green-50 text-green-700 border-green-200 hover:bg-green-100`}><Plus size={14} strokeWidth={3} className="rotate-180" /> Add Above</button>
                  <button disabled={!isEditing} onClick={handleAddBelow} className={`${toolBtnBase} bg-green-50 text-green-700 border-green-200 hover:bg-green-100`}><Plus size={14} strokeWidth={3} /> Add Below</button>
               </div>
               <div className="flex flex-col gap-2">
                  <button disabled={!isEditing} onClick={() => handleMove('up')} className={`${toolBtnBase} bg-blue-50 text-[#0052cc] border-blue-200 hover:bg-blue-100`}><ArrowUp size={14} strokeWidth={2.5} /> Move Up</button>
                  <button disabled={!isEditing} onClick={() => handleMove('down')} className={`${toolBtnBase} bg-blue-50 text-[#0052cc] border-blue-200 hover:bg-blue-100`}><ArrowDown size={14} strokeWidth={2.5} /> Move Down</button>
               </div>
               <div className="flex flex-col gap-2">
                  <button disabled={!isEditing} onClick={handleSplitLoad} className={`${toolBtnBase} bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100`}><Split size={14} strokeWidth={2.5} /> Split Load</button>
                  <button disabled={!isEditing} onClick={handleDeleteStop} className={`${toolBtnBase} bg-red-50 text-red-600 border-red-200 hover:bg-red-100`}><Trash2 size={14} strokeWidth={2.5} /> Delete</button>
               </div>
            </div>

            <div className="overflow-y-auto p-3 space-y-3 flex-1">
               {stops.map((stop) => (
                  <div
                     key={stop.id}
                     onClick={() => setSelectedId(stop.id)}
                     className={`relative p-3 rounded border cursor-pointer transition-all ${selectedId === stop.id ? 'bg-white border-[#0052cc] ring-1 ring-[#0052cc] shadow-md' : 'bg-white border-gray-300 hover:border-gray-400 hover:shadow-sm'}`}
                  >
                     <div className="flex justify-between">
                        <div className="flex flex-col gap-1 overflow-hidden">
                           <div className="flex items-center gap-2 mb-1">
                              <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded text-white ${String(stop.type).includes('PU') ? 'bg-green-600' : String(stop.type).includes('DEL') || String(stop.type).includes('DROP') ? 'bg-red-600' : 'bg-gray-600'}`}>{stop.type} #{stop.sequence}</span>
                              <span className={`text-[10px] font-bold px-1.5 rounded border uppercase ${stop.status === 'DONE' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>{stop.status}</span>
                           </div>
                           <div className="font-bold text-[#172b4d] text-sm truncate" title={stop.name}>{stop.name}</div>
                           <div className="text-xs text-gray-600 font-medium truncate">{stop.address}</div>
                           <div className="text-xs text-gray-600 font-medium truncate">{stop.city}, {stop.state} {stop.zip}</div>
                        </div>

                        <div className="flex flex-col justify-between items-end text-right min-w-[80px]">
                           <div className="flex flex-col gap-0.5">
                              <div className="text-xs font-normal text-[#172b4d]">{stop.dateFrom} {stop.timeFrom}</div>
                              <div className="text-xs font-normal text-gray-500">{stop.dateTill} {stop.timeTill}</div>
                           </div>
                           <div className="mt-2 text-[11px] font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                              {stop.miles > 0 ? `${stop.miles} mi` : 'Start'}
                           </div>
                        </div>
                     </div>
                     <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l ${String(stop.type).includes('PU') ? 'bg-green-600' : String(stop.type).includes('DEL') || String(stop.type).includes('DROP') ? 'bg-red-600' : 'bg-gray-600'}`}></div>
                  </div>
               ))}
            </div>
         </div>

         {/* --- ZONA DE DETALII (DREAPTA) --- */}
         <div className="flex-1 bg-white overflow-y-auto flex flex-col relative">
            <div className="sticky top-0 bg-[#f4f5f7] border-b border-gray-300 px-6 h-12 flex justify-between items-center shrink-0 z-20">
               <h2 className="text-base font-bold text-[#172b4d] flex items-center gap-2">
                  <span className={`text-white text-xs px-1.5 py-0.5 rounded ${String(currentStop.type).includes('PU') ? 'bg-green-600' : String(currentStop.type).includes('DEL') || String(currentStop.type).includes('DROP') ? 'bg-red-600' : 'bg-gray-600'}`}>{currentStop.type}</span>
                  Stop #{currentStop.sequence} Details
               </h2>
               <div className="flex items-center gap-2">
                  {isEditing && <span className="text-xs font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded border border-orange-200 animate-pulse">EDITING</span>}
               </div>
            </div>

            <div className="p-6 flex-1 overflow-y-auto space-y-6">

               <div className="grid grid-cols-2 gap-8">

                  {/* RAND 1: Type & Search */}
                  <div className="flex gap-4">
                     <div className="w-[150px]">
                        <label className={labelClass}>Type</label>
                        <select
                           disabled={!isEditing}
                           className={inputClass}
                           value={currentStop.type}
                           onChange={(e) => updateField('type', e.target.value)}
                        >
                           <option value="PU">Pickup</option>
                           <option value="DEL">Delivery</option>
                           <option value="SPLIT-PU">Split Pickup</option>
                           <option value="SPLIT-DROP">Split Drop</option>
                        </select>
                     </div>
                     <div className="flex-1">
                        <label className={labelClass}>&nbsp;</label>
                        <button
                           disabled={!isEditing}
                           onClick={() => setLocModalOpen(true)} // Deschidem modalul
                           className="h-9 px-4 flex items-center gap-2 bg-white border border-gray-400 rounded text-sm font-bold text-[#172b4d] hover:bg-blue-50 hover:border-[#0052cc] transition-all disabled:opacity-50 disabled:bg-gray-50 w-full justify-center"
                        >
                           <Search size={16} strokeWidth={2.5} /> Search Location
                        </button>
                     </div>
                  </div>

                  {/* RAND 1: Strict Checkbox */}
                  <div>
                     <label className={`${labelClass} cursor-pointer`} onClick={() => isEditing && toggleStrict()}>Strict Appt</label>
                     <div className="h-9 flex items-center">
                        <div className="flex items-center gap-3">
                           <div
                              className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors border ${currentStop.isStrict ? 'bg-red-600 border-red-700' : 'bg-gray-300 border-gray-400'} ${!isEditing ? 'opacity-50 cursor-not-allowed' : ''}`}
                              onClick={() => isEditing && toggleStrict()}
                           >
                              <div className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 bg-white rounded-full shadow-sm transition-transform ${currentStop.isStrict ? 'translate-x-5' : ''}`}></div>
                           </div>
                           <span className={`text-xs font-bold ${currentStop.isStrict ? 'text-red-600' : 'text-gray-400'}`}>{currentStop.isStrict ? 'ON' : 'OFF'}</span>
                        </div>
                     </div>
                  </div>

                  {/* RAND 2: Location Name */}
                  <div>
                     <label className={labelClass}>Location Name</label>
                     <input
                        disabled={!isEditing}
                        type="text"
                        className={inputClass}
                        value={currentStop.name}
                        onChange={(e) => updateField('name', e.target.value)}
                     />
                  </div>

                  {/* RAND 2: Schedule (Date/Time) */}
                  <div>
                     <label className={labelClass}>Scheduled Between</label>
                     <div className="flex gap-4">
                        <div className="flex-1 flex gap-1">
                           <input
                              type="text"
                              className={strictInputClass}
                              placeholder="dd/mm/yy"
                              value={currentStop.dateFrom}
                              onChange={(e) => updateField('dateFrom', e.target.value)}
                              // Aici aplicăm scurtătura când userul termină de scris
                              onBlur={(e) => {
                                 const processed = processDateShortcut(e.target.value);
                                 updateField('dateFrom', processed);
                              }}
                           />
                           <input
                              disabled={!isEditing}
                              type="text"
                              className={`${strictInputClass} w-20`}
                              placeholder="Time"
                              value={currentStop.timeFrom}
                              onChange={(e) => updateField('timeFrom', e.target.value)}
                           />
                        </div>
                        <div className="flex items-center text-gray-400 font-bold">-</div>
                        <div className="flex-1 flex gap-1">
                           <input
                              disabled={!isEditing}
                              type="text"
                              className={strictInputClass}
                              placeholder="Date"
                              value={currentStop.dateTill}
                              onChange={(e) => updateField('dateTill', e.target.value)}
                           />
                           <input
                              disabled={!isEditing}
                              type="text"
                              className={`${strictInputClass} w-20`}
                              placeholder="Time"
                              value={currentStop.timeTill}
                              onChange={(e) => updateField('timeTill', e.target.value)}
                           />
                        </div>
                     </div>
                  </div>

                  {/* RAND 3: Address 1 */}
                  <div>
                     <label className={labelClass}>Address 1</label>
                     <input
                        disabled={!isEditing}
                        type="text"
                        className={inputClass}
                        value={currentStop.address}
                        onChange={(e) => updateField('address', e.target.value)}
                     />
                  </div>

                  {/* RAND 3: Contact Name */}
                  <div>
                     <label className={labelClass}>Contact Name</label>
                     <input
                        disabled={!isEditing}
                        type="text"
                        className={inputClass}
                        value={currentStop.contactName}
                        onChange={(e) => updateField('contactName', e.target.value)}
                     />
                  </div>

                  {/* RAND 4: Address 2 */}
                  <div>
                     <label className={labelClass}>Address 2</label>
                     <input
                        disabled={!isEditing}
                        type="text"
                        className={inputClass}
                        placeholder="Building/Dock..."
                        value={currentStop.address2 || ''}
                        onChange={(e) => updateField('address2', e.target.value)}
                     />
                  </div>

                  {/* RAND 4: Phone & Email */}
                  <div className="flex gap-4">
                     <div className="flex-1">
                        <label className={labelClass}>Phone</label>
                        <div className="relative">
                           <input
                              disabled={!isEditing}
                              type="text"
                              className={`${inputClass} pr-8`}
                              value={currentStop.phone}
                              onChange={(e) => updateField('phone', e.target.value)}
                           />
                           <Phone size={14} className="absolute right-2 top-2.5 text-gray-400" />
                        </div>
                     </div>
                     <div className="flex-1">
                        <label className={labelClass}>Email</label>
                        <div className="relative">
                           <input
                              disabled={!isEditing}
                              type="text"
                              className={`${inputClass} pr-8`}
                              placeholder="email@example.com"
                              value={currentStop.email}
                              onChange={(e) => updateField('email', e.target.value)}
                           />
                           <Mail size={14} className="absolute right-2 top-2.5 text-gray-400" />
                        </div>
                     </div>
                  </div>

                  {/* RAND 5: City/State/Zip (Read Only) */}
                  <div className="grid grid-cols-3 gap-2">
                     <div className="col-span-1">
                        <label className={labelClass}>City</label>
                        <input disabled={!isEditing} type="text" className={inputClass} value={currentStop.city} onChange={(e) => updateField('city', e.target.value)} />
                     </div>
                     <div className="col-span-1">
                        <label className={labelClass}>State</label>
                        <input disabled={!isEditing} type="text" className={inputClass} value={currentStop.state} onChange={(e) => updateField('state', e.target.value)} />
                     </div>
                     <div className="col-span-1">
                        <label className={labelClass}>Zip</label>
                        <input disabled={!isEditing} type="text" className={inputClass} value={currentStop.zip} onChange={(e) => updateField('zip', e.target.value)} />
                     </div>
                  </div>

               </div>

               {/* --- TABELE JOS: REFS & COMMENTS --- */}
               <div className="grid grid-cols-2 gap-8 pt-6 border-t border-gray-300">
                  {/* REFERENCES SECTION */}
                  <div>
                     <div className="flex justify-between items-center mb-2">
                        <label className={labelClass}>References & Freight</label>
                        <button disabled={!isEditing} onClick={addRef} className={addTableBtn}><Plus size={12} strokeWidth={3} /> Add Ref</button>
                     </div>
                     <div className="border border-gray-400 rounded overflow-hidden">
                        <table className="w-full text-xs">
                           <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                              <tr>
                                 <th className="px-2 py-1.5 text-left border-r border-gray-300">Type</th>
                                 <th className="px-2 py-1.5 text-left border-r border-gray-300">Value</th>
                                 <th className="px-2 py-1.5 text-left border-r border-gray-300">Units</th>
                                 <th className="w-8"></th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-gray-200 bg-white">
                              {currentStop.refs && currentStop.refs.map(r => (
                                 <tr key={r.id}>
                                    <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 font-medium text-gray-800" value={r.type} onChange={(e) => updateRefField(r.id, 'type', e.target.value)} /></td>
                                    <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 font-bold text-gray-800" value={r.value} onChange={(e) => updateRefField(r.id, 'value', e.target.value)} /></td>
                                    <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 text-gray-800" value={r.units} onChange={(e) => updateRefField(r.id, 'units', e.target.value)} /></td>
                                    <td className="p-0 text-center"><button disabled={!isEditing} onClick={() => deleteRef(r.id)} className="text-gray-400 hover:text-red-600 disabled:opacity-0 p-1"><X size={14} /></button></td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </div>

                  {/* COMMENTS SECTION */}
                  <div>
                     <div className="flex justify-between items-center mb-2">
                        <label className={labelClass}>Comments / Instructions</label>
                        <button disabled={!isEditing} onClick={addComment} className={addTableBtn}><Plus size={12} strokeWidth={3} /> Add Comment</button>
                     </div>
                     <div className="border border-gray-400 rounded overflow-hidden">
                        <table className="w-full text-xs">
                           <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
                              <tr><th className="px-2 py-1.5 text-left border-r border-gray-300 w-24">Type</th><th className="px-2 py-1.5 text-left">Note</th><th className="w-8"></th></tr>
                           </thead>
                           <tbody className="divide-y divide-gray-200 bg-white">
                              {currentStop.comments && currentStop.comments.map(c => (
                                 <tr key={c.id}>
                                    <td className="p-0 border-r border-gray-200">
                                       <select disabled={!isEditing} className="w-full px-1 py-1.5 border-none bg-transparent focus:ring-0 font-medium text-gray-800 text-[11px]" value={c.type} onChange={(e) => updateCommentField(c.id, 'type', e.target.value)}>
                                          <option>Internal</option>
                                          <option>Driver Note</option>
                                          <option>Billing</option>
                                          <option>Customer</option>
                                          <option>Other</option>
                                       </select>
                                    </td>
                                    <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 text-gray-800" value={c.text} onChange={(e) => updateCommentField(c.id, 'text', e.target.value)} /></td>
                                    <td className="p-0 text-center"><button disabled={!isEditing} onClick={() => deleteComment(c.id)} className="text-gray-400 hover:text-red-600 disabled:opacity-0 p-1"><X size={14} /></button></td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* COMPONENTA MODAL */}
         <LocationSearchModal
            isOpen={isLocModalOpen}
            onClose={() => setLocModalOpen(false)}
            onSelect={handleLocationSelect}
         />
      </div>
   );
}