/**
 * Service LBC — appelle le microservice Python lbc-scraper
 * qui utilise la lib Python `lbc` pour récupérer des annonces LeBonCoin.
 *
 * Le microservice Python tourne sur http://localhost:3002
 */

import axios from "axios";
import NodeCache from "node-cache";

const cache = new NodeCache({ stdTTL: 300 }); // Cache 5 min (annonces fraîches)

const LBC_SCRAPER_URL = process.env.LBC_SCRAPER_URL || "http://localhost:3002";

/**
 * Récupère des annonces immobilières depuis le microservice Python lbc-scraper.
 * @param {number} count - Nombre d'annonces souhaitées
 * @returns {Promise<Array>} Liste d'annonces formatées
 */
async function fetchLBCProperties(count = 10) {
  const cacheKey = `lbc_properties_${count}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    console.log("📦 LBC data from cache");
    return cached;
  }

  try {
    console.log(`🔍 Appel microservice LBC pour ${count} annonces...`);
    const response = await axios.get(`${LBC_SCRAPER_URL}/search`, {
      params: { count },
      timeout: 30_000, // 30s — le scraping peut prendre du temps
    });

    const { ads, errors } = response.data;

    if (errors && errors.length > 0) {
      errors.forEach((e) => console.warn(`⚠️ LBC erreur [${e.city}]: ${e.error}`));
    }

    if (!ads || ads.length === 0) {
      throw new Error("Aucune annonce retournée par le microservice LBC");
    }

    console.log(`✅ ${ads.length} annonces LBC récupérées`);
    cache.set(cacheKey, ads);
    return ads;

  } catch (err) {
    // Si le microservice Python est down, log clair
    if (err.code === "ECONNREFUSED") {
      console.error("❌ Microservice Python lbc-scraper non disponible sur", LBC_SCRAPER_URL);
      console.error("   → Lance-le avec : cd lbc-scraper && python main.py");
      throw new Error("Le service de récupération d'annonces est indisponible. Lance le microservice Python.");
    }
    console.error("❌ Erreur LBC service:", err.message);
    throw err;
  }
}

/**
 * Vérifie que le microservice Python est bien démarré
 */
async function checkLBCHealth() {
  try {
    const res = await axios.get(`${LBC_SCRAPER_URL}/health`, { timeout: 3000 });
    return res.data.status === "ok";
  } catch {
    return false;
  }
}

export { fetchLBCProperties, checkLBCHealth };
