import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiRotateCcw, FiHome, FiAward, FiStar } from 'react-icons/fi';
import { FaTrophy, FaCrown, FaMedal } from 'react-icons/fa';

const GameOverModal = ({ users = [], onPlayAgain, onLeave }) => {
    const navigate = useNavigate();

    // Sort users descending by score
    const sortedUsers = [...users].sort((a, b) => (b.score || 0) - (a.score || 0));
    const winner = sortedUsers[0] || { username: 'Player', score: 0 };

    const getRankBadge = (index) => {
        switch (index) {
            case 0:
                return (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/40 animate-pulse">
                        <FaCrown className="w-4 h-4 text-slate-900" />
                    </div>
                );
            case 1:
                return (
                    <div className="w-8 h-8 rounded-full bg-slate-300 text-slate-900 flex items-center justify-center font-bold shadow">
                        <FaMedal className="w-4 h-4 text-slate-700" />
                    </div>
                );
            case 2:
                return (
                    <div className="w-8 h-8 rounded-full bg-amber-700 text-amber-100 flex items-center justify-center font-bold shadow">
                        <FaMedal className="w-4 h-4 text-amber-200" />
                    </div>
                );
            default:
                return (
                    <div className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center text-xs font-mono font-bold">
                        #{index + 1}
                    </div>
                );
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">

            {/* Animated Confetti Effect Overlay */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {[...Array(24)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute animate-confetti-fall"
                        style={{
                            left: `${(i * 4.3) % 100}%`,
                            top: `-${Math.random() * 20}%`,
                            animationDuration: `${2.5 + (i % 4) * 0.8}s`,
                            animationDelay: `${(i % 5) * 0.3}s`,
                            width: `${8 + (i % 3) * 4}px`,
                            height: `${12 + (i % 4) * 4}px`,
                            backgroundColor: ['#f59e0b', '#ec4899', '#6366f1', '#10b981', '#3b82f6', '#8b5cf6'][i % 6],
                            borderRadius: i % 2 === 0 ? '50%' : '2px',
                            transform: `rotate(${i * 35}deg)`
                        }}
                    />
                ))}
            </div>

            <div className="relative w-full max-w-lg bg-slate-900/95 border border-amber-500/40 p-5 sm:p-8 rounded-2xl sm:rounded-3xl shadow-2xl shadow-amber-500/10 text-center z-10 overflow-y-auto max-h-[90dvh] custom-scrollbar">

                {/* Glow backdrop behind trophy */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

                {/* Celebration Header */}
                <div className="relative mb-6">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-300 rounded-3xl shadow-xl shadow-amber-500/30 mb-3 transform hover:scale-105 transition-transform">
                        <FaTrophy className="w-11 h-11 text-slate-950 animate-bounce" />
                    </div>

                    <div className="inline-flex items-center space-x-1 px-3 py-1 bg-amber-500/20 border border-amber-500/40 rounded-full text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
                        <FiStar className="w-3.5 h-3.5 fill-amber-300" />
                        <span>Game Champion</span>
                        <FiStar className="w-3.5 h-3.5 fill-amber-300" />
                    </div>

                    <h2 className="text-3xl font-black bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                        {winner.username} Wins!
                    </h2>
                    <p className="text-slate-400 text-sm mt-1">
                        Scored an incredible <span className="text-amber-400 font-extrabold">{winner.score || 0}</span> Points 🎉
                    </p>
                </div>

                {/* Podium Leaderboard */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 mb-6 text-left">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 px-2">
                        <span className="flex items-center space-x-1.5">
                            <FiAward className="w-4 h-4 text-amber-400" />
                            <span>Final Standings</span>
                        </span>
                        <span>Total Points</span>
                    </div>

                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
                        {sortedUsers.map((u, index) => (
                            <div
                                key={u.id || index}
                                className={`p-3 rounded-xl border flex items-center justify-between transition-all ${index === 0
                                        ? 'bg-gradient-to-r from-amber-950/40 via-yellow-950/20 to-slate-900 border-amber-500/50 shadow-md shadow-amber-500/10'
                                        : index === 1
                                            ? 'bg-slate-900/80 border-slate-700/60'
                                            : index === 2
                                                ? 'bg-amber-950/20 border-amber-800/40'
                                                : 'bg-slate-900/40 border-slate-800/40'
                                    }`}
                            >
                                <div className="flex items-center space-x-3">
                                    {getRankBadge(index)}
                                    <div>
                                        <span className="font-bold text-sm text-slate-100 flex items-center space-x-1.5">
                                            <span>{u.username}</span>
                                            {index === 0 && <span className="text-xs text-amber-400 font-extrabold">👑 1st</span>}
                                        </span>
                                    </div>
                                </div>

                                <div className="text-right">
                                    <span className={`font-mono font-extrabold text-base ${index === 0 ? 'text-amber-300' : 'text-slate-300'}`}>
                                        {u.score || 0} pts
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
                    <button
                        type="button"
                        onClick={onPlayAgain}
                        className="flex-1 py-3.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/25 transition flex items-center justify-center space-x-2 cursor-pointer"
                    >
                        <FiRotateCcw className="w-5 h-5" />
                        <span>Play Again</span>
                    </button>

                    <button
                        type="button"
                        onClick={onLeave ? onLeave : () => navigate('/')}
                        className="py-3.5 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl border border-slate-700 transition flex items-center justify-center space-x-2 cursor-pointer"
                    >
                        <FiHome className="w-5 h-5" />
                        <span>Lobby</span>
                    </button>
                </div>

            </div>
        </div>
    );
};

export default GameOverModal;
