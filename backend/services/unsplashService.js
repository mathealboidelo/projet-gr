/**
 * Service Unsplash — récupère des photos de maisons/appartements
 * API gratuite : https://unsplash.com/developers (50 req/heure sans clé, 5000 avec clé)
 */

import axios from "axios";
import NodeCache from "node-cache";

const cache = new NodeCache({ stdTTL: 86400 }); // Cache 24h pour les photos

const UNSPLASH_BASE = "https://api.unsplash.com";
const ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

// Requêtes de recherche selon le type de bien
const SEARCH_QUERIES = {
  Appartement: [
    "apartment interior modern",
    "flat interior living room",
    "apartment kitchen modern",
    "studio apartment",
    "apartment bedroom",
  ],
  Maison: [
    "house exterior france",
    "french house garden",
    "villa exterior",
    "house living room",
    "maison facade",
  ],
};

/**
 * Récupère des photos pour un bien immobilier
 * @param {string} type - "Maison" ou "Appartement"
 * @param {number} count - Nombre de photos souhaitées
 */
async function fetchPropertyPhotos(type, count = 3) {
  const propertyType = SEARCH_QUERIES[type] ? type : "Appartement";
  const queries = SEARCH_QUERIES[propertyType];
  const query = queries[Math.floor(Math.random() * queries.length)];

  const cacheKey = `unsplash_${query}_${count}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  // Si pas de clé Unsplash, on utilise des photos de fallback statiques
  if (!ACCESS_KEY || ACCESS_KEY === "your_unsplash_key_here") {
    console.warn("⚠️ Pas de clé Unsplash, utilisation des photos de fallback");
    return getFallbackPhotos(type, count);
  }

  try {
    const response = await axios.get(`${UNSPLASH_BASE}/photos/random`, {
      params: {
        query,
        count,
        orientation: "landscape",
        content_filter: "high",
      },
      headers: {
        Authorization: `Client-ID ${ACCESS_KEY}`,
      },
      timeout: 5000,
    });

    const photos = response.data.map((photo) => ({
      url: photo.urls.regular,
      thumb: photo.urls.small,
      credit: photo.user.name,
      creditUrl: photo.user.links.html,
    }));

    cache.set(cacheKey, photos);
    return photos;
  } catch (err) {
    console.warn("⚠️ Erreur Unsplash:", err.message, "→ fallback photos");
    return getFallbackPhotos(type, count);
  }
}

/**
 * Photos de fallback depuis Unsplash Source (sans clé API, pas de quota)
 * Ces URLs sont publiques et ne nécessitent pas d'authentification
 */
function getFallbackPhotos(type, count) {
  // Photos Unsplash statiques par type (IDs de photos réelles Unsplash)
  const FALLBACK_IDS = {
    Appartement: [
      "1502672260266-1c1ef2d93688",
      "1560448204-e02f11c3d0e2",
      "1522708323590-d24dbb6b0267",
      "1484154218962-a197022b5858",
      "1493809842364-78817add7ffb",
      "1556912172-45b7abe8b7e1",
      "1555041469-a586c61ea9bc",
    ],
    Maison: [
      "1568605114967-8130f3a36994",
      "1564013799919-ab600027ffc6",
      "1570129477492-45c003edd12c",
      "1416331108676-a22ccb276e35",
      "1558618666-fcd25c85cd64",
      "1510627489277-9cac2e20af00",
      "1583608205776-bca8b2d5e6a8",
    ],
  };

  const ids = FALLBACK_IDS[type] || FALLBACK_IDS["Appartement"];
  const selected = [];

  for (let i = 0; i < count; i++) {
    const id = ids[Math.floor(Math.random() * ids.length)];
    selected.push({
      url: `https://images.unsplash.com/photo-${id}?w=1200&q=80`,
      thumb: `https://images.unsplash.com/photo-${id}?w=400&q=70`,
      credit: "Unsplash",
      creditUrl: "https://unsplash.com",
    });
  }

  return selected;
}

export { fetchPropertyPhotos };
