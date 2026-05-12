# TASKS AND OBSERVATIONS (Order Entry 2.0 Beta)

## Shipped in this beta

- **Toolbar**: Create / Save / Discard / Search / Execute, result pagination, **List** modal with summary grid, **Other** menu (TONU, Copy Order, Print BOL, Audit Trail placeholders), Problems/OS&D placeholders, Void toggle in Edit.
- **Header**: Load statuses including **PREASSIGNED** and **TONU**, expanded **invoice status** search values, ref duplicate warning (API check), hold rules, Added By/At.
- **Stops**: Add above/below, move, split pair with **linked delete**, Address 2, editable city/state/zip, stop refs/comments types, persistence via `stopMeta` → `extra_json`.
- **General**: Freight + hazmat + high value, equipment, **temperature block** only when reefer-like freight/equipment, general refs (typed dropdowns) + order notes — persisted in `general_meta`.
- **Rating**: Rate method / units / linehaul tied to header `rate`, `rateUnits`, `billTo`, `revision`; charge/expense grids stubbed with clear “Beta” messaging.
- **API**: Search supports `*` wildcards, `ref_number`, `invoice_status`; orders include `invoice_status`, `added_by`, `added_at`, `rate_units`, `general_meta`; stops include `extra_json`. SQLite **auto-migration** adds new columns on startup.

## Suggested verification checklist

- [ ] Create new order (ref + customer + dispatcher + 2 stops PU/DEL) → Save → reload.
- [ ] Edit order → change General refs → Save → reload shows same refs.
- [ ] Split load → delete one split stop → both split rows removed.
- [ ] Search with `*` patterns (e.g. `000*`) and open result from List modal.
- [ ] Duplicate ref warning appears when another order uses the same ref.

## Future work (prioritized)

1. **Problems / OS&D**: Real tables + APIs; wire toolbar buttons to modals and highlight when rows exist.
2. **Other menu**: Implement TONU workflow, copy order deep clone (assets, charges), BOL PDF, audit trail from `order_logs`.
3. **Rating**: Persist extra charges & expenses; add/edit modals; carrier/driver pay section from `OrderEntryStructure.txt`.
4. **Search**: Server-side filters for Added By / Added At; multi-select statuses; composite filters (“PREASSIGNED OR IN PROGRESS”).
5. **Order # rules**: Optional prefixes, reservation, gap-safe numbering (not only `count+1`).
6. **Migrations**: Replace SQLite `ALTER` bootstrap with Alembic for non-SQLite deployments.
7. **Auth**: Stamp `added_by` / `hold_by` from real user session instead of `"Admin"`.
8. **Stops**: Miles from routing API; stop-level status (PENDING/DONE) persistence; validate intermediate stop types beyond PU/DEL/SPLIT.
9. **General**: Units column behavior for refs; export general_meta to reporting.
10. **UX**: Toast system instead of `alert`; inline field errors; unsaved-change guard.

## Notes

- First DB open after upgrade runs lightweight SQLite column adds; if anything fails, delete `tms.db` and re-seed for a clean dev DB.
- `rateQtyUnit` is UI-only until the API stores it (optional follow-up).
