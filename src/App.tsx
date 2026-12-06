import { useEffect, useMemo, useRef, useState } from "react";
import { Howl } from "howler";

type Player = { id: string; name: string; avatar: number; score: number };
type GameId = "blind" | "charades" | "snake" | "color" | "donkey" | "who" | "quickfire" | "mind" | "memory" | "draw" | "hot";
type Screen = "splash" | "home" | "players" | "config" | "selection" | "dashboard" | "game" | "result" | "leaderboard";
type Asset = { path: string; filename: string; format: string; width: number | null; height: number | null; suitable: boolean };
type Manifest = { images: Asset[]; music: { path: string; filename: string }[] };

const GAMES: { id: GameId; name: string; min: number; color: string; icon: string; description: string }[] = [
  { id: "blind", name: "Blind Imposter", min: 3, color: "#8b5cf6", icon: "🕵️", description: "Find the player who doesn't know the word." },
  { id: "charades", name: "Charades", min: 2, color: "#f97316", icon: "🎭", description: "Act it out before the clock runs out." },
  { id: "snake", name: "Image-Powered Snake & Ladder", min: 2, color: "#22c55e", icon: "🐍", description: "Race across a board of image events." },
  { id: "color", name: "Color Clash", min: 2, color: "#ec4899", icon: "🌈", description: "Play physically, then record final places." },
  { id: "donkey", name: "Donkey", min: 2, color: "#eab308", icon: "🐴", description: "Play physically, then record final places." },
  { id: "who", name: "Who Am I?", min: 2, color: "#06b6d4", icon: "❓", description: "Guess the identity hidden from you." },
  { id: "quickfire", name: "Quickfire", min: 2, color: "#ef4444", icon: "⚡", description: "Fast medium-level general knowledge." },
  { id: "mind", name: "Mind Games", min: 2, color: "#14b8a6", icon: "🧠", description: "Predict, bluff, and read the room." },
  { id: "memory", name: "Memory Mayhem", min: 2, color: "#6366f1", icon: "🧩", description: "Remember ever-growing image sequences." },
  { id: "draw", name: "Draw & Guess", min: 2, color: "#a3e635", icon: "✏️", description: "Draw on paper while the phone hosts." },
  { id: "hot", name: "Hot & Cold", min: 2, color: "#fb923c", icon: "🔥", description: "Guess a secret word held by the host." },
];

const quickQuestions = [
  ["Which planet is known as the Red Planet?", ["Mars"]],
  ["What is the largest organ in the human body?", ["Skin", "The skin"]],
  ["Who wrote The Alchemist?", ["Paulo Coelho"]],
  ["What is the capital of Canada?", ["Ottawa"]],
  ["How many continents are there?", ["7", "Seven"]],
  ["Which element has the chemical symbol Au?", ["Gold"]],
  ["Who painted The Persistence of Memory?", ["Salvador Dali", "Salvador Dalí"]],
  ["In which sport is a shuttlecock used?", ["Badminton"]],
  ["What is 12 squared?", ["144"]],
  ["Which ocean is the largest?", ["Pacific", "The Pacific", "Pacific Ocean"]],
  ["What gas do plants absorb from the atmosphere?", ["Carbon dioxide", "Co2"]],
  ["Who developed the theory of relativity?", ["Albert Einstein", "Einstein"]],
] as [string, string[]][];

const drawWords = ["volcano", "roller coaster", "astronaut", "chandelier", "snowboard", "time machine"];
const whoNames = ["Lionel Messi", "A Pokemon Pikachu", "Sherlock Holmes", "Marie Curie", "Spider-Man", "Taylor Swift"];

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const placementPoints = [100, 75, 55, 40, 30, 25, 20, 15, 10, 5];

function ranking(players: Player[], scores: Record<string, number>) {
  return [...players].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0));
}

function readSaved<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}

