import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { FiUsers, FiCopy, FiCheck, FiPlay, FiLogIn, FiArrowLeft, FiAlertCircle } from 'react-icons/fi';
import { FaPalette } from 'react-icons/fa';

const SERVER_URL = 'https://whiteboard-backend-kvy5.onrender.com';

const RoomAccess = () => {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [action, setAction] = useState(''); // 'create' | 'join'
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const generateRoomId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleCreateRoom = () => {
    if (!username.trim()) {
      setError('Please enter a username to create a room');
      return;
    }
    setError('');
    const newRoomId = generateRoomId();
    setRoomId(newRoomId);
    setAction('create');
  };

  const handleJoinRoom = () => {
    if (!username.trim()) {
      setError('Please enter a username first');
      return;
    }
    setError('');
    setAction('join');
  };

  const copyToClipboard = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const proceedToCanvas = () => {
    setError('');
    const cleanUser = username.trim();
    const cleanRoom = roomId.trim().toUpperCase();

    if (!cleanUser) {
      setError('Please enter your name');
      return;
    }

    if (!cleanRoom) {
      setError('Please enter a room code');
      return;
    }

    if (action === 'join') {
      navigate(`/canvas?username=${encodeURIComponent(cleanUser)}&join=${cleanRoom}`);
    } else {
      navigate(`/canvas?username=${encodeURIComponent(cleanUser)}&roomId=${cleanRoom}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/30 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-600/30 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-800/90 backdrop-blur-xl p-8 rounded-3xl border border-slate-700/60 shadow-2xl z-10">

        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-tr from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-indigo-500/30 mb-4 transform hover:rotate-6 transition-transform">
            <FaPalette className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-purple-400 via-indigo-300 to-pink-400 bg-clip-text text-transparent">
            Realtime Canvas
          </h1>
          <p className="text-slate-400 text-sm mt-1">Multiplayer Collaborative Whiteboard & Game</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center space-x-3 text-rose-300 text-sm animate-shake">
            <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Username Input */}
        <div className="mb-6">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
            Your Nickname
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setError('');
            }}
            placeholder="e.g. PicassoMaster"
            maxLength={18}
            className="w-full px-4 py-3 bg-slate-900/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Action Choice Buttons */}
        {!action && (
          <div className="space-y-4">
            <button
              onClick={handleCreateRoom}
              className="w-full py-4 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center space-x-3 group cursor-pointer"
            >
              <FaPalette className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>Create New Room</span>
            </button>

            <div className="flex items-center my-4">
              <div className="flex-grow border-t border-slate-700/60" />
              <span className="mx-4 text-xs font-semibold text-slate-500 uppercase tracking-widest">or</span>
              <div className="flex-grow border-t border-slate-700/60" />
            </div>

            <button
              onClick={handleJoinRoom}
              className="w-full py-4 px-6 bg-slate-700/60 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-600/50 transition-all flex items-center justify-center space-x-3 group cursor-pointer"
            >
              <FiLogIn className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              <span>Join Existing Room</span>
            </button>
          </div>
        )}

        {/* Create Room View */}
        {action === 'create' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Your Room Code
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={roomId}
                  readOnly
                  className="w-full px-4 py-3 bg-slate-900/90 border-2 border-indigo-500/40 rounded-xl font-mono text-2xl text-indigo-300 tracking-widest text-center focus:outline-none"
                />
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="p-3.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-xl border border-indigo-500/30 transition-colors flex-shrink-0 cursor-pointer"
                  title="Copy code"
                >
                  {copied ? <FiCheck className="w-5 h-5 text-emerald-400" /> : <FiCopy className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2 text-center">
                Share this 5-character code with your friends to collaborate!
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setAction('')}
                className="p-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl transition cursor-pointer"
                title="Back"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={proceedToCanvas}
                className="flex-1 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/25 transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <FiPlay className="w-5 h-5" />
                <span>Launch Whiteboard</span>
              </button>
            </div>
          </div>
        )}

        {/* Join Room View */}
        {action === 'join' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Enter Room Code
              </label>
              <input
                type="text"
                value={roomId}
                onChange={(e) => {
                  setRoomId(e.target.value.toUpperCase());
                  setError('');
                }}
                maxLength={5}
                placeholder="ABCDE"
                className="w-full px-4 py-3 bg-slate-900/90 border border-slate-700 rounded-xl font-mono text-2xl text-center tracking-widest text-indigo-300 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setAction('')}
                className="p-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl transition cursor-pointer"
                title="Back"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={proceedToCanvas}
                disabled={isLoading}
                className="flex-1 py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/25 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Connecting...</span>
                ) : (
                  <>
                    <FiLogIn className="w-5 h-5" />
                    <span>Join Room</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default RoomAccess;
