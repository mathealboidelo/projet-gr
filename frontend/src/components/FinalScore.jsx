import { formatPrice } from "../services/api.js";
import styles from "./FinalScore.module.css";

const SCORE_TIERS = [
  { min: 4500, label: "Expert immobilier", emoji: "🏆", desc: "Tu devrais bosser dans l'immo !" },
  { min: 3500, label: "Très bon", emoji: "🥇", desc: "Tu connais bien les prix du marché." },
  { min: 2500, label: "Bien joué", emoji: "🥈", desc: "Pas mal du tout pour un amateur !" },
  { min: 1500, label: "Peut mieux faire", emoji: "🥉", desc: "Encore un peu d'entraînement..." },
  { min: 0, label: "Débutant", emoji: "😅", desc: "L'immobilier, c'est compliqué !" },
];

function getTier(totalScore) {
  return SCORE_TIERS.find((t) => totalScore >= t.min) || SCORE_TIERS[SCORE_TIERS.length - 1];
}

export default function FinalScore({ results, onRestart }) {
  const totalScore = results.reduce((s, r) => s + (r.score || 0), 0);
  const maxScore = results.length * 1000;
  const percent = Math.round((totalScore / maxScore) * 100);
  const tier = getTier(totalScore);

  const avgDiff = Math.round(
    results.reduce((s, r) => s + (r.diffPercent || 0), 0) / results.length
  );

  const bestRound = results.reduce((best, r) => (r.score > best.score ? r : best), results[0]);

  return (
    <div className={styles.container}>
      <div className={styles.bg} />

      <header className={styles.header}>
        <span className={styles.logo}>🏠 DevineLePrix</span>
      </header>

      <main className={styles.main}>
        {/* Hero score */}
        <div className={styles.hero}>
          <div className={styles.tierEmoji}>{tier.emoji}</div>
          <h1 className={styles.tierLabel}>{tier.label}</h1>
          <p className={styles.tierDesc}>{tier.desc}</p>

          <div className={styles.scoreBig}>
            <span className={styles.scoreNum}>{totalScore.toLocaleString("fr-FR")}</span>
            <span className={styles.scoreMax}>/ {maxScore.toLocaleString("fr-FR")} pts</span>
          </div>

          {/* Barre de progression circulaire simulée avec une barre */}
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${percent}%` }} />
          </div>
          <span className={styles.progressPct}>{percent}% de précision</span>
        </div>

        {/* Stats */}
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{avgDiff}%</span>
            <span className={styles.statLabel}>Écart moyen</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <span className={styles.statValue}>{results.length}</span>
            <span className={styles.statLabel}>Biens estimés</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <span className={styles.statValue}>{bestRound.score}</span>
            <span className={styles.statLabel}>Meilleur round</span>
          </div>
        </div>

        {/* Détail des rounds */}
        <div className={styles.rounds}>
          <h2 className={styles.roundsTitle}>Détail des rounds</h2>
          <div className={styles.roundsList}>
            {results.map((r, i) => {
              const isOver = r.guess > r.realPrice;
              return (
                <div key={i} className={styles.roundItem}>
                  <span className={styles.roundNum}>#{i + 1}</span>
                  <div className={styles.roundPrices}>
                    <span className={styles.roundGuess}>{formatPrice(r.guess)}</span>
                    <span className={styles.roundArrow}>→</span>
                    <span className={styles.roundReal}>{formatPrice(r.realPrice)}</span>
                  </div>
                  <span className={`${styles.roundDiff} ${isOver ? styles.over : styles.under}`}>
                    {isOver ? "+" : "-"}{r.diffPercent}%
                  </span>
                  <span className={styles.roundScore}>+{r.score} pts</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className={styles.actions}>
          <button className={styles.restartBtn} onClick={onRestart}>
            🔄 Rejouer
          </button>
        </div>
      </main>
    </div>
  );
}
