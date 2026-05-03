# TMS - Transportation Management System

Un sistem modern de tip Dispatch & Order Entry pentru managementul logisticii și al transportului de mărfuri. Construit pentru a fi rapid, eficient și scalabil.

## 🛠 Tehnologii Folosite
* **Frontend:** React, TypeScript, Tailwind CSS, Vite.
* **Backend:** Python, FastAPI, SQLAlchemy, SQLite (tms.db).
* **Arhitectură:** REST API.

## 🚀 Cum să pornești proiectul

### 0. Power On (Frontend + Backend)
Din root (`TMS`) poți porni ambele servicii:
\`\`\`bash
.\power-on.ps1
\`\`\`
Pentru oprire:
\`\`\`bash
.\power-off.ps1
\`\`\`

### 1. Pornire Backend (FastAPI)
Deschide un terminal în folderul `backend`:
\`\`\`bash
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -e .
python seed.py
python -m uvicorn main:app --reload
\`\`\`
*API-ul va rula pe: `http://127.0.0.1:8000/docs`*

### 2. Pornire Frontend (React)
Deschide un alt terminal în folderul `frontend`:
\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`
*Aplicația va rula pe: `http://localhost:5173`*

### 3. Config `.env`
Copiază `.env.example` în `.env` la root și ajustează valorile dacă este nevoie.