export default function App() {
  const [manifest, setManifest] = useState<Manifest>({ images: [], music: [] });
  const [screen, setScreen] = useState<Screen>("splash");
  const [players, setPlayers] = useState<Player[]>(() => readSaved("random.players", [
    { id: "p1", name: "Player 1", avatar: 0, score: 0 },
  ]));
  const [excluded, setExcluded] = useState<GameId[]>([]);
  const [queue, setQueue] = useState<GameId[]>(() => readSaved<GameId[]>("random.queue", []));
  const [gameIndex, setGameIndex] = useState(() => readSaved<number>("random.game-index", 0));
  const [leaderboard, setLeaderboard] = useState<Record<string, number>>({});
  const [resultScores, setResultScores] = useState<Record<string, number>>({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const musicRef = useRef<Howl | null>(null);

  useEffect(() => {
    fetch("/assets-manifest.json").then((r) => r.ok ? r.json() : null).then((data) => data && setManifest(data)).catch(() => {});
  }, []);
  useEffect(() => { localStorage.setItem("random.players", JSON.stringify(players)); }, [players]);
  useEffect(() => {
    const initial = readSaved<Record<string, number>>("random.session-scores", {});
    setLeaderboard(initial);
  }, []);
  useEffect(() => { localStorage.setItem("random.queue", JSON.stringify(queue)); }, [queue]);
  useEffect(() => { localStorage.setItem("random.game-index", JSON.stringify(gameIndex)); }, [gameIndex]);
  useEffect(() => {
    if (muted || manifest.music.length === 0) { musicRef.current?.pause(); return; }
    if (screen !== "splash" && !musicRef.current) {
      const track = manifest.music[Math.floor(Math.random() * manifest.music.length)];
      musicRef.current = new Howl({ src: [`/${track.path}`], loop: true, volume });
      musicRef.current.play();
    }
  }, [manifest, muted, screen]);
  useEffect(() => () => { musicRef.current?.stop(); }, []);

  const eligible = GAMES.filter((game) => players.length >= game.min && !excluded.includes(game.id));
  const currentGame = GAMES.find((game) => game.id === queue[gameIndex]);

  useEffect(() => {
    if (screen === "splash") {
      const timer = setTimeout(() => setScreen("home"), 1400);
      return () => clearTimeout(timer);
    }
  }, [screen]);

  function startSession() {
    if (eligible.length < 5) return;
    const selected = shuffle(eligible).slice(0, 5).map((game) => game.id);
    setQueue(selected);
    setGameIndex(0);
    setLeaderboard(Object.fromEntries(players.map((player) => [player.id, 0])));
    localStorage.setItem("random.session-scores", JSON.stringify(Object.fromEntries(players.map((player) => [player.id, 0]))));
    setScreen("selection");
  }

  function confirmGameResult(scores: Record<string, number>) {
    const ordered = [...players].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0));
    const placements = Object.fromEntries(ordered.map((player, index) => [player.id, placementPoints[index] ?? 5]));
    const next = { ...leaderboard };
    ordered.forEach((player) => { next[player.id] = (next[player.id] ?? 0) + placements[player.id]; });
    setResultScores(placements);
    setLeaderboard(next);
    localStorage.setItem("random.session-scores", JSON.stringify(next));
  }

  function manualPlacementResult() {
    setScreen("result");
  }

  function finishGamePlacements(order: Player[]) {
    const gameScores = Object.fromEntries(order.map((player, index) => [player.id, placementPoints[index] ? placementPoints[index] : 5]));
    confirmGameResult(gameScores);
  }

  function nextGame() {
    if (gameIndex + 1 >= queue.length) setScreen("leaderboard");
    else {
      setGameIndex((value) => value + 1);
      setScreen("dashboard");
    }
  }

  if (screen === "splash") return <main className="splash"><div className="logo-mark">R</div><h1>RANDOM</h1><p>THE PARTY STARTS HERE</p></main>;

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setScreen("home")}>RANDOM</button>
        <button className="icon-button" aria-label="Settings" onClick={() => setSettingsOpen(true)}>⚙</button>
      </header>

      {screen === "home" && (
        <HomeScreen manifest={manifest} onPlayers={() => setScreen("players")} onConfig={() => setScreen("config")} />
      )}
      {screen === "players" && (
        <PlayerScreen players={players} manifest={manifest} onChange={setPlayers} onContinue={() => setScreen("config")} />
      )}
      {screen === "config" && (
        <ConfigScreen players={players} excluded={excluded} setExcluded={setExcluded} eligible={eligible} onStart={startSession} />
      )}
      {screen === "selection" && (
        <SelectionScreen queue={queue} onStart={() => setScreen("dashboard")} />
      )}
      {screen === "dashboard" && currentGame && (
        <DashboardScreen game={currentGame} queue={queue} index={gameIndex} players={players} leaderboard={leaderboard} onPlay={() => setScreen("game")} />
      )}
      {screen === "game" && currentGame && (
        <GameScreen game={currentGame} players={players} manifest={manifest} onComplete={(scores) => { confirmGameResult(scores); setScreen("result"); }} />
      )}
      {screen === "result" && (
        <ResultScreen players={players} scores={resultScores} onNext={nextGame} onCorrect={finishGamePlacements} />
      )}
      {screen === "leaderboard" && (
        <LeaderboardScreen players={ranking(players, leaderboard)} leaderboard={leaderboard} onHome={() => setScreen("home")} />
      )}

      {settingsOpen && (
        <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}>
          <div className="settings-card" onClick={(event) => event.stopPropagation()}>
            <h2>Sound settings</h2>
            <label><span>Music</span><button className="toggle" onClick={() => setMuted(!muted)}>{muted ? "OFF" : "ON"}</button></label>
            <label><span>Music volume</span><input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => { const value = Number(event.target.value); setVolume(value); musicRef.current?.volume(value); }} /></label>
            <button className="primary" onClick={() => setSettingsOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </main>
  );
}

function HomeScreen({ manifest, onPlayers, onConfig }: { manifest: Manifest; onPlayers: () => void; onConfig: () => void }) {
  const hero = manifest.images[0];
  return (
    <section className="home">
      <div className="hero" style={hero ? { backgroundImage: `linear-gradient(135deg, rgba(8,17,31,.25), rgba(8,17,31,.92)), url(/${hero.path})` } : undefined}>
        <p className="eyebrow">LOCAL PARTY COMPANION</p>
        <h1>Bring the group.<br /><span>We bring the chaos.</span></h1>
        <button className="primary large" onClick={onConfig}>Start New Game <b>→</b></button>
        <button className="text-button" onClick={onPlayers}>Manage players</button>
      </div>
      <h2 className="section-title">The collection</h2>
      <div className="game-strip">
        {GAMES.map((game) => (
          <article className="mini-card" key={game.id} style={{ "--accent": game.color } as React.CSSProperties}>
            <span>{game.icon}</span><strong>{game.name}</strong>
          </article>
        ))}
      </div>
    </section>
  );
}

