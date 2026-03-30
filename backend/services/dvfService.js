/**
 * Service DVF (Demandes de Valeurs Foncières)
 * API officielle du gouvernement français : https://api.data.gouv.fr/
 * Données réelles de toutes les transactions immobilières en France.
 */

import axios from "axios";
import NodeCache from "node-cache";

const cache = new NodeCache({ stdTTL: 3600 }); // Cache 1h

const DVF_API_BASE = "https://api.data.gouv.fr/api/1/datasets/5c4ae55a634f4117716d5656/";

// API alternative plus simple avec filtres directs
const DVF_SEARCH_BASE = "https://api.data.gouv.fr/api/explore/v2.1/catalog/datasets/";

// On utilise l'API DVF+ qui est plus facile à requêter
const DVF_PLUS_BASE = "https://apidf-preprod.cerema.fr/dvf_opendata/geomutations/";

// Villes françaises avec leurs codes et coordonnées pour les requêtes
const CITIES = [
  { name: "Paris", code: "75056", dept: "75", lat: 48.8566, lon: 2.3522 },
  { name: "Lyon", code: "69123", dept: "69", lat: 45.7640, lon: 4.8357 },
  { name: "Marseille", code: "13055", dept: "13", lat: 43.2965, lon: 5.3698 },
  { name: "Bordeaux", code: "33063", dept: "33", lat: 44.8378, lon: -0.5792 },
  { name: "Toulouse", code: "31555", dept: "31", lat: 43.6047, lon: 1.4442 },
  { name: "Nantes", code: "44109", dept: "44", lat: 47.2184, lon: -1.5536 },
  { name: "Montpellier", code: "34172", dept: "34", lat: 43.6108, lon: 3.8767 },
  { name: "Strasbourg", code: "67482", dept: "67", lat: 48.5734, lon: 7.7521 },
  { name: "Lille", code: "59350", dept: "59", lat: 50.6292, lon: 3.0573 },
  { name: "Rennes", code: "35238", dept: "35", lat: 48.1173, lon: -1.6778 },
];

const PROPERTY_TYPES = ["Maison", "Appartement"];

/**
 * Récupère des transactions DVF depuis l'API officielle.
 * On utilise l'API DV3F du Cerema qui expose les données DVF de manière structurée.
 */
async function fetchDVFTransactions(count = 10) {
  const cacheKey = `dvf_transactions_${count}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    console.log("📦 DVF data from cache");
    return cached;
  }

  const results = [];
  const usedCities = [];

  // On itère sur plusieurs villes pour avoir de la diversité
  for (const city of CITIES) {
    if (results.length >= count) break;

    try {
      const url = `https://apidf-preprod.cerema.fr/dvf_opendata/geomutations/?code_insee=${city.code}&type_local=Appartement,Maison&valeur_fonciere_min=50000&valeur_fonciere_max=2000000&nb_resultat=5&ordering=-date_mutation`;

      const response = await axios.get(url, { timeout: 8000 });
      const data = response.data;

      if (data.results && data.results.length > 0) {
        for (const item of data.results) {
          // Filtrage : on garde seulement les biens avec les infos nécessaires
          if (
            item.valeur_fonciere &&
            item.surface_reelle_bati &&
            item.surface_reelle_bati > 15 &&
            item.valeur_fonciere > 30000
          ) {
            results.push(formatDVFProperty(item, city));
            if (results.length >= count) break;
          }
        }
      }

      usedCities.push(city.name);
    } catch (err) {
      console.warn(`⚠️ Impossible de récupérer DVF pour ${city.name}:`, err.message);
    }
  }

  // Si pas assez de résultats DVF, on complète avec des données réalistes générées
  if (results.length < count) {
    console.log(`ℹ️ DVF: ${results.length} résultats, complétion avec données générées...`);
    const needed = count - results.length;
    const generated = generateRealisticProperties(needed, usedCities);
    results.push(...generated);
  }

  cache.set(cacheKey, results);
  return results;
}

/**
 * Formate un résultat DVF brut en objet utilisable par le jeu
 */
