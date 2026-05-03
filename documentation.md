# Documentație Arhitectură TMS

Acest document descrie structura aplicației și funcționalitatea fiecărui modul principal din secțiunea **Order Entry**.

## 1. Arhitectura Stării (State Management)
Toate datele unei comenzi (Order) sunt stocate centralizat în `src/pages/OrderEntry.tsx`.
Acest fișier gestionează `headerData` (datele generale) și `stops` (lista de opriri). Aceste date sunt trimise ca `props` către componentele copil (Tabs, Header, Toolbar).
Nicio componentă copil nu salvează date local; ele doar trimit înapoi acțiuni prin funcții precum `updateData(field, value)`.

## 2. Componente și Câmpuri (Fields)

### A. OrderToolbar
Bara de acțiuni superioară. 
* **Rol:** Controlează modul aplicației (`CREATE`, `EDIT`, `VIEW`, `SEARCH`) și declanșează salvarea (`SAVE`) sau anularea (`DISCARD`).

### B. OrderHeader
Conține informațiile critice de identificare ale comenzii.
* **Order #:** Generat automat de sistem (ex: ORD-2026-1001).
* **Customer Order (Ref):** Numărul de referință al clientului (Editabil). Poate declanșa avertisment de duplicat.
* **Dispatch:** Utilizatorul intern care gestionează comanda (Selectat din Modal).
* **Customer:** Clientul care plătește/comandă (Selectat din Modal).
* **Added By / Added At:** Completate automat de sistem (Admin + Data curentă). Modificabile doar în modul `SEARCH` pentru filtrare.
* **Load Status:** Statusul operațional (`AVAILABLE`, `IN PROGRESS`, `DELIVERED`, `VOID`).
* **Invoice Status:** Statusul financiar (`UNBILLABLE`, `PENDING`, `INVOICED`, `PAID`).
* **Hold Status & Reason:** Flag pentru blocarea comenzii. Necesită motiv text dacă este activat.

### C. StopsTab (Traseul)
Gestionează locațiile fizice de preluare și livrare. O comandă necesită minim 2 opriri (1 PU, 1 DEL).
* **Type:** Pickup (PU) sau Delivery (DEL).
* **Location:** (Selectată prin Modal) Completează automat: `Name`, `Address`, `City`, `State`, `Zip`.
* **Date/Time (From - Till):** Fereastra de timp programată pentru sosire.
* **Contact Info:** Nume, Telefon, Email la locația respectivă.
* **Strict Appt:** Checkbox dacă programarea este fixă.
* **References & Comments:** Tabele secundare pentru numere de Pickup/Delivery specifice acelei locații și instrucțiuni pentru șofer.

### D. GeneralTab (Marfa și Echipamentul)
Informații logistice despre ce se transportă și cum.
* **Freight Type:** Tipul mărfii (General, Refrigerated, Hazmat etc.) - (Modal).
* **Equipment Required:** Tipul de camion/remorcă (53' Van, Reefer etc.) - (Modal).
* **Weight / Pallets / Cases:** Dimensiunile și greutatea mărfii.
* **HAZMAT / High Value:** Bife pentru atenționări speciale.
* **Temperature Control:** Dacă este selectat Reefer, se completează Min Temp, Max Temp și Precool (în °C sau °F).

### E. Modale (Căutare)
Folosite pentru a asigura integritatea datelor (utilizatorul nu tastează, ci selectează din baza de date).
* `CustomerSelectModal`: Preia `/customers/`.
* `DispatcherSelectModal`: Preia `/dispatchers/`.
* `FreightSelectModal` & `EquipmentSelectModal`: Preiau nomenclatoarele din DB.