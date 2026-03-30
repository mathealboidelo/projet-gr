const BASE = "/api";

export async function fetchGameProperties(count = 5) {
  const res = await fetch(`${BASE}/properties/game?count=${count}`);
  if (!res.ok) throw new Error("Impossible de charger les propriétés");
  return res.json();
}

export async function revealPrice(priceToken, guess) {
  const res = await fetch(`${BASE}/properties/reveal`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ priceToken, guess }),
  });
  if (!res.ok) throw new Error("Erreur lors de la révélation");
  return res.json();
}

export function formatPrice(price) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(price);
}
