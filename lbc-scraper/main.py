"""
Microservice Python — Scraper LeBonCoin via la lib `lbc`
Exposé sur http://localhost:3002
Appelé par le backend Node.js

Endpoints :
  GET /search?count=10   → retourne N annonces immobilières
  GET /health            → santé du service
"""
import certifi
import os
import ssl

os.environ['SSL_CERT_FILE'] = certifi.where()
os.environ['CURL_CA_BUNDLE'] = certifi.where()


import time
import random
import logging
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv


import lbc



load_dotenv()

app = Flask(__name__)
CORS(app, origins=["http://localhost:3001"])

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger(__name__)

PORT = int(os.getenv("PORT", 3002))

# ─── Configuration proxy (optionnel) ────────────────────────────────────────
def make_client():
    proxy_host = os.getenv("PROXY_HOST")
    if proxy_host:
        proxy = lbc.Proxy(
            host=proxy_host,
            port=int(os.getenv("PROXY_PORT", 12345)),
            username=os.getenv("PROXY_USERNAME"),
            password=os.getenv("PROXY_PASSWORD"),
            scheme=os.getenv("PROXY_SCHEME", "http"),
        )
        log.info(f"Client LBC avec proxy {proxy_host}")
        return lbc.Client(proxy=proxy)
    return lbc.Client(request_verify=False)


# ─── Villes de recherche ─────────────────────────────────────────────────────
SEARCH_CITIES = [
    {"name": "Paris",       "lat": 48.8566,  "lng": 2.3522,   "radius": 8_000},
    {"name": "Lyon",        "lat": 45.7640,  "lng": 4.8357,   "radius": 10_000},
    {"name": "Marseille",   "lat": 43.2965,  "lng": 5.3698,   "radius": 10_000},
    {"name": "Bordeaux",    "lat": 44.8378,  "lng": -0.5792,  "radius": 10_000},
    {"name": "Toulouse",    "lat": 43.6047,  "lng": 1.4442,   "radius": 10_000},
    {"name": "Nantes",      "lat": 47.2184,  "lng": -1.5536,  "radius": 10_000},
    {"name": "Montpellier", "lat": 43.6108,  "lng": 3.8767,   "radius": 10_000},
    {"name": "Strasbourg",  "lat": 48.5734,  "lng": 7.7521,   "radius": 10_000},
    {"name": "Lille",       "lat": 50.6292,  "lng": 3.0573,   "radius": 10_000},
    {"name": "Rennes",      "lat": 48.1173,  "lng": -1.6778,  "radius": 10_000},
    {"name": "Nice",        "lat": 43.7102,  "lng": 7.2620,   "radius": 8_000},
    {"name": "Grenoble",    "lat": 45.1885,  "lng": 5.7245,   "radius": 10_000},
]


def parse_ad(ad, city_name: str) -> dict | None:
    try:
        # Prix
        price = None
        if ad.price is not None:
            raw = ad.price[0] if isinstance(ad.price, (list, tuple)) else ad.price
            try:
                price = int(raw)
            except (TypeError, ValueError):
                pass
        if not price or price < 30_000 or price > 5_000_000:
            return None

        # Attributs
        attrs = {}
        for attr in (getattr(ad, 'attributes', None) or []):
            attrs[attr.key] = attr.value

        surface = _parse_int(attrs.get("square")) or _parse_int(attrs.get("square_land"))
        rooms   = _parse_int(attrs.get("rooms"))
        baths   = _parse_int(attrs.get("nb_bathrooms")) or estimate_bathrooms(rooms or 2)

        if not surface or surface < 15:
            return None

        # Type de bien (value '1' = Maison, '2' = Appartement)
        real_estate_type = attrs.get("real_estate_type", "")
        prop_type = "Maison" if real_estate_type in ("1", "3", "4", "maison", "villa") else "Appartement"

        # Photos — toutes les images sans limite
        photos = []
        for url in (getattr(ad, 'images', None) or []):
            if url:
                photos.append({
                    "url": url,
                    "thumb": url,
                    "credit": "LeBonCoin",
                    "creditUrl": getattr(ad, 'url', None) or "https://leboncoin.fr"
                })

        # Localisation : ville + coords GPS si disponibles
        location_obj = getattr(ad, 'location', None)
        city = getattr(location_obj, 'city', None) or city_name
        lat  = getattr(location_obj, 'lat', None)
        lng  = getattr(location_obj, 'lng', None) or getattr(location_obj, 'lon', None)

        return {
            "id":        f"lbc_{ad.id}",
            "source":    "leboncoin",
            "type":      prop_type,
            "price":     price,
            "city":      city,
            "address":   attrs.get("address") or None,
            "surface":   surface,
            "rooms":     rooms or estimate_rooms(surface),
            "bathrooms": baths,
            "lat":       float(lat) if lat is not None else None,
            "lng":       float(lng) if lng is not None else None,
            "url":       getattr(ad, 'url', None),
            "photos":    photos,
        }
    except Exception as e:
        log.warning(f"Erreur parsing annonce: {e}")
        return None


