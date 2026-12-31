"""
European Postal Code Lookup & Road Distance Calculator (km).
Resolves (Country ISO-2 + Postal Code) -> (City, Latitude, Longitude)
so one-off delivery addresses do not need to pollute the saved Locations catalog.
"""

from __future__ import annotations
import math
from typing import Optional

# Exact European logistics hubs & cities
EXACT_EU_POSTAL: dict[tuple[str, str], tuple[str, float, float]] = {
    # Romania (RO)
    ("RO", "077190"): ("Chiajna / București", 44.4396, 25.9862),
    ("RO", "077040"): ("Ștefăneștii de Jos (Ilfov)", 44.5310, 26.1852),
    ("RO", "010011"): ("București", 44.4268, 26.1025),
    ("RO", "400657"): ("Cluj-Napoca", 46.7834, 23.5482),
    ("RO", "407035"): ("Apahida (Cluj)", 46.8041, 23.7430),
    ("RO", "401100"): ("Turda", 46.5667, 23.7833),
    ("RO", "300233"): ("Timișoara", 45.7489, 21.2087),
    ("RO", "307200"): ("Giroc / Timișoara", 45.7028, 21.2361),
    ("RO", "310059"): ("Arad", 46.1866, 21.3123),
    ("RO", "410605"): ("Oradea", 47.0722, 21.9217),
    ("RO", "550172"): ("Sibiu", 45.7983, 24.1256),
    ("RO", "500460"): ("Brașov", 45.6579, 25.6012),
    ("RO", "100137"): ("Ploiești", 44.9367, 26.0129),
    ("RO", "110180"): ("Pitești", 44.8565, 24.8692),
    ("RO", "200746"): ("Craiova", 44.3302, 23.7949),
    ("RO", "700259"): ("Iași", 47.1585, 27.6014),
    ("RO", "600352"): ("Bacău", 46.5670, 26.9146),
    ("RO", "900702"): ("Constanța Port", 44.1598, 28.6348),
    # Germany (DE)
    ("DE", "10243"): ("Berlin", 52.5108, 13.4385),
    ("DE", "21079"): ("Hamburg", 53.4612, 9.9854),
    ("DE", "80331"): ("München", 48.1351, 11.5820),
    ("DE", "85748"): ("Garching bei München", 48.2490, 11.6510),
    ("DE", "60549"): ("Frankfurt am Main", 50.0507, 8.5707),
    ("DE", "70629"): ("Stuttgart", 48.6908, 9.1930),
    ("DE", "50667"): ("Köln", 50.9375, 6.9603),
    ("DE", "47119"): ("Duisburg", 51.4566, 6.7336),
    ("DE", "90451"): ("Nürnberg", 49.4063, 11.0558),
    ("DE", "04158"): ("Leipzig", 51.3996, 12.3338),
    # Austria (AT)
    ("AT", "1110"): ("Wien", 48.1731, 16.4496),
    ("AT", "4020"): ("Linz", 48.3069, 14.2858),
    ("AT", "8055"): ("Graz", 47.0221, 15.4307),
    ("AT", "5020"): ("Salzburg", 47.8095, 13.0550),
    # Hungary (HU)
    ("HU", "1239"): ("Budapest BILK", 47.3879, 19.1185),
    ("HU", "9027"): ("Győr", 47.6875, 17.6504),
    ("HU", "6728"): ("Szeged", 46.2530, 20.1414),
    # Italy (IT)
    ("IT", "20138"): ("Milano", 45.4426, 9.2403),
    ("IT", "37137"): ("Verona Interporto", 45.4241, 10.9465),
    ("IT", "40131"): ("Bologna", 44.5137, 11.3263),
    ("IT", "10156"): ("Torino", 45.1162, 7.7097),
    # Poland (PL)
    ("PL", "05-800"): ("Pruszków / Warszawa", 52.1704, 20.8060),
    ("PL", "05800"): ("Pruszków / Warszawa", 52.1704, 20.8060),
    ("PL", "55-040"): ("Bielany Wrocławskie", 51.0440, 16.9660),
    ("PL", "55040"): ("Bielany Wrocławskie", 51.0440, 16.9660),
    ("PL", "60-101"): ("Poznań", 52.4064, 16.9252),
    # Netherlands & Belgium (NL / BE)
    ("NL", "3089"): ("Rotterdam Port", 51.8850, 4.4210),
    ("NL", "5928"): ("Venlo", 51.3910, 6.1350),
    ("BE", "2030"): ("Antwerpen Port", 51.2663, 4.3982),
    ("BE", "1000"): ("Bruxelles", 50.8503, 4.3517),
    # France & Spain & Czechia (FR / ES / CZ)
    ("FR", "69800"): ("Saint-Priest / Lyon", 45.6969, 4.9439),
    ("FR", "95700"): ("Roissy / Paris", 49.0030, 2.5180),
    ("FR", "59810"): ("Lesquin / Lille", 50.5900, 3.1110),
    ("ES", "08820"): ("El Prat / Barcelona", 41.3149, 2.0850),
    ("ES", "28821"): ("Coslada / Madrid", 40.4259, -3.5535),
    ("CZ", "25262"): ("Horoměřice / Praha", 50.1328, 14.3375),
    ("CZ", "66442"): ("Modřice / Brno", 49.1319, 16.6138),
}

