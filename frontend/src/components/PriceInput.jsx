import { useState, useCallback, useRef, useEffect } from "react";
import { formatPrice } from "../services/api.js";
import styles from "./PriceInput.module.css";

// Suggestions rapides selon la ville et le type
const QUICK_AMOUNTS = [
  50_000, 100_000, 150_000, 200_000, 250_000,
  300_000, 400_000, 500_000, 600_000, 750_000,
  1_000_000, 1_500_000, 2_000_000,
];

function formatRaw(val) {
  // Affiche le nombre brut avec des espaces : "350 000"
  if (!val && val !== 0) return "";
  return parseInt(val).toLocaleString("fr-FR");
}

export default function PriceInput({ property, value, onChange }) {
  const [raw, setRaw] = useState(""); // texte dans l'input (avec espaces)
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  // Initialise à vide
  useEffect(() => {
    setRaw("");
  }, [property?.id]);

  // Parsing : enlève tout sauf les chiffres
  const parseInput = (str) => {
    const digits = str.replace(/\D/g, "");
    return digits ? parseInt(digits) : null;
  };

  const handleChange = useCallback(
    (e) => {
      const digits = e.target.value.replace(/\D/g, "");
      // Formatte en temps réel avec des espaces
      const formatted = digits ? parseInt(digits).toLocaleString("fr-FR") : "";
      setRaw(formatted);
      const price = digits ? parseInt(digits) : null;
      onChange(price);
    },
    [onChange]
  );

  const handleQuick = useCallback(
    (amount) => {
      setRaw(formatRaw(amount));
      onChange(amount);
      inputRef.current?.focus();
    },
    [onChange]
  );

  const pricePerM2 = value && property?.surface
    ? Math.round(value / property.surface)
    : null;

  // Filtre les suggestions selon la fourchette probable
  const suggestions = QUICK_AMOUNTS.filter((a) => {
    const city = property?.city;
    // Fourchettes grossières par ville
    const mins = { Paris: 150_000, Lyon: 80_000, Marseille: 60_000 };
    const maxs = { Paris: 3_000_000, Lyon: 1_500_000, Marseille: 1_200_000 };
    const min = mins[city] || 50_000;
    const max = maxs[city] || 2_000_000;
    return a >= min * 0.5 && a <= max * 1.2;
  });

  return (
    <div className={styles.container}>
      {/* Champ de saisie principal */}
      <div className={`${styles.inputWrap} ${focused ? styles.focused : ""} ${value ? styles.hasValue : ""}`}>
        <div className={styles.inputInner}>
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            placeholder="Entrez votre estimation…"
            value={raw}
            onChange={handleChange}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className={styles.input}
            autoComplete="off"
          />
          <span className={styles.currency}>€</span>
        </div>
        {value && (
          <button
            className={styles.clear}
            onClick={() => { setRaw(""); onChange(null); }}
            tabIndex={-1}
          >✕</button>
        )}
      </div>

      {/* Prix au m² calculé en temps réel */}
      {pricePerM2 && (
        <p className={styles.perM2}>
          soit environ <strong>{pricePerM2.toLocaleString("fr-FR")} €/m²</strong>
        </p>
      )}

      {/* Boutons de montants rapides */}
      <div className={styles.quickSection}>
        <p className={styles.quickLabel}>Montants rapides</p>
        <div className={styles.quickGrid}>
          {suggestions.map((amount) => {
            const isActive = value && Math.abs(value - amount) < 1000;
            const label = amount >= 1_000_000
              ? `${(amount / 1_000_000).toLocaleString("fr-FR")}M €`
              : `${(amount / 1_000).toLocaleString("fr-FR")}k €`;
            return (
              <button
                key={amount}
                className={`${styles.quickBtn} ${isActive ? styles.quickActive : ""}`}
                onClick={() => handleQuick(amount)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
