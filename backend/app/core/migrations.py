from sqlalchemy import inspect, text
from app.core.database import engine


def _existing_columns(conn, table: str) -> set[str]:
    insp = inspect(conn)
    if table not in insp.get_table_names():
        return set()
    return {col["name"] for col in insp.get_columns(table)}


def run_schema_upgrades() -> None:
    """Idempotently add new European & Geolocation columns to existing SQLite tables."""
    if engine.dialect.name != "sqlite":
        return

    migrations: dict[str, list[tuple[str, str]]] = {
        "freight_types": [
            ("status", "ALTER TABLE freight_types ADD COLUMN status VARCHAR DEFAULT 'ACTIVE'"),
        ],
        "equipment_types": [
            ("status", "ALTER TABLE equipment_types ADD COLUMN status VARCHAR DEFAULT 'ACTIVE'"),
        ],
        "customers": [
            ("vat_number", "ALTER TABLE customers ADD COLUMN vat_number VARCHAR"),
            ("reg_number", "ALTER TABLE customers ADD COLUMN reg_number VARCHAR"),
            ("payment_terms", "ALTER TABLE customers ADD COLUMN payment_terms INTEGER DEFAULT 30"),
            ("country", "ALTER TABLE customers ADD COLUMN country VARCHAR DEFAULT 'RO'"),
            ("dot_number", "ALTER TABLE customers ADD COLUMN dot_number VARCHAR"),
            ("rating", "ALTER TABLE customers ADD COLUMN rating VARCHAR DEFAULT 'A'"),
            ("city", "ALTER TABLE customers ADD COLUMN city VARCHAR"),
            ("state", "ALTER TABLE customers ADD COLUMN state VARCHAR"),
            ("zip_code", "ALTER TABLE customers ADD COLUMN zip_code VARCHAR"),
            ("status", "ALTER TABLE customers ADD COLUMN status VARCHAR DEFAULT 'ACTIVE'"),
        ],
        "dispatchers": [
            ("office", "ALTER TABLE dispatchers ADD COLUMN office VARCHAR"),
            ("manager", "ALTER TABLE dispatchers ADD COLUMN manager VARCHAR"),
            ("status", "ALTER TABLE dispatchers ADD COLUMN status VARCHAR DEFAULT 'ACTIVE'"),
        ],
        "locations": [
            ("country", "ALTER TABLE locations ADD COLUMN country VARCHAR DEFAULT 'RO'"),
            ("latitude", "ALTER TABLE locations ADD COLUMN latitude FLOAT"),
            ("longitude", "ALTER TABLE locations ADD COLUMN longitude FLOAT"),
            ("usage_count", "ALTER TABLE locations ADD COLUMN usage_count INTEGER DEFAULT 0"),
            ("status", "ALTER TABLE locations ADD COLUMN status VARCHAR DEFAULT 'ACTIVE'"),
        ],
        "trucks": [
            ("plate_number", "ALTER TABLE trucks ADD COLUMN plate_number VARCHAR"),
        ],
        "trailers": [
            ("plate_number", "ALTER TABLE trailers ADD COLUMN plate_number VARCHAR"),
        ],
        "power_units": [
            ("driver2_id", "ALTER TABLE power_units ADD COLUMN driver2_id INTEGER"),
            ("dispatcher_id", "ALTER TABLE power_units ADD COLUMN dispatcher_id INTEGER"),
            ("current_lat", "ALTER TABLE power_units ADD COLUMN current_lat FLOAT"),
            ("current_lng", "ALTER TABLE power_units ADD COLUMN current_lng FLOAT"),
        ],
        "orders": [
            ("invoice_status", "ALTER TABLE orders ADD COLUMN invoice_status VARCHAR DEFAULT 'UNBILLABLE'"),
            ("added_by", "ALTER TABLE orders ADD COLUMN added_by VARCHAR"),
            ("added_at", "ALTER TABLE orders ADD COLUMN added_at DATETIME"),
            ("updated_at", "ALTER TABLE orders ADD COLUMN updated_at DATETIME"),
            ("hold_by", "ALTER TABLE orders ADD COLUMN hold_by VARCHAR"),
            ("ldm", "ALTER TABLE orders ADD COLUMN ldm FLOAT DEFAULT 0.0"),
            ("currency", "ALTER TABLE orders ADD COLUMN currency VARCHAR DEFAULT 'EUR'"),
            ("rate_units", "ALTER TABLE orders ADD COLUMN rate_units FLOAT DEFAULT 1.0"),
            ("rate_qty_unit", "ALTER TABLE orders ADD COLUMN rate_qty_unit VARCHAR DEFAULT 'Pallets'"),
            ("general_meta", "ALTER TABLE orders ADD COLUMN general_meta TEXT"),
            ("extra_charges", "ALTER TABLE orders ADD COLUMN extra_charges TEXT"),
            ("is_high_value", "ALTER TABLE orders ADD COLUMN is_high_value BOOLEAN DEFAULT 0"),
            ("truck", "ALTER TABLE orders ADD COLUMN truck VARCHAR"),
            ("trailer", "ALTER TABLE orders ADD COLUMN trailer VARCHAR"),
            ("driver1", "ALTER TABLE orders ADD COLUMN driver1 VARCHAR"),
            ("driver2", "ALTER TABLE orders ADD COLUMN driver2 VARCHAR"),
        ],
        "stops": [
            ("country", "ALTER TABLE stops ADD COLUMN country VARCHAR DEFAULT 'RO'"),
            ("latitude", "ALTER TABLE stops ADD COLUMN latitude FLOAT"),
            ("longitude", "ALTER TABLE stops ADD COLUMN longitude FLOAT"),
            ("distance_km", "ALTER TABLE stops ADD COLUMN distance_km FLOAT DEFAULT 0.0"),
            ("distance_miles", "ALTER TABLE stops ADD COLUMN distance_miles FLOAT DEFAULT 0.0"),
            ("extra_json", "ALTER TABLE stops ADD COLUMN extra_json TEXT"),
            ("actual_in", "ALTER TABLE stops ADD COLUMN actual_in VARCHAR"),
            ("actual_out", "ALTER TABLE stops ADD COLUMN actual_out VARCHAR"),
        ],
        "order_logs": [
            ("user_role", "ALTER TABLE order_logs ADD COLUMN user_role VARCHAR DEFAULT 'Dispatcher'"),
            ("category", "ALTER TABLE order_logs ADD COLUMN category VARCHAR DEFAULT 'SYSTEM'"),
        ],
    }

    with engine.begin() as conn:
        for table, columns in migrations.items():
            existing = _existing_columns(conn, table)
            if not existing:
                continue
            for col_name, ddl in columns:
                if col_name not in existing:
                    conn.execute(text(ddl))
                    existing.add(col_name)
