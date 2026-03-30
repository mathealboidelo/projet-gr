import { useState, useEffect, useRef } from "react";
import styles from "./PropertyCard.module.css";

// ─── Carte Leaflet chargée dynamiquement (pas de clé API) ────────────────────
function MapView({ city, lat, lng }) {
  const mapRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    if (instanceRef.current) return; // déjà initialisé

    // Charge Leaflet dynamiquement depuis CDN
    const linkEl = document.createElement("link");
    linkEl.rel = "stylesheet";
    linkEl.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(linkEl);

    const scriptEl = document.createElement("script");
    scriptEl.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    scriptEl.onload = () => {
      if (!mapRef.current || instanceRef.current) return;
      const L = window.L;

      // Coordonnées : on utilise celles de la ville si pas de coords précises
      const coordsLat = lat || CITY_COORDS[city]?.lat || 46.6;
      const coordsLng = lng || CITY_COORDS[city]?.lng || 2.3;

      const map = L.map(mapRef.current, {
        center: [coordsLat, coordsLng],
        zoom: lat ? 15 : 12, // plus zoomé si on a les coords précises
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      // Marqueur custom
      const icon = L.divIcon({
        className: "",
        html: `<div style="
          width:36px;height:36px;
          background:#e8ff47;
          border:3px solid #0c0c0f;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          box-shadow:0 4px 16px rgba(0,0,0,0.4);
        "></div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
      });

      L.marker([coordsLat, coordsLng], { icon })
        .addTo(map)
        .bindPopup(`<b>${city}</b>`)
        .openPopup();

      instanceRef.current = map;
    };
    document.head.appendChild(scriptEl);

    return () => {
      if (instanceRef.current) {
        instanceRef.current.remove();
        instanceRef.current = null;
      }
    };
  }, [city, lat, lng]);

  return <div ref={mapRef} className={styles.map} />;
}

// Coordonnées de fallback par ville
const CITY_COORDS = {
  Paris:       { lat: 48.8566, lng: 2.3522 },
  Lyon:        { lat: 45.7640, lng: 4.8357 },
  Marseille:   { lat: 43.2965, lng: 5.3698 },
  Bordeaux:    { lat: 44.8378, lng: -0.5792 },
  Toulouse:    { lat: 43.6047, lng: 1.4442 },
  Nantes:      { lat: 47.2184, lng: -1.5536 },
  Montpellier: { lat: 43.6108, lng: 3.8767 },
  Strasbourg:  { lat: 48.5734, lng: 7.7521 },
  Lille:       { lat: 50.6292, lng: 3.0573 },
  Rennes:      { lat: 48.1173, lng: -1.6778 },
  Nice:        { lat: 43.7102, lng: 7.2620 },
  Grenoble:    { lat: 45.1885, lng: 5.7245 },
};

// ─── Galerie photos ───────────────────────────────────────────────────────────
function PhotoGallery({ photos, type, city }) {
  const [mainIndex, setMainIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  if (!photos || photos.length === 0) {
    return (
      <div className={styles.noPhoto}>
        <span>🏠</span>
        <p>Pas de photo disponible</p>
      </div>
    );
  }

  return (
    <>
      <div className={styles.gallery}>
        {/* Photo principale */}
        <img
          key={mainIndex}
          src={photos[mainIndex]?.url}
          alt={`${type} à ${city}`}
          className={styles.mainPhoto}
          onClick={() => setLightbox(true)}
          title="Cliquer pour agrandir"
        />
        <span className={styles.typeBadge}>{type}</span>
        <span className={styles.photoCount}>
          📷 {mainIndex + 1} / {photos.length}
        </span>

        {/* Flèches nav */}
        {photos.length > 1 && (
          <>
            <button
              className={`${styles.arrow} ${styles.arrowLeft}`}
              onClick={() => setMainIndex((i) => (i - 1 + photos.length) % photos.length)}
            >‹</button>
            <button
              className={`${styles.arrow} ${styles.arrowRight}`}
              onClick={() => setMainIndex((i) => (i + 1) % photos.length)}
            >›</button>
          </>
        )}
      </div>

      {/* Strip de toutes les miniatures */}
      {photos.length > 1 && (
        <div className={styles.thumbStrip}>
          {photos.map((p, i) => (
            <button
              key={i}
              className={`${styles.thumb} ${i === mainIndex ? styles.thumbActive : ""}`}
              onClick={() => setMainIndex(i)}
            >
              <img src={p.thumb || p.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div className={styles.lightbox} onClick={() => setLightbox(false)}>
          <button className={styles.lightboxClose} onClick={() => setLightbox(false)}>✕</button>
          <img
            src={photos[mainIndex]?.url}
            alt=""
            className={styles.lightboxImg}
            onClick={(e) => e.stopPropagation()}
          />
          {photos.length > 1 && (
            <div className={styles.lightboxNav}>
              <button onClick={(e) => { e.stopPropagation(); setMainIndex((i) => (i - 1 + photos.length) % photos.length); }}>‹</button>
              <span>{mainIndex + 1} / {photos.length}</span>
              <button onClick={(e) => { e.stopPropagation(); setMainIndex((i) => (i + 1) % photos.length); }}>›</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function PropertyCard({ property }) {
  const [tab, setTab] = useState("photos"); // "photos" | "map"

  return (
    <div className={styles.card}>
      {/* Onglets Photos / Carte */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab === "photos" ? styles.tabActive : ""}`}
          onClick={() => setTab("photos")}
        >
          📷 Photos {property.photos?.length > 0 ? `(${property.photos.length})` : ""}
        </button>
        <button
          className={`${styles.tab} ${tab === "map" ? styles.tabActive : ""}`}
          onClick={() => setTab("map")}
        >
          🗺️ Localisation
        </button>
      </div>

      {/* Contenu de l'onglet */}
      <div className={styles.tabContent}>
        {tab === "photos" ? (
          <PhotoGallery
            photos={property.photos}
            type={property.type}
            city={property.city}
          />
        ) : (
          <MapView
            city={property.city}
            lat={property.lat}
            lng={property.lng}
          />
        )}
      </div>

      {/* Infos du bien */}
      <div className={styles.infos}>
        <div className={styles.infoItem}>
          <span className={styles.infoIcon}>📍</span>
          <div>
            <p className={styles.infoLabel}>Localisation</p>
            <p className={styles.infoValue}>{property.city}</p>
          </div>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoIcon}>📐</span>
          <div>
            <p className={styles.infoLabel}>Superficie</p>
            <p className={styles.infoValue}>{property.surface} m²</p>
          </div>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoIcon}>🛏️</span>
          <div>
            <p className={styles.infoLabel}>Pièces</p>
            <p className={styles.infoValue}>{property.rooms}</p>
          </div>
        </div>
        <div className={styles.infoItem}>
          <span className={styles.infoIcon}>🚿</span>
          <div>
            <p className={styles.infoLabel}>Salles de bain</p>
            <p className={styles.infoValue}>{property.bathrooms}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
