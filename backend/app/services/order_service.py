from typing import List, Optional
import json
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app import models, schemas
from app.core.datetime_utils import (
    normalize_date_str,
    normalize_time_str,
    parse_tms_datetime,
)
from app.services.postal_service import approx_road_km, resolve_eu_postal_code


def generate_next_order_number(db: Session) -> str:
    """Safely generate next sequential 6-digit order number without COUNT(*) collisions."""
    all_nums = db.query(models.Order.order_number).all()
    max_num = 0
    for (val,) in all_nums:
        if val and val.isdigit():
            max_num = max(max_num, int(val))
    candidate = max_num + 1
    while db.query(models.Order.id).filter(models.Order.order_number == f"{candidate:06d}").first():
        candidate += 1
    return f"{candidate:06d}"


def validate_hold_rules(
    is_hold: bool,
    hold_reason: Optional[str],
    hold_by: Optional[str],
    actor: str,
) -> tuple[bool, Optional[str], Optional[str]]:
    reason = (hold_reason or "").strip()
    if is_hold:
        if not reason:
            raise HTTPException(
                status_code=422,
                detail="Hold Reason este obligatoriu atunci când comanda este pusă pe ON HOLD.",
            )
        return True, reason, (hold_by or actor or "Admin")
    return False, None, None


def _canonical_stop_type(raw_type: Optional[str]) -> str:
    t = (raw_type or "").strip().upper()
    if t == "PICKUP":
        return "PU"
    if t == "DELIVERY":
        return "DEL"
    return t


def normalize_and_validate_stops(stops: List[schemas.StopCreate]) -> List[schemas.StopCreate]:
    if len(stops) < 2:
        raise HTTPException(
            status_code=422,
            detail="Comanda trebuie să conțină cel puțin 2 opriri (minim 1 PU și 1 DEL).",
        )

    first_type = _canonical_stop_type(stops[0].stopType)
    last_type = _canonical_stop_type(stops[-1].stopType)
    if first_type != "PU":
        raise HTTPException(status_code=422, detail="Prima oprire din rută trebuie să fie de tip Pickup (PU).")
    if last_type != "DEL":
        raise HTTPException(status_code=422, detail="Ultima oprire din rută trebuie să fie de tip Delivery (DEL).")

    normalized: List[schemas.StopCreate] = []
    prev_lat: Optional[float] = None
    prev_lng: Optional[float] = None
    prev_start = None

    for idx, stop in enumerate(stops, start=1):
        stype = _canonical_stop_type(stop.stopType)
        if stype not in {"PU", "DEL", "SPLIT-PU", "SPLIT-DROP"}:
            raise HTTPException(status_code=422, detail=f"Stop #{idx}: tip invalid '{stype}'.")

        label = f"Stop #{idx} ({stype})"
        date_from = normalize_date_str(stop.dateFrom, f"{label} Date From", required=True)
        time_from = normalize_time_str(stop.timeFrom, f"{label} Time From", required=True)
        date_till = normalize_date_str(stop.dateTill, f"{label} Date Till", required=False)
        time_till = normalize_time_str(stop.timeTill, f"{label} Time Till", required=False)

        if time_till and not date_till:
            date_till = date_from

        dt_from = parse_tms_datetime(date_from, time_from)
        dt_till = parse_tms_datetime(date_till, time_till or "23:59") if date_till else dt_from
        if date_till:
            if dt_from and dt_till and dt_till < dt_from:
                raise HTTPException(
                    status_code=422,
                    detail=f"{label}: Data/Ora 'Till' ({date_till} {time_till or ''}) nu poate fi înainte de 'From' ({date_from} {time_from}).",
                )

        if prev_start and dt_till and dt_till < prev_start:
            raise HTTPException(
                status_code=422,
                detail=f"{label}: programarea se încheie înainte să înceapă Stop #{idx - 1}.",
            )
        prev_start = dt_from

        country = (stop.country or "RO").strip().upper()
        zip_code = (stop.zipCode or "").strip()
        city = (stop.city or "").strip()
        lat = stop.latitude
        lng = stop.longitude

        # Auto-enrich city & GPS coordinates from European postal directory if missing
        if lat is None or lng is None or not city:
            resolved = resolve_eu_postal_code(country, zip_code)
            if resolved:
                if not city:
                    city = resolved[0]
                if lat is None or lng is None:
                    lat, lng = resolved[1], resolved[2]

        if not city:
            raise HTTPException(
                status_code=422,
                detail=f"{label}: Orașul (City) este obligatoriu dacă codul poștal '{country}-{zip_code}' nu este în nomenclator.",
            )

        # Always derived from coordinates; 0 means the distance is unknown
        dist_km = 0.0 if idx == 1 else approx_road_km(prev_lat, prev_lng, lat, lng)

        data = stop.model_dump()
        data["sequence"] = idx
        data["stopType"] = stype
        data["country"] = country
        data["zipCode"] = zip_code
        data["city"] = city
        data["state"] = (stop.state or "").strip()
        data["latitude"] = lat
        data["longitude"] = lng
        data["distanceKm"] = dist_km
        data["dateFrom"] = date_from
        data["timeFrom"] = time_from
        data["dateTill"] = date_till
        data["timeTill"] = time_till
        normalized.append(schemas.StopCreate.model_validate(data))

        prev_lat, prev_lng = lat, lng

    return normalized