function formatDVFProperty(item, city) {
  const type = item.type_local || "Appartement";
  const surface = Math.round(item.surface_reelle_bati || 60);
  const price = Math.round(item.valeur_fonciere);
  const rooms = item.nombre_pieces_principales || estimateRooms(surface);
  const bathrooms = estimateBathrooms(rooms);

  // Adresse approximative (DVF ne donne pas l'adresse exacte par privacy)
  const street = item.adresse_nom_voie
    ? `${item.adresse_numero || ""} ${item.adresse_type_voie || ""} ${item.adresse_nom_voie}`.trim()
    : null;

  return {
    id: `dvf_${item.id_mutation || Math.random().toString(36).substr(2, 9)}`,
    source: "dvf",
    type,
    price,
    city: city.name,
    address: street,
    surface,
    rooms: Math.min(rooms, 10),
    bathrooms,
    lat: city.lat + (Math.random() - 0.5) * 0.05,
    lon: city.lon + (Math.random() - 0.5) * 0.05,
    year: item.date_mutation ? new Date(item.date_mutation).getFullYear() : 2023,
    // Les photos seront ajoutées par le service Unsplash
    photos: [],
  };
}

/**
 * Génère des propriétés réalistes si DVF manque de données
 * Basé sur les prix moyens réels par ville
 */
function generateRealisticProperties(count, excludeCities = []) {
  const PRICE_PER_M2 = {
    Paris: { min: 7000, max: 15000 },
    Lyon: { min: 3500, max: 6000 },
    Marseille: { min: 2000, max: 4500 },
    Bordeaux: { min: 3000, max: 6000 },
    Toulouse: { min: 2500, max: 4500 },
    Nantes: { min: 2800, max: 5000 },
    Montpellier: { min: 2500, max: 4500 },
    Strasbourg: { min: 2500, max: 4500 },
    Lille: { min: 2000, max: 3800 },
    Rennes: { min: 2800, max: 5000 },
  };

  const results = [];
  const availableCities = CITIES.filter((c) => !excludeCities.includes(c.name));

  for (let i = 0; i < count; i++) {
    const city = availableCities[Math.floor(Math.random() * availableCities.length)] || CITIES[0];
    const type = PROPERTY_TYPES[Math.floor(Math.random() * PROPERTY_TYPES.length)];

    const surfaceMin = type === "Maison" ? 60 : 25;
    const surfaceMax = type === "Maison" ? 200 : 120;
    const surface = Math.floor(Math.random() * (surfaceMax - surfaceMin) + surfaceMin);

    const priceRange = PRICE_PER_M2[city.name] || { min: 2000, max: 5000 };
    const pricePerM2 = Math.floor(Math.random() * (priceRange.max - priceRange.min) + priceRange.min);
    const basePrice = surface * pricePerM2;
    // Variation aléatoire de ±15%
    const price = Math.round(basePrice * (0.85 + Math.random() * 0.3));

    const rooms = estimateRooms(surface);
    const bathrooms = estimateBathrooms(rooms);

    results.push({
      id: `gen_${i}_${Math.random().toString(36).substr(2, 9)}`,
      source: "generated",
      type,
      price,
      city: city.name,
      address: null,
      surface,
      rooms,
      bathrooms,
      lat: city.lat + (Math.random() - 0.5) * 0.08,
      lon: city.lon + (Math.random() - 0.5) * 0.08,
      year: 2022 + Math.floor(Math.random() * 2),
      photos: [],
    });
  }

  return results;
}

function estimateRooms(surface) {
  if (surface < 30) return 1;
  if (surface < 50) return 2;
  if (surface < 70) return 3;
  if (surface < 100) return 4;
  if (surface < 140) return 5;
  return Math.min(Math.floor(surface / 25), 10);
}

function estimateBathrooms(rooms) {
  if (rooms <= 2) return 1;
  if (rooms <= 4) return 1 + Math.floor(Math.random() * 2);
  return 2 + Math.floor(Math.random() * 2);
}

export { fetchDVFTransactions };
