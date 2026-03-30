import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import propertiesRouter from "./routes/properties.js";
import { checkLBCHealth } from "./services/lbcService.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.use("/api/properties", propertiesRouter);

app.get("/api/health", async (req, res) => {
  const lbcOk = await checkLBCHealth();
  res.json({
    status: "ok",
    message: "Devine le Prix API is running 🏠",
    lbc_scraper: lbcOk ? "✅ connecté" : "❌ non disponible (lance lbc-scraper/main.py)",
  });
});

app.listen(PORT, async () => {
  console.log(`✅ Serveur Node.js démarré sur http://localhost:${PORT}`);
  const lbcOk = await checkLBCHealth();
  if (lbcOk) {
    console.log("✅ Microservice Python LBC connecté");
  } else {
    console.warn("⚠️  Microservice Python LBC non disponible !");
    console.warn("   → Lance : cd lbc-scraper && pip install -r requirements.txt && python main.py");
  }
});
