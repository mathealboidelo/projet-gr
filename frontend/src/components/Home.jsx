import styles from "./Home.module.css";

export default function Home({ onStart }) {
  return (
    <div className={styles.container}>
      <div className={styles.bg} />

      <header className={styles.header}>
        <span className={styles.logo}>🏠 DevineLePrix</span>
      </header>

      <main className={styles.main}>
        <div className={styles.badge}>Nouveau jeu immobilier</div>
        <h1 className={styles.title}>
          Combien vaut<br />
          <span className={styles.titleAccent}>cette maison ?</span>
        </h1>
        <p className={styles.subtitle}>
          5 biens immobiliers français réels. Des photos, la superficie, la ville.
          À toi d'estimer le prix au plus juste.
        </p>

        <div className={styles.features}>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>📍</span>
            <span>Vraies données DVF</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>⚡</span>
            <span>5 rounds</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon}>🎯</span>
            <span>Score sur 5000 pts</span>
          </div>
        </div>

        <button className={styles.cta} onClick={onStart}>
          Jouer maintenant
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <p className={styles.hint}>Gratuit · Sans inscription</p>
      </main>
    </div>
  );
}