function PlayerScreen({ players, manifest, onChange, onContinue }: { players: Player[]; manifest: Manifest; onChange: (players: Player[]) => void; onContinue: () => void }) {
  function update(index: number, name: string) {
    onChange(players.map((player, i) => i === index ? { ...player, name } : player));
  }
  function add() {
    if (players.length >= 10) return;
    const id = `p${Date.now()}`;
    onChange([...players, { id, name: "", avatar: players.length % Math.max(1, manifest.images.length), score: 0 }]);
  }
  const invalid = players.length < 2 || players.length > 10 || players.some((player) => !player.name.trim()) ||
    new Set(players.map((player) => player.name.trim().toLowerCase())).size !== players.length;
  return (
    <section className="panel">
      <p className="eyebrow">PLAYERS</p><h1>Who's playing?</h1>
      <div className="player-list">
        {players.map((player, index) => (
          <div className="player-row" key={player.id}>
            <button className="avatar" onClick={() => onChange(players.map((p, i) => i === index ? { ...p, avatar: (p.avatar + 1) % Math.max(1, manifest.images.length) } : p))}>
              {manifest.images[player.avatar] ? <img src={`/${manifest.images[player.avatar].path}`} alt="" /> : <span>{index + 1}</span>}
            </button>
            <input value={player.name} placeholder={`Player ${index + 1}`} onChange={(event) => update(index, event.target.value)} />
            {players.length > 2 && <button className="remove" onClick={() => onChange(players.filter((_, i) => i !== index))}>×</button>}
          </div>
        ))}
      </div>
      {players.length < 10 && <button className="secondary" onClick={add}>+ Add player</button>}
      <button className="primary bottom-action" disabled={invalid} onClick={onContinue}>Continue</button>
    </section>
  );
}

function ConfigScreen({ players, excluded, setExcluded, eligible, onStart }: { players: Player[]; excluded: GameId[]; setExcluded: (value: GameId[]) => void; eligible: typeof GAMES; onStart: () => void }) {
  function toggle(id: GameId) { setExcluded(excluded.includes(id) ? excluded.filter((item) => item !== id) : [...excluded, id]); }
  return (
    <section className="panel">
      <p className="eyebrow">SESSION SETUP</p><h1>Choose the chaos</h1>
      <div className="config-summary"><strong>{eligible.length}</strong><span>eligible games</span><strong>{players.length}</strong><span>players</span></div>
      <h3>Exclude games</h3>
      <div className="exclude-grid">
        {GAMES.map((game) => (
          <button key={game.id} className={excluded.includes(game.id) ? "excluded" : ""} onClick={() => toggle(game.id)} style={{ "--accent": game.color } as React.CSSProperties}>
            <span>{game.icon}</span><small>{game.name}</small>
          </button>
        ))}
      </div>
      {eligible.length < 5 && <p className="warning">Only {eligible.length} eligible games remain. Lower exclusions or add eligible player counts.</p>}
      <button className="primary bottom-action" disabled={eligible.length < 5} onClick={onStart}>Randomly select 5</button>
    </section>
  );
}

function SelectionScreen({ queue, onStart }: { queue: GameId[]; onStart: () => void }) {
  return (
    <section className="panel selection">
      <p className="eyebrow">TONIGHT'S LINEUP</p><h1>Your five games</h1>
      <div className="lineup">
        {queue.map((id, index) => {
          const game = GAMES.find((item) => item.id === id)!;
          return <article key={id} style={{ "--accent": game.color } as React.CSSProperties}><b>{index + 1}</b><span>{game.icon}</span><div><strong>{game.name}</strong><small>{game.description}</small></div></article>;
        })}
      </div>
      <button className="primary bottom-action" onClick={onStart}>Start session</button>
    </section>
  );
}

function DashboardScreen({ game, queue, index, players, leaderboard, onPlay }: { game: typeof GAMES[number]; queue: GameId[]; index: number; players: Player[]; leaderboard: Record<string, number>; onPlay: () => void }) {
  return (
    <section className="panel dashboard">
      <div className="progress-row"><span>GAME {index + 1} OF 5</span><div>{queue.map((_, i) => <b key={i} className={i <= index ? "active" : ""}>{i + 1}</b>)}</div></div>
      <article className="current-game" style={{ "--accent": game.color } as React.CSSProperties}>
        <span className="game-icon">{game.icon}</span>
        <p>UP NEXT</p><h1>{game.name}</h1><p>{game.description}</p>
      </article>
      <div className="session-leaderboard">
        <h3>Session leaderboard</h3>
        {ranking(players, leaderboard).slice(0, 5).map((player, i) => (
          <div key={player.id}><b>{i + 1}</b><span>{player.name}</span><strong>{leaderboard[player.id] ?? 0}</strong></div>
        ))}
      </div>
      <button className="primary bottom-action" onClick={onPlay}>Play {game.name}</button>
    </section>
  );
}