# Prefix fallback by (Country, 2-digit prefix) so ANY European postal code resolves!
PREFIX_EU_POSTAL: dict[tuple[str, str], tuple[str, float, float]] = {
    # Romania
    ("RO", "01"): ("București", 44.4268, 26.1025),
    ("RO", "02"): ("București", 44.4450, 26.1350),
    ("RO", "03"): ("București", 44.4150, 26.1450),
    ("RO", "04"): ("București", 44.3900, 26.1100),
    ("RO", "05"): ("București", 44.4100, 26.0600),
    ("RO", "06"): ("București", 44.4350, 26.0200),
    ("RO", "07"): ("Ilfov (București Ring)", 44.4600, 26.0100),
    ("RO", "10"): ("Ploiești", 44.9367, 26.0129),
    ("RO", "11"): ("Pitești", 44.8565, 24.8692),
    ("RO", "13"): ("Târgoviște", 44.9254, 25.4567),
    ("RO", "20"): ("Craiova", 44.3302, 23.7949),
    ("RO", "30"): ("Timișoara", 45.7489, 21.2087),
    ("RO", "31"): ("Arad", 46.1866, 21.3123),
    ("RO", "33"): ("Deva / Hunedoara", 45.8800, 22.9000),
    ("RO", "40"): ("Cluj-Napoca", 46.7834, 23.5482),
    ("RO", "41"): ("Oradea", 47.0722, 21.9217),
    ("RO", "43"): ("Baia Mare", 47.6567, 23.5850),
    ("RO", "44"): ("Satu Mare", 47.7926, 22.8859),
    ("RO", "50"): ("Brașov", 45.6579, 25.6012),
    ("RO", "51"): ("Alba Iulia / Sebeș", 46.0680, 23.5700),
    ("RO", "54"): ("Târgu Mureș", 46.5425, 24.5575),
    ("RO", "55"): ("Sibiu", 45.7983, 24.1256),
    ("RO", "60"): ("Bacău", 46.5670, 26.9146),
    ("RO", "70"): ("Iași", 47.1585, 27.6014),
    ("RO", "72"): ("Suceava", 47.6514, 26.2556),
    ("RO", "80"): ("Galați", 45.4353, 28.0080),
    ("RO", "90"): ("Constanța", 44.1598, 28.6348),
    # Germany
    ("DE", "01"): ("Dresden", 51.0504, 13.7373),
    ("DE", "04"): ("Leipzig", 51.3397, 12.3731),
    ("DE", "10"): ("Berlin", 52.5200, 13.4050),
    ("DE", "12"): ("Berlin", 52.4500, 13.4500),
    ("DE", "20"): ("Hamburg", 53.5511, 9.9937),
    ("DE", "21"): ("Hamburg Süd", 53.4612, 9.9854),
    ("DE", "28"): ("Bremen", 53.0793, 8.8017),
    ("DE", "30"): ("Hannover", 52.3759, 9.7320),
    ("DE", "40"): ("Düsseldorf", 51.2277, 6.7735),
    ("DE", "44"): ("Dortmund", 51.5136, 7.4653),
    ("DE", "47"): ("Duisburg", 51.4344, 6.7623),
    ("DE", "50"): ("Köln", 50.9375, 6.9603),
    ("DE", "60"): ("Frankfurt am Main", 50.1109, 8.6821),
    ("DE", "68"): ("Mannheim", 49.4875, 8.4660),
    ("DE", "70"): ("Stuttgart", 48.7758, 9.1829),
    ("DE", "80"): ("München", 48.1351, 11.5820),
    ("DE", "81"): ("München", 48.1200, 11.6100),
    ("DE", "85"): ("München Nord", 48.2600, 11.6600),
    ("DE", "90"): ("Nürnberg", 49.4521, 11.0767),
    # Austria / Hungary / Italy / Poland / Benelux / France / Spain / Czechia
    ("AT", "10"): ("Wien", 48.2082, 16.3738),
    ("AT", "11"): ("Wien", 48.1731, 16.4496),
    ("AT", "40"): ("Linz", 48.3069, 14.2858),
    ("AT", "50"): ("Salzburg", 47.8095, 13.0550),
    ("AT", "80"): ("Graz", 47.0707, 15.4395),
    ("HU", "10"): ("Budapest", 47.4979, 19.0402),
    ("HU", "11"): ("Budapest", 47.4700, 19.0500),
    ("HU", "12"): ("Budapest", 47.3900, 19.1200),
    ("HU", "40"): ("Debrecen", 47.5316, 21.6273),
    ("HU", "67"): ("Szeged", 46.2530, 20.1414),
    ("HU", "90"): ("Győr", 47.6875, 17.6504),
    ("IT", "10"): ("Torino", 45.0703, 7.6869),
    ("IT", "20"): ("Milano", 45.4642, 9.1900),
    ("IT", "37"): ("Verona", 45.4384, 10.9916),
    ("IT", "40"): ("Bologna", 44.4949, 11.3426),
    ("IT", "00"): ("Roma", 41.9028, 12.4964),
    ("PL", "00"): ("Warszawa", 52.2297, 21.0122),
    ("PL", "05"): ("Warszawa Region", 52.1704, 20.8060),
    ("PL", "30"): ("Kraków", 50.0647, 19.9450),
    ("PL", "50"): ("Wrocław", 51.1079, 17.0385),
    ("PL", "55"): ("Wrocław Logistics", 51.0440, 16.9660),
    ("PL", "60"): ("Poznań", 52.4064, 16.9252),
    ("NL", "10"): ("Amsterdam", 52.3676, 4.9041),
    ("NL", "30"): ("Rotterdam", 51.9244, 4.4777),
    ("NL", "59"): ("Venlo", 51.3704, 6.1724),
    ("BE", "10"): ("Bruxelles", 50.8503, 4.3517),
    ("BE", "20"): ("Antwerpen", 51.2194, 4.4025),
    ("FR", "59"): ("Lille", 50.6292, 3.0573),
    ("FR", "67"): ("Strasbourg", 48.5734, 7.7521),
    ("FR", "69"): ("Lyon", 45.7640, 4.8357),
    ("FR", "75"): ("Paris", 48.8566, 2.3522),
    ("FR", "95"): ("Roissy / Paris Nord", 49.0030, 2.5180),
    ("ES", "08"): ("Barcelona", 41.3874, 2.1686),
    ("ES", "28"): ("Madrid", 40.4168, -3.7038),
    ("CZ", "10"): ("Praha", 50.0755, 14.4378),
    ("CZ", "25"): ("Praha Ring", 50.1328, 14.3375),
    ("CZ", "60"): ("Brno", 49.1951, 16.6068),
    ("CZ", "66"): ("Brno Logistics", 49.1319, 16.6138),
    ("BG", "10"): ("Sofia", 42.6977, 23.3219),
    ("BG", "70"): ("Ruse", 43.8356, 25.9657),
}


