import express from "express";
import { fetchLBCProperties } from "../services/lbcService.js";
import { fetchPropertyPhotos } from "../services/unsplashService.js";
import NodeCache from "node-cache";

const router = express.Router();
const gameCache = new NodeCache({ stdTTL: 300 });

/**
 * GET /api/properties/game?count=5
 * Le prix est masqué côté client via priceToken (base64).
 */
router.get("/game", async (req, res) => {
  try {
    const count = Math.min(parseInt(req.query.count) || 5, 10);
    const cacheKey = `game_${count}_${Math.floor(Date.now() / 120_000)}`;

    let properties = gameCache.get(cacheKey);

    if (!properties) {
      console.log(`🔍 Chargement de ${count} annonces LBC...`);
      const ads = await fetchLBCProperties(count);

      // Complète les photos manquantes avec Unsplash
      // On ne limite PAS le nombre de photos — on passe tout ce que LBC donne
      const enriched = await Promise.all(
        ads.map(async (ad) => {
          if (ad.photos && ad.photos.length >= 2) {
            return ad; // LBC a déjà des photos → on les garde toutes
          }
          try {
            const fallback = await fetchPropertyPhotos(ad.type, 4);
            return { ...ad, photos: [...(ad.photos || []), ...fallback] };
          } catch {
            return ad;
          }
        })
      );

      properties = enriched;
      gameCache.set(cacheKey, properties);
    }

    const shuffled = [...properties].sort(() => Math.random() - 0.5);

    // Masque le prix — garde lat/lng pour la carte
    const sanitized = shuffled.map(({ price, url, ...rest }) => ({
      ...rest,
      priceToken: Buffer.from(price.toString()).toString("base64"),
      sourceUrl: url || null,
    }));

    res.json({ success: true, count: sanitized.length, properties: sanitized });
  } catch (err) {
    console.error("❌ Erreur /game:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/properties/reveal
 * Body: { priceToken, guess }
 */
router.post("/reveal", (req, res) => {
  const { priceToken, guess } = req.body;
  if (!priceToken || guess === undefined) {
    return res.status(400).json({ success: false, error: "priceToken et guess requis" });
  }
  try {
    const realPrice = parseInt(Buffer.from(priceToken, "base64").toString("utf8"));
    const guessPrice = parseInt(guess);
    if (isNaN(realPrice) || isNaN(guessPrice)) {
      return res.status(400).json({ success: false, error: "Prix invalide" });
    }
    const diff = Math.abs(realPrice - guessPrice);
    const diffPercent = (diff / realPrice) * 100;
    const score = calculateScore(diffPercent);
    res.json({
      success: true,
      realPrice,
      guess: guessPrice,
      diff,
      diffPercent: Math.round(diffPercent * 10) / 10,
      score,
      grade: getGrade(diffPercent),
    });
  } catch {
    res.status(400).json({ success: false, error: "Token invalide" });
  }
});

function calculateScore(d) {
  if (d <= 1)  return 1000;
  if (d <= 3)  return 950;
  if (d <= 5)  return 900;
  if (d <= 10) return 800;
  if (d <= 15) return 700;
  if (d <= 20) return 600;
  if (d <= 30) return 450;
  if (d <= 50) return 300;
  if (d <= 75) return 150;
  return 50;
}

function getGrade(d) {
  if (d <= 3)  return "🎯 Parfait !";
  if (d <= 10) return "🔥 Excellent !";
  if (d <= 20) return "👍 Bien joué !";
  if (d <= 40) return "😅 Pas mal...";
  return "😬 Aïe !";
}

export default router;