function ResultScreen({ players, scores, onNext, onCorrect }: { players: Player[]; scores: Record<string, number>; onNext: () => void; onCorrect: (order: Player[]) => void }) {
  const ordered = ranking(players, scores);
  return (
    <section className="panel result">
      <p className="eyebrow">GAME COMPLETE</p><h1>Results</h1>
      <div className="podium">
        {ordered.slice(0, 3).map((player, i) => <div className={`place place-${i + 1}`} key={player.id}><span>{i + 1}</span><strong>{player.name}</strong><small>{scores[player.id]} pts</small></div>)}
      </div>
      <h3>Session points awarded</h3>
      <div className="points-list">{ordered.map((player, i) => <div key={player.id}><span>{i + 1}. {player.name}</span><b>+{placementPoints[i] ?? 5}</b></div>)}</div>
      <button className="primary bottom-action" onClick={onNext}>Continue</button>
      {Object.keys(scores).length === 0 && <button className="secondary" onClick={() => onCorrect(players)}>Review placements</button>}
    </section>
  );
}

function LeaderboardScreen({ players, leaderboard, onHome }: { players: Player[]; leaderboard: Record<string, number>; onHome: () => void }) {
  return (
    <section className="panel finale">
      <p className="eyebrow">SESSION COMPLETE</p><h1>Final leaderboard</h1>
      <div className="winner-card"><span>🏆</span><p>WINNER</p><h2>{players[0]?.name}</h2><strong>{leaderboard[players[0]?.id] ?? 0} points</strong></div>
      <div className="final-list">{players.map((player, i) => <div key={player.id}><b>{i + 1}</b><span>{player.name}</span><strong>{leaderboard[player.id] ?? 0}</strong></div>)}</div>
      <button className="primary bottom-action" onClick={onHome}>Back to home</button>
    </section>
  );
}

function GameScreen({ game, players, manifest, onComplete }: { game: typeof GAMES[number]; players: Player[]; manifest: Manifest; onComplete: (scores: Record<string, number>) => void }) {
  switch (game.id) {
    case "blind": return <BlindImposter players={players} onComplete={onComplete} />;
    case "charades": return <Charades players={players} onComplete={onComplete} />;
    case "snake": return <SnakeLadder players={players} manifest={manifest} onComplete={onComplete} />;
    case "color":
    case "donkey": return <PlacementGame game={game} players={players} onComplete={onComplete} />;
    case "who": return <WhoAmI players={players} onComplete={onComplete} />;
    case "quickfire": return <Quickfire players={players} onComplete={onComplete} />;
    case "mind": return <MindGames players={players} onComplete={onComplete} />;
    case "memory": return <MemoryMayhem players={players} manifest={manifest} onComplete={onComplete} />;
    case "draw": return <DrawGuess players={players} onComplete={onComplete} />;
    case "hot": return <HotCold players={players} onComplete={onComplete} />;
  }
}

function PrivateReveal({ title, name, children, onHide }: { title: string; name: string; children: React.ReactNode; onHide: () => void }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="private-reveal">
      <p className="eyebrow">{title}</p><h1>{name}</h1>
      {shown ? <><div className="secret-card">{children}</div><button className="primary" onClick={() => { setShown(false); onHide(); }}>Hide & pass phone</button></> :
        <button className="reveal-button" onClick={() => setShown(true)}>Tap to reveal privately</button>}
    </div>
  );
}

