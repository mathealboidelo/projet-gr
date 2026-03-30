import { useState, useCallback, useMemo } from "react";
import { formatPrice } from "../services/api.js";
import styles from "./PriceSlider.module.css";

// Fourchettes de prix selon la ville et le type
const CITY_RANGES = {
  Paris: { min: 100000, max: 3000000 },
  Lyon: { min: 50000, max: 1500000 },
  Marseille: { min: 40000, max: 1200000 },
  Bordeaux: { min: 50000, max: 1500000 },
  Toulouse: { min: 40000, max: 1000000 },
  Nantes: { min: 50000, max: 1200000 },
  Montpellier: { min: 40000, max: 1000000 },
  Strasbourg: { min: 40000, max: 1000000 },
  Lille: { min: 30000, max: 900000 },
  Rennes: { min: 50000, max: 1000000 },
  default: { min: 30000, max: 2000000 },
};

/**
 * Convertit une position de slider (0-100) en prix selon une échelle logarithmique
 * pour que le slider soit plus précis sur les petits prix
 */
function sliderToPrice(sliderVal, min, max) {
  const logMin = Math.log(min);
  const logMax = Math.log(max);
  const logVal = logMin + (sliderVal / 100) * (logMax - logMin);
  return Math.round(Math.exp(logVal) / 1000) * 1000;
}

function priceToSlider(price, min, max) {
  const logMin = Math.log(min);
  const logMax = Math.log(max);
  const logPrice = Math.log(Math.max(price, min));
  return ((logPrice - logMin) / (logMax - logMin)) * 100;
}

export default function PriceSlider({ property, value, onChange }) {
  const range = CITY_RANGES[property?.city] || CITY_RANGES.default;

  // Ajuste la fourchette selon la superficie
  const adjustedRange = useMemo(() => {
    const surface = property?.surface || 60;
    const type = property?.type || "Appartement";
    let min = range.min;
    let max = range.max;
    if (type === "Maison") {
      min = Math.max(min, 60000);
      max = Math.min(max * 1.2, 5000000);
    }
    return { min, max };
  }, [property, range]);

  const [sliderVal, setSliderVal] = useState(() => {
    // Valeur initiale au milieu de la fourchette log
    return 50;
  });

  const currentPrice = useMemo(() => {
    return sliderToPrice(sliderVal, adjustedRange.min, adjustedRange.max);
  }, [sliderVal, adjustedRange]);

  // Notifie le parent au changement
  const handleChange = useCallback(
    (e) => {
      const val = parseFloat(e.target.value);
      setSliderVal(val);
      const price = sliderToPrice(val, adjustedRange.min, adjustedRange.max);
      onChange(price);
    },
    [adjustedRange, onChange]
  );

  // Boutons +/- rapides
  const nudge = useCallback(
    (delta) => {
      setSliderVal((prev) => {
        const next = Math.min(100, Math.max(0, prev + delta));
        const price = sliderToPrice(next, adjustedRange.min, adjustedRange.max);
        onChange(price);
        return next;
      });
    },
    [adjustedRange, onChange]
  );

  const percent = sliderVal;

  return (
    <div className={styles.container}>
      {/* Prix affiché */}
      <div className={styles.priceDisplay}>
        <span className={styles.priceValue}>{formatPrice(currentPrice)}</span>
        <span className={styles.priceSub}>
          soit ~{Math.round(currentPrice / property.surface).toLocaleString("fr-FR")} €/m²
        </span>
      </div>

      {/* Slider */}
      <div className={styles.sliderWrap}>
        <button className={styles.nudge} onClick={() => nudge(-2)} title="Diminuer">−</button>

        <div className={styles.trackWrap}>
          <div className={styles.rangeLabel}>{formatPrice(adjustedRange.min)}</div>
          <div className={styles.sliderInner}>
            <div className={styles.track}>
              <div className={styles.fill} style={{ width: `${percent}%` }} />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={sliderVal}
              onChange={handleChange}
              className={styles.input}
            />
          </div>
          <div className={styles.rangeLabel}>{formatPrice(adjustedRange.max)}</div>
        </div>

        <button className={styles.nudge} onClick={() => nudge(2)} title="Augmenter">+</button>
      </div>

      {/* Boutons de saut rapide */}
      <div className={styles.quickBtns}>
        {[100000, 200000, 300000, 500000, 750000, 1000000].map((price) => {
          if (price < adjustedRange.min * 0.9 || price > adjustedRange.max * 1.1) return null;
          return (
            <button
              key={price}
              className={`${styles.quickBtn} ${Math.abs(currentPrice - price) < 10000 ? styles.quickBtnActive : ""}`}
              onClick={() => {
                const sv = priceToSlider(price, adjustedRange.min, adjustedRange.max);
                setSliderVal(sv);
                onChange(price);
              }}
            >
              {price >= 1000000 ? `${price / 1000000}M` : `${price / 1000}k`}
            </button>
          );
        })}
      </div>
    </div>
  );
}
