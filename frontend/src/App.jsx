import { useState, useCallback } from "react";
import Home from "./components/Home.jsx";
import Game from "./components/Game.jsx";
import FinalScore from "./components/FinalScore.jsx";

export default function App() {
  const [screen, setScreen] = useState("home"); // home | game | final
  const [finalResults, setFinalResults] = useState(null);

  const startGame = useCallback(() => setScreen("game"), []);

  const endGame = useCallback((results) => {
    setFinalResults(results);
    setScreen("final");
  }, []);

  const restart = useCallback(() => {
    setFinalResults(null);
    setScreen("home");
  }, []);

  return (
    <>
      {screen === "home" && <Home onStart={startGame} />}
      {screen === "game" && <Game onGameEnd={endGame} />}
      {screen === "final" && <FinalScore results={finalResults} onRestart={restart} />}
    </>
  );
}
