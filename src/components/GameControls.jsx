import React, { useState } from 'react';
import {
  FiClock,
  FiAward,
  FiPlay,
  FiPower,
  FiCopy,
  FiCheck,
  FiUserCheck,
  FiEdit3,
  FiUsers
} from 'react-icons/fi';
import { FaCrown } from 'react-icons/fa';

const GameControls = ({
  isCreator = false,
  gameState = 'waiting',
  users = [],
  currentRound = 0,
  maxRounds = 3,
  timeLeft = 0,
  currentDrawer = null,
  roomId = '',
  onStartGame,
  onEndGame,
  isDrawingTurn = false
}) => {
  const [showRoundModal, setShowRoundModal] = useState(false);
  const [selectedRounds, setSelectedRounds] = useState(3);
  const [copied, setCopied] = useState(false);

  // Convert users map/array safely
  const usersList = Array.isArray(users) ? users : Object.values(users || {});

  // Sort by score descending
  const sortedUsers = [...usersList].sort((a, b) => (b.score || 0) - (a.score || 0));

  const handleCopyCode = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleConfirmStart = () => {
    setShowRoundModal(false);
    if (onStartGame) {
      onStartGame(selectedRounds);
    }
  };

  return (
    <div className="bg-slate-800/90 backdrop-blur-xl border border-slate-700/60 rounded-2xl shadow-xl p-3 sm:p-4 flex flex-col space-y-3 sm:space-y-4 text-white w-full">

      {/* Room Code Bar */}
      <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-700/50 flex items-center justify-between">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Room Code</div>
          <div className="font-mono text-lg font-extrabold text-indigo-300 tracking-widest">{roomId}</div>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="p-2.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-lg border border-indigo-500/30 transition cursor-pointer flex items-center space-x-1 text-xs font-semibold"
          title="Copy Room Code"
        >
          {copied ? <FiCheck className="w-4 h-4 text-emerald-400" /> : <FiCopy className="w-4 h-4" />}
          <span className="hidden sm:inline">{copied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>

      {/* Round & Timer Header */}
      <div className="flex items-center justify-between bg-slate-900/50 p-3 rounded-xl border border-slate-700/40">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Round Progress</div>
          <div className="text-sm font-extrabold text-slate-200">
            {gameState === 'waiting' ? 'Waiting to start' : `Round ${currentRound} of ${maxRounds}`}
          </div>
        </div>

        {timeLeft > 0 && gameState === 'drawing' && (
          <div className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border font-mono font-bold text-sm ${timeLeft <= 10 ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse' : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
            }`}>
            <FiClock className="w-4 h-4" />
            <span>{timeLeft}s</span>
          </div>
        )}
      </div>

      {/* Host Start Game Button */}
      {gameState === 'waiting' && isCreator && (
        <button
          type="button"
          onClick={() => {
            if (usersList.length < 2) {
              alert('⚠️ At least 2 players are needed in the room to start the game!');
              return;
            }
            setShowRoundModal(true);
          }}
          className={`w-full py-3 text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center space-x-2 cursor-pointer ${usersList.length < 2
            ? 'bg-slate-700 hover:bg-slate-600 text-slate-400 border border-slate-600'
            : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 shadow-emerald-500/20'
            }`}
        >
          <FiPlay className="w-4 h-4" />
          <span>{usersList.length < 2 ? 'Start Game (Requires 2+ Players)' : 'Start Multiplayer Game'}</span>
        </button>
      )}

      {/* Waiting Indicator for Non-Creators */}
      {gameState === 'waiting' && !isCreator && (
        <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-xs rounded-xl text-center font-medium animate-pulse">
          ⏳ Waiting for host to start the game...
        </div>
      )}

      {/* Word Selection Status Indicator */}
      {gameState === 'wordSelection' && (
        <div className="p-3 bg-amber-950/40 border border-amber-500/30 text-amber-300 text-xs rounded-xl text-center font-medium animate-pulse">
          {isDrawingTurn
            ? '🎯 Choose a word from the popup overlay to start drawing!'
            : `✏️ ${currentDrawer?.username || 'Drawer'} is choosing a word...`}
        </div>
      )}

      {/* End Game Button for Host */}
      {gameState !== 'waiting' && gameState !== 'ended' && isCreator && (
        <button
          type="button"
          onClick={onEndGame}
          className="w-full py-2 bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition flex items-center justify-center space-x-1.5 cursor-pointer"
        >
          <FiPower className="w-3.5 h-3.5" />
          <span>End Game Early</span>
        </button>
      )}

      {/* Players Leaderboard */}
      <div className="flex-1 overflow-y-auto max-h-[220px] custom-scrollbar">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
          <span className="flex items-center space-x-1">
            <FiUsers className="w-3.5 h-3.5" />
            <span>Players ({sortedUsers.length})</span>
          </span>
          <span>Score</span>
        </div>

        <ul className="space-y-2">
          {sortedUsers.map((user, idx) => {
            const isUserDrawer = currentDrawer?.id === user.id;

            return (
              <li
                key={user.id || idx}
                className={`p-2.5 rounded-xl border flex items-center justify-between transition-all text-xs ${isUserDrawer
                  ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-200'
                  : 'bg-slate-900/60 border-slate-700/40 text-slate-300'
                  }`}
              >
                <div className="flex items-center space-x-2 overflow-hidden">
                  <span className="font-mono text-[10px] w-4 text-slate-500 font-bold">{idx + 1}.</span>

                  <div className="truncate font-semibold flex items-center space-x-1.5">
                    <span className="truncate">{user.username}</span>
                    {user.isCreator && (
                      <span title="Host">
                        <FaCrown className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      </span>
                    )}
                  </div>

                  {isUserDrawer && (
                    <span className="px-1.5 py-0.5 bg-indigo-500/30 text-indigo-300 text-[10px] font-bold rounded-md flex-shrink-0">
                      Drawer
                    </span>
                  )}

                  {user.hasGuessed && !isUserDrawer && (
                    <span title="Guessed Correctly">
                      <FiUserCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    </span>
                  )}
                </div>

                <div className="font-extrabold text-indigo-300 font-mono text-sm ml-2">
                  {user.score || 0}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Round Selection Modal */}
      {showRoundModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-slate-800 border border-slate-700 p-5 sm:p-6 rounded-2xl sm:rounded-3xl max-w-sm w-full shadow-2xl space-y-4 sm:space-y-5 max-h-[90dvh] overflow-y-auto custom-scrollbar animate-fade-in">
            <div className="text-center">
              <h3 className="text-xl font-extrabold text-white mb-1">Game Configuration</h3>
              <p className="text-slate-400 text-xs">Select how many rounds to play</p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedRounds(num)}
                  className={`py-3 rounded-xl font-extrabold text-base transition-all cursor-pointer border ${selectedRounds === num
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-600/30 scale-105'
                    : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                >
                  {num}
                </button>
              ))}
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowRoundModal(false)}
                className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmStart}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                Start Game
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default GameControls;
