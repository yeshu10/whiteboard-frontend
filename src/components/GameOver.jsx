import React from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { FiRotateCcw, FiHome, FiAward } from 'react-icons/fi';
import { FaTrophy } from 'react-icons/fa';

const GameOver = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const { users = [], roomId = '', username = '', isCreator = false } = location.state || {};

  if (!location.state) {
    return <Navigate to="/" replace />;
  }

  const sortedUsers = [...users].sort((a, b) => (b.score || 0) - (a.score || 0));
  const winner = sortedUsers[0];

  const handlePlayAgain = () => {
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('join', roomId);
    navigate(`/canvas?${params.toString()}`);
  };

  const handleReturnHome = () => {
    navigate('/');
  };

  return (
    <div className="min-h-[100dvh] bg-slate-900 text-white flex items-center justify-center p-3 sm:p-4 relative overflow-hidden font-sans">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-purple-600/30 rounded-full blur-[100px] sm:blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-indigo-600/30 rounded-full blur-[100px] sm:blur-[120px] pointer-events-none" />

      <div className="w-full max-w-lg bg-slate-800/90 backdrop-blur-xl p-5 sm:p-8 rounded-2xl sm:rounded-3xl border border-slate-700/60 shadow-2xl z-10 flex flex-col items-center">

        {/* Title */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-500/20 border border-amber-500/40 rounded-2xl mb-3 shadow-lg shadow-amber-500/20">
            <FaTrophy className="w-9 h-9 text-amber-400 animate-bounce" />
          </div>
          <h1 className="text-3xl font-black bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
            Game Complete!
          </h1>
          <p className="text-slate-400 text-xs mt-1">Final Scoreboard for Room {roomId}</p>
        </div>

        {/* Winner Spotlight */}
        {winner && (
          <div className="w-full bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 border border-amber-500/40 rounded-2xl p-5 mb-6 text-center shadow-lg">
            <div className="text-amber-400 text-xs font-black uppercase tracking-widest mb-1">👑 Champion</div>
            <div className="text-2xl font-black text-white">{winner.username}</div>
            <div className="text-lg font-extrabold text-amber-300 font-mono mt-0.5">{winner.score || 0} Points</div>
          </div>
        )}

        {/* Leaderboard Table */}
        <div className="w-full mb-6">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 px-1 flex items-center space-x-1">
            <FiAward className="w-4 h-4 text-indigo-400" />
            <span>Final Rankings</span>
          </div>

          <ul className="space-y-2.5">
            {sortedUsers.map((user, idx) => (
              <li
                key={user.id || idx}
                className="p-3 bg-slate-900/60 border border-slate-700/50 rounded-xl flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${idx === 0 ? 'bg-amber-400 text-slate-950 font-black' :
                    idx === 1 ? 'bg-slate-300 text-slate-950 font-black' :
                      idx === 2 ? 'bg-amber-700 text-white font-black' : 'bg-slate-800 text-slate-400'
                    }`}>
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-200 text-sm">
                    {user.username} {user.username === username ? '(You)' : ''}
                  </span>
                </div>
                <span className="font-extrabold text-indigo-300 font-mono text-sm">
                  {user.score || 0} pts
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col space-y-3">
          <button
            type="button"
            onClick={handlePlayAgain}
            className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/25 transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <FiRotateCcw className="w-5 h-5" />
            <span>Play Again in Same Room</span>
          </button>

          <button
            type="button"
            onClick={handleReturnHome}
            className="w-full py-3 bg-slate-700/60 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl border border-slate-600/50 transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <FiHome className="w-4 h-4" />
            <span>Return to Lobby</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default GameOver;
