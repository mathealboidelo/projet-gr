# 🏠 Devine le Prix

Jeu web immobilier : devine le prix d'un bien à partir de ses photos, sa superficie, sa ville et son nombre de pièces.
Les annonces proviennent de **LeBonCoin** via la lib Python [`lbc`](https://github.com/etienne-hd/lbc).

## Stack technique

| Couche | Techno |
|--------|--------|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Scraper | Python + Flask + lib `lbc` |
| Photos (fallback) | Unsplash API |

---

## 🚀 Lancement (3 terminaux)

### Terminal 1 — Microservice Python (scraper LBC)

```bash
cd lbc-scraper
python -m venv venv
source venv/bin/activate      # Windows : venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python main.py
```
Démarre sur http://localhost:3002

### Terminal 2 — Backend Node.js

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
Démarre sur http://localhost:3001

### Terminal 3 — Frontend React

```bash
cd frontend
npm install
npm run dev
```
Ouvre http://localhost:5173

---

## ⚠️ Problème 403 / Datadome

LeBonCoin utilise Datadome. Si tu as des erreurs 403, configure un proxy résidentiel français dans lbc-scraper/.env :

```
PROXY_HOST=ton.proxy.ip
PROXY_PORT=12345
PROXY_USERNAME=user
PROXY_PASSWORD=pass
```

---

## 🔑 Clé Unsplash (optionnelle)

En cas d'absence de photos LBC, Unsplash prend le relais.
Crée une clé sur https://unsplash.com/developers et ajoute-la dans backend/.env.
