import React, { useState } from 'react';
import GameCanvas from './components/GameCanvas';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER'>('START');
  const [score, setScore] = useState(0);

  const startGame = () => {
    setScore(0);
    setGameState('PLAYING');
  };

  const handleGameOver = () => {
    // Sandbox doesn't really have game over unless user quits, but keeping structure for menu
    setGameState('START');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gray-900 select-none text-white">
      {/* Game Layer */}
      {gameState !== 'START' && (
        <div className="absolute inset-0">
          <GameCanvas 
            onGameOver={handleGameOver} 
            isPaused={gameState !== 'PLAYING'} 
            setScore={setScore}
          />
        </div>
      )}

      {/* HUD */}
      {gameState === 'PLAYING' && (
        <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-black italic tracking-tighter text-blue-500 drop-shadow-md">
              CITY SANDBOX
            </h1>
            <div className="bg-black/60 backdrop-blur-sm p-3 border-l-4 border-blue-500 rounded-r-md">
              <p className="text-xs text-gray-400 uppercase tracking-widest">Chaos Score</p>
              <p className="text-2xl font-mono font-bold text-white">{score}</p>
            </div>
          </div>
          
          <div className="text-right bg-black/60 backdrop-blur-sm p-4 rounded-xl border border-white/10">
            <p className="text-xs text-gray-400 font-bold mb-1">CONTROLS</p>
            <ul className="text-sm space-y-1 text-gray-300 font-mono">
              <li><span className="text-yellow-400">WASD</span> Move</li>
              <li><span className="text-yellow-400">MOUSE</span> Aim</li>
              <li><span className="text-yellow-400">CLICK</span> Fire</li>
              <li><span className="text-yellow-400">Q</span> Holster Gun</li>
            </ul>
          </div>
        </div>
      )}

      {/* Start Screen */}
      {gameState === 'START' && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-50">
          <div className="max-w-md w-full p-8 bg-zinc-800 rounded-2xl shadow-2xl border border-zinc-700 text-center">
            <div className="mb-8">
              <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-br from-blue-500 to-cyan-400 mb-2 italic">
                CITY
              </h1>
              <h2 className="text-3xl font-bold text-white tracking-[0.3em]">SANDBOX</h2>
            </div>
            
            <p className="text-gray-400 mb-8 leading-relaxed">
              A free-roam city simulation. <br/>
              Wander the streets. Cause chaos. <br/>
              <span className="text-xs text-gray-600 mt-2 block">(No objective. Just physics and sprites.)</span>
            </p>

            <button 
              onClick={startGame}
              className="group relative w-full py-4 px-6 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold rounded-lg transition-all duration-200 shadow-lg"
            >
              <span className="relative z-10 text-xl tracking-wider">ENTER CITY</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;