function PlacementGame({ game, players, onComplete }: { game: typeof GAMES[number]; players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const [positions, setPositions] = useState<(string | "")[]>(players.map(() => ""));
  function setPosition(positionIndex: number, playerId: string) {
    setPositions((old) => {
      const next = [...old];
      next[positionIndex] = playerId;
      return next;
    });
  }
  const valid = positions.every(Boolean) && new Set(positions).size === players.length;
  function confirm() {
    const scores = Object.fromEntries(players.map((player) => [player.id, 0]));
    positions.forEach((id, index) => { scores[id] = placementPoints[index] ?? 5; });
    onComplete(scores);
  }
  return (
    <section className="panel game-panel">
      <p className="eyebrow">FINAL PLACEMENTS</p><h1>{game.name}</h1>
      <p>Assign each finishing position.</p>
      <div className="placement-list">
        {positions.map((value, index) => (
          <label key={index}><b>{index + 1}</b><select value={value} onChange={(event) => setPosition(index, event.target.value)}>
            <option value="">Choose player</option>{players.map((player) => <option key={player.id} value={player.id} disabled={positions.includes(player.id) && value !== player.id}>{player.name}</option>)}
          </select></label>
        ))}
      </div>
      <button className="primary bottom-action" disabled={!valid} onClick={confirm}>Confirm & award points</button>
    </section>
  );
}

function BlindImposter({ players, onComplete }: { players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const words = ["Mango", "Naruto", "Football", "Mumbai", "Volcano", "Spider-Man"];
  const [round, setRound] = useState(0);
  const [reveal, setReveal] = useState(0);
  const [imposterIndex, setImposterIndex] = useState(() => Math.floor(Math.random() * players.length));
  const [phase, setPhase] = useState<"reveal" | "vote" | "result">("reveal");
  const [scores, setScores] = useState<Record<string, number>>(Object.fromEntries(players.map((p) => [p.id, 0])));
  const word = words[round % words.length];
  function finishVote(votedPlayerId: string) {
    const next = { ...scores };
    if (votedPlayerId === players[imposterIndex].id) {
      players.forEach((p) => { if (p.id !== players[imposterIndex].id) next[p.id] = (next[p.id] ?? 0) + 3; });
    } else next[players[imposterIndex].id] = (next[players[imposterIndex].id] ?? 0) + 5;
    setScores(next);
    setPhase("result");
  }
  function nextRound() {
    if (round + 1 >= 4) onComplete(scores);
    else {
      setRound((value) => value + 1);
      setReveal(0);
      setImposterIndex(Math.floor(Math.random() * players.length));
      setPhase("reveal");
    }
  }
  if (phase === "reveal") return (
    <section className="panel game-panel">
      <p className="eyebrow">ROUND {round + 1} OF 4</p>
      {reveal < players.length ? <PrivateReveal title="PRIVATE ASSIGNMENT" name={players[reveal].name} onHide={() => { if (reveal + 1 >= players.length) setPhase("vote"); setReveal((value) => value + 1); }}>
        {reveal === imposterIndex ? <><small>YOUR ROLE</small><h2>IMPOSTER</h2><p>The category is Objects.</p></> : <><small>SECRET WORD</small><h2>{word}</h2></>}
      </PrivateReveal> : null}
    </section>
  );
  if (phase === "vote") return (
    <section className="panel game-panel"><p className="eyebrow">DISCUSSION</p><h1>Who is the imposter?</h1><p>Discuss, then vote once.</p><div className="choice-grid">{players.map((p) => <button key={p.id} onClick={() => finishVote(p.id)}>{p.name}</button>)}</div></section>
  );
  return (
    <section className="panel game-panel"><p className="eyebrow">ROUND RESULT</p><h1>{players[imposterIndex].name} was the imposter</h1><button className="primary bottom-action" onClick={nextRound}>{round + 1 >= 4 ? "See final placements" : "Next round"}</button></section>
  );
}

function Charades({ players, onComplete }: { players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const prompts = ["Airplane", "Making tea", "Dancing", "Lion"];
  const [round, setRound] = useState(0);
  const [seconds, setSeconds] = useState(60);
  const [running, setRunning] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>(Object.fromEntries(players.map((p) => [p.id, 0])));
  useEffect(() => {
    if (!running || seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [running, seconds]);
  const actor = players[round % players.length];
  function mark(correct: boolean) {
    if (correct) setScores((old) => ({ ...old, [actor.id]: (old[actor.id] ?? 0) + 10 }));
  }
  function next(correct: boolean) {
    const nextScores = correct ? { ...scores, [actor.id]: (scores[actor.id] ?? 0) + 10 } : scores;
    if (round + 1 >= 4) onComplete(nextScores);
    else { setScores(nextScores); setRound((value) => value + 1); setSeconds(60); setRunning(false); }
  }
  return (
    <section className="panel game-panel">
      <p className="eyebrow">ROUND {round + 1} OF 4 · {actor.name}</p>
      <div className={`timer ${seconds <= 10 ? "danger" : ""}`}>{seconds}s</div>
      <PrivateReveal title="ACTING PROMPT" name={actor.name} onHide={() => setRunning(true)}>
        <h2>{prompts[round % prompts.length]}</h2><p>Audience: look away.</p>
      </PrivateReveal>
      {running && <div className="control-row"><button className="success" onClick={() => next(true)}>Correct</button><button className="secondary" onClick={() => next(false)}>Skip / Failed</button></div>}
    </section>
  );
}

type SnakeEvent = { cell: number; asset: Asset; power: string; className: string; explanation: string };

function SnakeLadder({ players, manifest, onComplete }: { players: Player[]; manifest: Manifest; onComplete: (scores: Record<string, number>) => void }) {
  const [seed] = useState(() => `${Date.now()}-${Math.random()}`);
  const [events] = useState<SnakeEvent[]>(() => {
    const saved = localStorage.getItem("random.snake-events");
    if (saved) { try { return JSON.parse(saved); } catch {} }
    const powers = [
      ["Advance 3", "positive", "Jump forward 3 spaces"], ["Advance 6", "positive", "Jump forward 6 spaces"],
      ["Extra roll", "positive", "Roll the dice again"], ["Protection", "positive", "Block the next negative event"],
      ["Move back 3", "negative", "Slide back 3 spaces"], ["Move back 5", "negative", "Slide back 5 spaces"],
      ["Freeze", "negative", "Miss one turn"], ["Random jump", "special", "Teleport to a valid position"], ["Swap", "special", "Swap with another player"],
    ];
    const cells = shuffle(Array.from({ length: 94 }, (_, i) => i + 5)).slice(0, 18);
    const result = cells.map((cell, i) => {
      const asset = manifest.images[i % Math.max(1, manifest.images.length)];
      const power = powers[i % powers.length];
      return { cell, asset: asset ?? { path: "", filename: "fallback", format: "png", width: null, height: null, suitable: false }, power: power[0], className: power[1], explanation: power[2] };
    });
    localStorage.setItem("random.snake-events", JSON.stringify(result));
    return result;
  });
  const [positions, setPositions] = useState<Record<string, number>>(() => Object.fromEntries(players.map((p) => [p.id, 1])));
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [event, setEvent] = useState<SnakeEvent | null>(null);
  const [finished, setFinished] = useState(false);
  const [rolling, setRolling] = useState(false);
  const player = players[turn % players.length];

  function roll() {
    if (rolling || finished) return;
    setRolling(true);
    const value = Math.floor(Math.random() * 6) + 1;
    let count = 0;
    const timer = setInterval(() => {
      setDice(Math.floor(Math.random() * 6) + 1);
      count++;
      if (count >= 8) {
        clearInterval(timer);
        setDice(value);
        setRolling(false);
        let destination = Math.min(100, positions[player.id] + value);
        if (destination === 100) {
          setPositions((old) => ({ ...old, [player.id]: 100 }));
          setFinished(true);
          return;
        }
        const land = events.find((item) => item.cell === destination);
        let finalPosition = destination;
        if (land) {
          if (land.power.includes("Advance")) finalPosition = Math.min(100, destination + (land.power.includes("6") ? 6 : 3));
          if (land.power.includes("Move back")) finalPosition = Math.max(1, destination - (land.power.includes("5") ? 5 : 3));
          if (land.power === "Random jump") finalPosition = 5 + Math.floor(Math.random() * 90);
          setEvent(land);
        }
        setPositions((old) => ({ ...old, [player.id]: finalPosition }));
        if (!land) setTurn((value) => value + 1);
      }
    }, 70);
  }
  function closeEvent() { setEvent(null); setTurn((value) => value + 1); }
  function finish() {
    const scores = Object.fromEntries([...players].sort((a, b) => (positions[b.id] ?? 0) - (positions[a.id] ?? 0)).map((p, i) => [p.id, placementPoints[i] ?? 5]));
    onComplete(scores);
  }
  const board = useMemo(() => Array.from({ length: 100 }, (_, i) => i + 1), []);
  return (
    <section className="panel snake-panel">
      <div className="snake-status"><div><b>{player.name}</b><span>{positions[player.id]} / 100</span></div><button className="dice" disabled={rolling} onClick={roll}>{dice ?? "🎲"}<small>{rolling ? "Rolling" : "Roll"}</small></button></div>
      <div className="board">
        {Array.from({ length: 10 }).map((_, row) => {
          const actualRow = 9 - row;
          const cells = actualRow % 2 === 0
            ? Array.from({ length: 10 }, (_, col) => actualRow * 10 + col + 1)
            : Array.from({ length: 10 }, (_, col) => actualRow * 10 + 10 - col);
          return cells.map((cell) => {
            const special = events.find((item) => item.cell === cell);
            const occupants = players.filter((p) => positions[p.id] === cell);
            return <button key={cell} className={`board-cell ${special ? `special ${special.className}` : ""}`} style={special?.asset.path ? { backgroundImage: `url(/${special.asset.path})` } : undefined}>
              <span>{cell}</span>{occupants.map((p) => <b key={p.id} title={p.name}>{p.avatar + 1}</b>)}
            </button>;
          });
        })}
      </div>
      {finished && <div className="modal-backdrop"><div className="settings-card"><h2>{player.name} wins!</h2><button className="primary" onClick={finish}>Confirm results</button></div></div>}
      {event && <div className="modal-backdrop"><div className="event-card"><p className={event.className}>{event.className.toUpperCase()} EVENT</p>{event.asset.path && <img src={`/${event.asset.path}`} alt="" />}<h2>{event.power}</h2><p>{event.explanation}</p><button className="primary" onClick={closeEvent}>Continue</button></div></div>}
    </section>
  );
}

function WhoAmI({ players, onComplete }: { players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const [round, setRound] = useState(0);
  const [revealIndex, setRevealIndex] = useState(-1);
  const [scores, setScores] = useState<Record<string, number>>(Object.fromEntries(players.map((p) => [p.id, 0])));
  const identity = whoNames[round % whoNames.length];
  const guesser = players[round % players.length];
  function guess(correct: boolean) {
    const next = correct ? { ...scores, [guesser.id]: (scores[guesser.id] ?? 0) + 20 } : scores;
    if (round + 1 >= 4) onComplete(next);
    else { setScores(next); setRound((value) => value + 1); setRevealIndex(-1); }
  }
  return (
    <section className="panel game-panel">
      <p className="eyebrow">ROUND {round + 1} OF 4</p>
      {revealIndex < 0 ? <PrivateReveal title="WHO AM I?" name={`HOST / ${guesser.name}`} onHide={() => setRevealIndex(round)}>
        <h2>{identity}</h2><p>Hold this so {guesser.name} cannot see it.</p>
      </PrivateReveal> : (
        <div><h1>Ask yes/no questions</h1><p>{guesser.name} guesses privately.</p><div className="control-row"><button className="success" onClick={() => guess(true)}>Correct guess</button><button className="secondary" onClick={() => guess(false)}>No guess / pass</button></div></div>
      )}
    </section>
  );
}

function Quickfire({ players, onComplete }: { players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const mediumQuestions = quickQuestions.filter((_, i) => i % 2 === 0 || i >= 4);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState("");
  const [seconds, setSeconds] = useState(20);
  const [scores, setScores] = useState<Record<string, number>>(Object.fromEntries(players.map((p) => [p.id, 0])));
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  const question = mediumQuestions[round % mediumQuestions.length];
  const player = players[round % players.length];
  function confirm() {
    const normalized = answer.trim().toLowerCase();
    const correct = question[1].some((item) => item.toLowerCase() === normalized);
    const next = correct ? { ...scores, [player.id]: (scores[player.id] ?? 0) + 10 } : scores;
    if (round + 1 >= 4) onComplete(next);
    else { setScores(next); setRound((value) => value + 1); setAnswer(""); setSeconds(20); }
  }
  return (
    <section className="panel game-panel">
      <p className="eyebrow">MEDIUM · ROUND {round + 1} OF 4 · {player.name}</p>
      <div className={`timer ${seconds <= 5 ? "danger" : ""}`}>{seconds}s</div>
      <h1 className="question">{question[0]}</h1>
      <input className="answer-input" value={answer} placeholder="Type your answer" onChange={(event) => setAnswer(event.target.value)} />
      <button className="primary bottom-action" onClick={confirm}>{round + 1 >= 4 ? "Finish round" : "Lock answer"}</button>
    </section>
  );
}

function MindGames({ players, onComplete }: { players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const prompts = [
    "Would you rather live underwater or in space?",
    "Who is most likely to forget their phone?",
    "Predict: How many people chose option A?",
  ];
  const [round, setRound] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);
  function lockAnswer(playerId: string, answer: string) { setAnswers((old) => ({ ...old, [playerId]: answer })); }
  function finish() {
    if (round + 1 >= 3) {
      const scores = Object.fromEntries(players.map((p, i) => [p.id, 10 - (i % 3) * 2]));
      onComplete(scores);
    } else { setRound((value) => value + 1); setAnswers({}); setRevealed(false); }
  }
  return (
    <section className="panel game-panel">
      <p className="eyebrow">MIND GAME {round + 1} OF 3</p><h1>{prompts[round]}</h1>
      {!revealed ? <div className="private-answer-list">{players.map((p) => <label key={p.id}><span>{p.name}</span><input value={answers[p.id] ?? ""} placeholder="Private answer" onChange={(event) => lockAnswer(p.id, event.target.value)} /></label>)}</div> :
        <div className="reveals">{players.map((p) => <div key={p.id}><b>{p.name}</b><span>{answers[p.id] || "No answer"}</span></div>)}</div>}
      {!revealed ? <button className="primary bottom-action" disabled={Object.keys(answers).length !== players.length} onClick={() => setRevealed(true)}>Lock & reveal</button> :
        <button className="primary bottom-action" onClick={finish}>{round + 1 >= 3 ? "Finish game" : "Next prompt"}</button>}
    </section>
  );
}

function MemoryMayhem({ players, manifest, onComplete }: { players: Player[]; manifest: Manifest; onComplete: (scores: Record<string, number>) => void }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"watch" | "answer" | "done">("watch");
  const [sequence, setSequence] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [scores, setScores] = useState<Record<string, number>>(Object.fromEntries(players.map((p) => [p.id, 0])));
  const observer = players[round % players.length];
  const available = manifest.images.filter((asset) => asset.suitable);
  useEffect(() => {
    if (phase !== "watch") return;
    const indexes = shuffle(Array.from({ length: Math.max(4, available.length) }, (_, i) => i)).slice(0, 2 + round);
    setSequence(indexes);
    setChosen([]);
    const timer = setTimeout(() => setPhase("answer"), 5000);
    return () => clearTimeout(timer);
  }, [round, manifest.images.length]);
  function choose(index: number) {
    const next = [...chosen, index];
    setChosen(next);
    if (next.length === sequence.length) {
      const correct = next.every((value, i) => value === sequence[i]);
      if (correct) {
        const nextScores = { ...scores, [observer.id]: (scores[observer.id] ?? 0) + (10 + round * 5) };
        setScores(nextScores);
        setPhase("done");
      } else setPhase("done");
    }
  }
  function next() {
    if (round + 1 >= 4) onComplete(scores);
    else { setRound((value) => value + 1); setPhase("watch"); }
  }
  if (!available.length) return <section className="panel game-panel"><h1>Memory Mayhem</h1><p>No suitable images were found. Add images to public/images.</p><button className="primary" onClick={() => onComplete(Object.fromEntries(players.map((p) => [p.id, 0])))}>Finish game</button></section>;
  const correct = chosen.length === sequence.length && chosen.every((value, i) => value === sequence[i]);
  const optionIndexes = shuffle(Array.from(new Set([
    ...sequence,
    ...Array.from({ length: available.length }, (_, i) => i).filter((i) => !sequence.includes(i)).slice(0, 8),
  ]))).slice(0, Math.max(8, sequence.length));
  return (
    <section className="panel game-panel memory">
      <p className="eyebrow">ROUND {round + 1} OF 4 · {observer.name}</p>
      {phase === "watch" ? <>
        <h1>Remember the sequence</h1>
        <div className="memory-sequence">{sequence.map((index, i) => <img key={i} src={`/${available[index % available.length].path}`} alt="" />)}</div>
      </> : phase === "answer" ? <>
        <h1>Repeat the sequence</h1><p>Tap the images in order.</p>
        <div className="memory-options">{optionIndexes.map((index) => (
          <button key={available[index].path} onClick={() => choose(index)}><img src={`/${available[index].path}`} alt="" /></button>
        ))}</div>
      </> : <>
        <h1>{correct ? "Perfect memory!" : "Sequence missed"}</h1>
        <button className="primary bottom-action" onClick={next}>{round + 1 >= 4 ? "Finish game" : "Next round"}</button>
      </>}
    </section>
  );
}

function DrawGuess({ players, onComplete }: { players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"reveal" | "prep" | "timer" | "result">("reveal");
  const [seconds, setSeconds] = useState(180);
  const [prep, setPrep] = useState(5);
  const [successful, setSuccessful] = useState<string[]>([]);
  const [scores, setScores] = useState<Record<string, number>>(Object.fromEntries(players.map((p) => [p.id, 0])));
  const drawer = players[round % players.length];
  useEffect(() => {
    if (phase !== "prep") return;
    if (prep <= 0) { setPhase("timer"); return; }
    const timer = setTimeout(() => setPrep((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, prep]);
  useEffect(() => {
    if (phase !== "timer" || seconds <= 0) return;
    if (seconds === 1) setPhase("result");
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, seconds]);
  function togglePlayer(id: string) { setSuccessful((old) => old.includes(id) ? old.filter((item) => item !== id) : [...old, id]); }
  function confirm() {
    const next = { ...scores };
    if (successful.length) {
      next[drawer.id] = (next[drawer.id] ?? 0) + 40;
      successful.forEach((id, i) => { next[id] = (next[id] ?? 0) + (i === 0 ? 60 : 30); });
    }
    setScores(next);
    setPhase("result");
  }
  function nextRound() {
    if (round + 1 >= 4) onComplete(scores);
    else { setRound((value) => value + 1); setPhase("reveal"); setSeconds(180); setPrep(5); setSuccessful([]); }
  }
  if (phase === "reveal") return <section className="panel game-panel"><PrivateReveal title="DRAWING PROMPT" name={drawer.name} onHide={() => setPhase("prep")}><h2>{drawWords[round % drawWords.length]}</h2><p>Keep it private.</p></PrivateReveal></section>;
  if (phase === "prep") return <section className="panel game-panel prep"><p>PLAYER {drawer.name.toUpperCase()}</p><h1>GET READY TO DRAW!</h1><div className="countdown">{prep}</div></section>;
  if (phase === "timer") return (
    <section className="panel game-panel">
      <p className="eyebrow">{drawer.name} is drawing</p><div className={`timer ${seconds <= 30 ? "danger" : ""}`}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</div>
      <h3>Mark successful guessers</h3><div className="choice-grid">{players.filter((p) => p.id !== drawer.id).map((p) => <button className={successful.includes(p.id) ? "selected" : ""} key={p.id} onClick={() => togglePlayer(p.id)}>{p.name}</button>)}</div>
      <button className="primary bottom-action" onClick={confirm}>End round & confirm</button>
    </section>
  );
  return <section className="panel game-panel"><p className="eyebrow">ROUND RESULT</p><h1>{successful.length ? `${successful.length} correct guess${successful.length === 1 ? "" : "es"}` : "No correct guesses"}</h1><button className="primary bottom-action" onClick={nextRound}>{round + 1 >= 4 ? "Finish game" : "Next drawing player"}</button></section>;
}

function HotCold({ players, onComplete }: { players: Player[]; onComplete: (scores: Record<string, number>) => void }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"private" | "guess" | "confirm" | "result">("private");
  const [correct, setCorrect] = useState<string[]>([]);
  const [scores, setScores] = useState<Record<string, number>>(Object.fromEntries(players.map((p) => [p.id, 0])));
  const thinker = players[round % players.length];
  function toggle(id: string) {
    setCorrect((old) => old.includes(id) ? old.filter((item) => item !== id) : [...old, id]);
  }
  function confirm() {
    const next = { ...scores };
    if (correct.length) {
      next[thinker.id] = (next[thinker.id] ?? 0) + 40;
      correct.forEach((id, index) => { next[id] = (next[id] ?? 0) + (index === 0 ? 60 : 30); });
    }
    setScores(next);
    setPhase("result");
  }
  function next() {
    if (round + 1 >= 4) onComplete(scores);
    else { setRound((value) => value + 1); setCorrect([]); setPhase("private"); }
  }
  if (phase === "private") return <section className="panel game-panel"><div className="private-reveal"><p className="eyebrow">ROUND {round + 1} OF 4</p><h1>{thinker.name}</h1><div className="secret-card"><h2>YOUR TURN</h2><p>THINK OF A WORD OR ITEM</p></div><button className="primary" onClick={() => setPhase("guess")}>I'm ready</button></div></section>;
  if (phase === "guess") return <section className="panel game-panel"><p className="eyebrow">{thinker.name}'S TURN</p><h1>Mark correct guessers</h1><p>Tap in the order players guessed correctly.</p><div className="choice-grid">{players.filter((p) => p.id !== thinker.id).map((p, i) => <button key={p.id} className={correct.includes(p.id) ? "selected" : ""} onClick={() => toggle(p.id)}>{correct.includes(p.id) ? `${correct.indexOf(p.id) + 1}. ` : ""}{p.name}</button>)}</div><button className="primary bottom-action" onClick={() => setPhase("confirm")}>Confirm result</button></section>;
  if (phase === "confirm") return <section className="panel game-panel"><p className="eyebrow">CONFIRM RESULT</p><h1>{correct.length ? `${correct.length} correct guesser${correct.length === 1 ? "" : "s"}` : "Nobody guessed correctly"}</h1><div className="control-row"><button className="secondary" onClick={() => setPhase("guess")}>Edit</button><button className="success" onClick={confirm}>Confirm</button></div></section>;
  return <section className="panel game-panel"><p className="eyebrow">ROUND RESULT</p><h1>{correct.length ? "Correct guessers recorded" : "No points for this round"}</h1><button className="primary bottom-action" onClick={next}>{round + 1 >= 4 ? "Finish game" : "Next thinker"}</button></section>;
}
