# TMS — Transportation Management System

Aplicație full-stack de tip **Transportation Management System (Dispatch, Order Entry & Fleet Operations)**, pregătită modular pentru extinderea cu **RBAC**, **Geolocație** și **Management Documentar**.

## Tehnologii Utilizate
* **Frontend:** React 19, TypeScript, Tailwind CSS, Vite, Lucide React.
* **Backend:** Python 3.11+, FastAPI (arhitectură modulară `app/core`, `app/models`, `app/schemas`, `app/services`, `app/routers`), SQLAlchemy 2.0, Pydantic v2.
* **Persistență:** SQLite (`WAL` mode + `PRAGMA foreign_keys = ON` implicit) — compatibil direct cu PostgreSQL prin `DATABASE_URL`.
* **Containerizare:** Docker & Docker Compose (FastAPI + Nginx reverse-proxy SPA).

---

## Mod 1: Rulare în Docker (Recomandat pentru Demo / Prezentare)

Pornește întregul stack (cu populare automată a bazei de date la prima pornire):
```powershell
.\power-on.ps1 -Docker
# sau direct:
docker compose up -d --build
```
* ** Interfață Web (Nginx SPA):** `http://localhost:3000`
* ** API & Swagger Docs:** `http://localhost:8000/docs`

Oprire containere:
```powershell
.\power-off.ps1 -Docker
```

---

## Mod 2: Rulare Locală pentru Dezvoltare (Hot-Reload)

### Pornire rapidă (ambele servicii):
```powershell
.\power-on.ps1
```
Oprire servicii locale:
```powershell
.\power-off.ps1
```

### Pornire manuală pe componente:
1. **Backend (`FastAPI`):**
   ```powershell
   cd backend
   python seed.py
   python -m uvicorn main:app --reload --port 8000
   ```
2. **Frontend (`Vite`):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   * **Frontend Dev:** `http://localhost:5173`
   * **Swagger Docs:** `http://127.0.0.1:8000/docs`

---

## Teste backend

```powershell
cd backend
pip install fastapi "uvicorn[standard]" sqlalchemy pydantic python-dotenv pytest httpx
python -m pytest
```
Testele folosesc o bază de date temporară și nu ating `tms.db`.
