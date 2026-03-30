import { useState, useEffect, useCallback } from "react";
import { fetchGameProperties, revealPrice } from "../services/api.js";
import PropertyCard from "./PropertyCard.jsx";
import PriceInput from "./PriceInput.jsx";
import ResultScreen from "./ResultScreen.jsx";
import styles from "./Game.module.css";

const TOTAL_ROUNDS = 5;

export default function Game({ onGameEnd }) {
  const [properties, setProperties] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [guess, setGuess] = useState(null);
  const [result, setResult] = useState(null);
  const [allResults, setAllResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await fetchGameProperties(TOTAL_ROUNDS);
        setProperties(data.properties || []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const currentProperty = properties[currentIndex];

  const handleGuessChange = useCallback((value) => {
    setGuess(value);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!guess || !currentProperty || submitting) return;
    setSubmitting(true);
    try {
      const data = await revealPrice(currentProperty.priceToken, guess);
      setResult(data);
      setAllResults((prev) => [...prev, data]);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }, [guess, currentProperty, submitting]);

  const handleNext = useCallback(() => {
    const nextIndex = currentIndex + 1;
    if (nextIndex >= TOTAL_ROUNDS || nextIndex >= properties.length) {
      onGameEnd([...allResults]);
    } else {
      setCurrentIndex(nextIndex);
      setResult(null);
      setGuess(null);
    }
  }, [currentIndex, allResults, properties.length, onGameEnd]);

  const totalScore = allResults.reduce((sum, r) => sum + (r.score || 0), 0);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        <p>Chargement des annonces LeBonCoin…</p>
        <p className={styles.loadingHint}>Cela peut prendre quelques secondes</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <span>😕</span>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Réessayer</button>
      </div>
    );
  }

  if (!currentProperty) return null;

  return (
    <div className={styles.container}>
      {/* Header */}
      <header className={styles.header}>
        <span className={styles.logo}>🏠 DevineLePrix</span>
        <div className={styles.progress}>
          <div className={styles.progressSteps}>
            {Array.from({ length: TOTAL_ROUNDS }).map((_, i) => (
              <div
                key={i}
                className={`${styles.step} ${i < currentIndex ? styles.stepDone : ""} ${i === currentIndex ? styles.stepCurrent : ""}`}
              />
            ))}
          </div>
          <span className={styles.progressText}>{currentIndex + 1} / {TOTAL_ROUNDS}</span>
        </div>
        <div className={styles.scoreChip}>⭐ {totalScore.toLocaleString("fr-FR")} pts</div>
      </header>

      <main className={styles.main}>
        <PropertyCard property={currentProperty} />

        {!result ? (
          <div className={styles.guessZone}>
            <h2 className={styles.guessTitle}>À combien estimez-vous ce bien ?</h2>
            <PriceInput
              property={currentProperty}
              value={guess}
              onChange={handleGuessChange}
            />
            <button
              className={styles.submitBtn}
              onClick={handleSubmit}
              disabled={!guess || submitting}
            >
              {submitting ? "Vérification…" : "Valider mon estimation"}
            </button>
          </div>
        ) : (
          <ResultScreen
            result={result}
            isLast={currentIndex + 1 >= Math.min(TOTAL_ROUNDS, properties.length)}
            onNext={handleNext}
          />
        )}
      </main>
    </div>
  );
}