def _parse_int(val) -> int | None:
    try:
        return int(val) if val is not None else None
    except (ValueError, TypeError):
        return None


def estimate_rooms(surface: int) -> int:
    if surface < 30: return 1
    if surface < 50: return 2
    if surface < 70: return 3
    if surface < 100: return 4
    if surface < 140: return 5
    return min(int(surface / 25), 10)


def estimate_bathrooms(rooms: int) -> int:
    if rooms <= 2: return 1
    if rooms <= 4: return random.choice([1, 2])
    return random.choice([2, 3])


# ─── Route principale ─────────────────────────────────────────────────────────
@app.route("/search")
def search():
    count = min(int(request.args.get("count", 10)), 20)
    results = []
    errors  = []
    client  = make_client()

    # Mélange les villes pour avoir de la diversité
    cities = SEARCH_CITIES.copy()
    random.shuffle(cities)

    for city in cities:
        if len(results) >= count:
            break

        try:
            location = lbc.City(
                lat=city["lat"],
                lng=city["lng"],
                radius=city["radius"],
                city=city["name"],
            )

            # On cherche aléatoirement maisons ou apparts pour la diversité
            search_text = random.choice(["maison", "appartement", "immobilier"])

            log.info(f"Recherche '{search_text}' à {city['name']}...")
            result = client.search(
                text=search_text,
                locations=[location],
                page=1,
                limit=15,
                sort=lbc.Sort.NEWEST,
                ad_type=lbc.AdType.OFFER,
                category=lbc.Category.IMMOBILIER,
            )

            ads = result.ads if result and result.ads else []
            log.info(f"  → {len(ads)} annonces reçues")

            for ad in ads:
                if len(results) == 0:  # log seulement la première annonce
                    log.info(f"DEBUG Ad attrs: {vars(ad)}")
                if len(results) >= count:
                    break
                parsed = parse_ad(ad, city["name"])
                if parsed:
                    results.append(parsed)

            # Pause entre les villes pour éviter le rate limiting
            time.sleep(random.uniform(0.5, 1.2))

        except Exception as e:
            err_msg = str(e)
            log.warning(f"  ⚠️  Erreur pour {city['name']}: {err_msg}")
            errors.append({"city": city["name"], "error": err_msg})
            # Si 403 (Datadome), on arrête tout de suite
            if "403" in err_msg:
                log.error("🚫 Bloqué par Datadome. Utilise un proxy résidentiel français.")
                break
            continue

    log.info(f"✅ {len(results)} annonces retournées")

    return jsonify({
        "success": True,
        "count":   len(results),
        "ads":     results,
        "errors":  errors if errors else None,
    })


@app.route("/health")
def health():
    return jsonify({"status": "ok", "service": "lbc-scraper"})


if __name__ == "__main__":
    log.info(f"🐍 Microservice LBC démarré sur http://localhost:{PORT}")
    app.run(host="0.0.0.0", port=PORT, debug=False)