def _track_frequent_facility(db: Session, stop: schemas.StopCreate) -> None:
    """
    Increment usage_count if stop matches an existing saved facility in `locations`,
    or save it ONLY when the user explicitly opted into `saveToFrequent=True`.
    One-off stops never pollute `locations` automatically.
    """
    existing = (
        db.query(models.DbLocation)
        .filter(
            models.DbLocation.country == stop.country,
            models.DbLocation.zip_code == stop.zipCode,
        )
        .all()
    )
    loc_name_lower = (stop.locationName or "").strip().lower()
    addr_lower = (stop.address1 or "").strip().lower()

    matched = None
    for candidate in existing:
        if (loc_name_lower and candidate.name.strip().lower() == loc_name_lower) or (
            addr_lower and candidate.address.strip().lower() == addr_lower
        ):
            matched = candidate
            break

    if matched:
        matched.usage_count = (matched.usage_count or 0) + 1
    elif stop.saveToFrequent and (stop.locationName or stop.address1):
        db.add(
            models.DbLocation(
                name=(stop.locationName or stop.city).strip(),
                address=stop.address1.strip(),
                city=stop.city.strip(),
                state=(stop.state or "").strip(),
                zip_code=stop.zipCode.strip(),
                country=stop.country,
                latitude=stop.latitude,
                longitude=stop.longitude,
                usage_count=1,
                status="ACTIVE",
            )
        )


def _drop_stale_coordinates(stop: schemas.StopCreate, saved: Optional[models.Stop]) -> schemas.StopCreate:
    """Coordinates sent back unchanged for a new postal code belong to the old address."""
    if saved is None:
        return stop
    same_place = (saved.country or "").upper() == (stop.country or "").strip().upper() and (
        saved.zip_code or ""
    ) == (stop.zipCode or "").strip()
    same_coordinates = saved.latitude == stop.latitude and saved.longitude == stop.longitude
    if same_place or not same_coordinates:
        return stop
    return stop.model_copy(update={"latitude": None, "longitude": None})


def sync_order_stops_in_place(
    db: Session,
    db_order: models.Order,
    stops_payload: List[schemas.StopCreate],
    increment_usage: bool = False,
) -> None:
    """
    Synchronize order stops IN-PLACE by stop.id so existing actual_in / actual_out,
    coordinates, and stop primary keys are preserved across order edits.
    """
    existing_stops = (
        db.query(models.Stop)
        .filter(models.Stop.order_id == db_order.id)
        .all()
    )
    existing_by_id = {s.id: s for s in existing_stops}
    normalized_stops = normalize_and_validate_stops(
        [_drop_stale_coordinates(s, existing_by_id.get(s.id)) for s in stops_payload]
    )
    kept_ids: set[int] = set()

    for stop in normalized_stops:
        extra = json.dumps(stop.stopMeta) if stop.stopMeta is not None else None
        target = existing_by_id.get(stop.id) if stop.id else None

        if increment_usage or stop.saveToFrequent:
            _track_frequent_facility(db, stop)

        if target is not None:
            kept_ids.add(target.id)
            target.sequence = stop.sequence
            target.stop_type = stop.stopType
            target.location_name = stop.locationName
            target.address1 = stop.address1
            target.address2 = stop.address2
            target.country = stop.country
            target.city = stop.city
            target.state = stop.state or ""
            target.zip_code = stop.zipCode
            target.latitude = stop.latitude
            target.longitude = stop.longitude
            target.distance_km = stop.distanceKm or 0.0
            target.distance_miles = stop.distanceKm or 0.0
            target.date_from = stop.dateFrom
            target.time_from = stop.timeFrom
            target.date_till = stop.dateTill
            target.time_till = stop.timeTill
            target.contact_name = stop.contactName
            target.phone = stop.phone
            target.email = stop.email
            target.is_strict = stop.isStrict
            target.notes = stop.notes
            if extra is not None:
                target.extra_json = extra
        else:
            db_stop = models.Stop(
                order_id=db_order.id,
                sequence=stop.sequence,
                stop_type=stop.stopType,
                location_name=stop.locationName,
                address1=stop.address1,
                address2=stop.address2,
                country=stop.country,
                city=stop.city,
                state=stop.state or "",
                zip_code=stop.zipCode,
                latitude=stop.latitude,
                longitude=stop.longitude,
                distance_km=stop.distanceKm or 0.0,
                distance_miles=stop.distanceKm or 0.0,
                date_from=stop.dateFrom,
                time_from=stop.timeFrom,
                date_till=stop.dateTill,
                time_till=stop.timeTill,
                contact_name=stop.contactName,
                phone=stop.phone,
                email=stop.email,
                is_strict=stop.isStrict,
                notes=stop.notes,
                extra_json=extra,
                actual_in=stop.actualIn,
                actual_out=stop.actualOut,
            )
            db.add(db_stop)

    for old_id, old_stop in existing_by_id.items():
        if old_id not in kept_ids:
            if old_stop.actual_in or old_stop.actual_out:
                raise HTTPException(
                    status_code=422,
                    detail=f"Nu puteți șterge Stop #{old_stop.sequence} ({old_stop.city}) deoarece are deja timpi reali (Actual In/Out) înregistrați.",
                )
            db.delete(old_stop)