def resolve_eu_postal_code(country: str, postal_code: str) -> Optional[tuple[str, float, float]]:
    c = (country or "RO").strip().upper()
    raw = (postal_code or "").strip().upper()
    if not raw:
        return None

    # Exact match first
    if (c, raw) in EXACT_EU_POSTAL:
        return EXACT_EU_POSTAL[(c, raw)]

    clean_digits = raw.replace("-", "").replace(" ", "")
    if (c, clean_digits) in EXACT_EU_POSTAL:
        return EXACT_EU_POSTAL[(c, clean_digits)]

    # 4-char match for NL/BE/AT/HU (e.g. "3089 AB" -> "3089")
    if len(clean_digits) >= 4 and (c, clean_digits[:4]) in EXACT_EU_POSTAL:
        return EXACT_EU_POSTAL[(c, clean_digits[:4])]

    # 2-digit regional prefix fallback
    if len(clean_digits) >= 2 and (c, clean_digits[:2]) in PREFIX_EU_POSTAL:
        return PREFIX_EU_POSTAL[(c, clean_digits[:2])]

    return None


def approx_road_km(lat1: Optional[float], lon1: Optional[float], lat2: Optional[float], lon2: Optional[float]) -> float:
    """Calculate European road distance in km (Haversine * 1.20 road curvature factor)."""
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return 0.0
    r_km = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    straight_km = 2 * r_km * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(straight_km * 1.20, 1)
