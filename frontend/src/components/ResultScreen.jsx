import { formatPrice } from "../services/api.js";
import styles from "./ResultScreen.module.css";

export default function ResultScreen({ result, isLast, onNext }) {
  const { realPrice, guess, diff, diffPercent, score, grade } = result;
  const isOver = guess > realPrice;
  const diffDir = isOver ? "trop haut" : "trop bas";

  // Couleur selon précision
  const scoreColor =
    score >= 900 ? "green" : score >= 600 ? "yellow" : score >= 300 ? "orange" : "red";

  return (
    <div className={styles.container}>
      {/* Grade */}
      <div className={styles.grade}>{grade}</div>

      {/* Prix réel vs estimation */}
      <div className={styles.comparison}>
        <div className={styles.compItem}>
          <span className={styles.compLabel}>Ton estimation</span>
          <span className={`${styles.compValue} ${styles.guess}`}>{formatPrice(guess)}</span>
        </div>
        <div className={styles.compDivider}>vs</div>
        <div className={styles.compItem}>
          <span className={styles.compLabel}>Prix réel</span>
          <span className={`${styles.compValue} ${styles.real}`}>{formatPrice(realPrice)}</span>
        </div>
      </div>

      {/* Écart */}
      <div className={styles.diffRow}>
        <span className={`${styles.diffBadge} ${styles[isOver ? "diffOver" : "diffUnder"]}`}>
          {isOver ? "▲" : "▼"} {formatPrice(diff)} {diffDir}
        </span>
        <span className={styles.diffPct}>({diffPercent}%)</span>
      </div>

      {/* Barre de score */}
      <div className={styles.scoreSection}>
        <div className={styles.scoreBar}>
          <div
            className={`${styles.scoreFill} ${styles[`score_${scoreColor}`]}`}
            style={{ width: `${(score / 1000) * 100}%` }}
          />
        </div>
        <div className={styles.scoreNum}>
          <span className={styles.scoreLabel}>Points gagnés</span>
          <span className={`${styles.scoreValue} ${styles[`score_${scoreColor}`]}`}>
            +{score}
          </span>
        </div>
      </div>

      {/* Bouton suivant */}
      <button className={styles.nextBtn} onClick={onNext}>
        {isLast ? "Voir mon score final 🏆" : "Bien suivant →"}
      </button>
    </div>
  );
}
