import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { FiUsers, FiCopy, FiCheck, FiPlay, FiLogIn, FiArrowLeft, FiAlertCircle, FiLoader } from 'react-icons/fi';
import { FaPalette } from 'react-icons/fa';

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:5000'
    : 'https://whiteboard-backend-kvy5.onrender.com');

const RoomAccess = () => {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [action, setAction] = useState(''); // 'create' | 'join'
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [roomStatus, setRoomStatus] = useState('idle'); // 'idle' | 'checking' | 'valid' | 'invalid'
  const navigate = useNavigate();

  const generateRoomId = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Register generated room code with backend so late joiners can verify it immediately
  const registerGeneratedRoom = async (code) => {
    try {
      await fetch(`${SERVER_URL}/api/rooms/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: code })
      });
    } catch (e) {
      try {
        const socket = io(SERVER_URL, { timeout: 3000, reconnection: false });
        socket.on('connect', () => {
          socket.emit('registerRoom', code);
          setTimeout(() => socket.disconnect(), 1000);
        });
      } catch (err) {
        // Ignore
      }
    }
  };

  // Check if room code was generated / exists on server
  const checkRoomExists = async (code) => {
    const cleanCode = (code || '').trim().toUpperCase();
    if (!cleanCode) return false;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${SERVER_URL}/api/rooms/check/${encodeURIComponent(cleanCode)}`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        return Boolean(data?.exists);
      }
    } catch (err) {
      console.warn('REST checkRoom error, trying socket fallback:', err);
    }

    // Socket fallback
    return new Promise((resolve) => {
      try {
        const socket = io(SERVER_URL, { timeout: 3500, reconnection: false });
        let done = false;

        const timer = setTimeout(() => {
          if (!done) {
            done = true;
            socket.disconnect();
            resolve(false);
          }
        }, 3500);

        socket.on('connect', () => {
          socket.emit('checkRoom', cleanCode, (res) => {
            if (!done) {
              done = true;
              clearTimeout(timer);
              socket.disconnect();
              resolve(Boolean(res?.exists));
            }
          });
        });

        socket.on('connect_error', () => {
          if (!done) {
            done = true;
            clearTimeout(timer);
            socket.disconnect();
            resolve(false);
          }
        });
      } catch (e) {
        resolve(false);
      }
    });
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
    registerGeneratedRoom(newRoomId);
  };

  const handleJoinRoom = () => {
    if (!username.trim()) {
      setError('Please enter a username first');
      return;
    }
    setError('');
    setAction('join');
    setRoomStatus('idle');
  };

  const copyToClipboard = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Immediate validation helper for paste
  const validateRoomDirectly = async (code) => {
    setRoomStatus('checking');
    setError('');
    const exists = await checkRoomExists(code);
    if (exists) {
      setRoomStatus('valid');
      setError('');
    } else {
      setRoomStatus('invalid');
      setError('Room not found. Please enter correct code');
    }
  };

  // Debounced check while user types 5 characters
  useEffect(() => {
    if (action !== 'join' || roomId.length !== 5) {
      if (roomId.length < 5 && roomStatus !== 'idle') {
        setRoomStatus('idle');
      }
      return;
    }

    let active = true;
    setRoomStatus('checking');

    const timer = setTimeout(async () => {
      const exists = await checkRoomExists(roomId);
      if (!active) return;

      if (exists) {
        setRoomStatus('valid');
        setError('');
      } else {
        setRoomStatus('invalid');
        setError('Room not found. Please enter correct code');
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [roomId, action]);

  const handleRoomIdChange = (e) => {
    const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    setRoomId(val);
    setError('');
    setRoomStatus('idle');
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    let code = '';
    if (pasted.includes('join=')) {
      const match = pasted.match(/join=([A-Za-z0-9]{1,5})/i);
      code = match ? match[1] : '';
    } else {
      code = pasted.replace(/[^A-Za-z0-9]/g, '').slice(0, 5);
    }
    const cleanCode = code.toUpperCase();
    setRoomId(cleanCode);
    setError('');

    if (cleanCode.length === 5) {
      validateRoomDirectly(cleanCode);
    } else if (cleanCode.length > 0) {
      setError('Please enter correct code');
      setRoomStatus('invalid');
    }
  };

  const proceedToCanvas = async (e) => {
    if (e) e.preventDefault();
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
      if (cleanRoom.length !== 5) {
        setError('Please enter correct code');
        setRoomStatus('invalid');
        return;
      }

      setIsLoading(true);
      const exists = await checkRoomExists(cleanRoom);
      setIsLoading(false);

      if (!exists) {
        setRoomStatus('invalid');
        setError('Room not found. Please enter correct code');
        return; // PREVENT ENTRY!
      }

      setRoomStatus('valid');
      navigate(`/canvas?username=${encodeURIComponent(cleanUser)}&join=${cleanRoom}`);
    } else {
      navigate(`/canvas?username=${encodeURIComponent(cleanUser)}&roomId=${cleanRoom}`);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-900 text-white flex items-center justify-center p-3 sm:p-6 relative overflow-hidden font-sans">
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-purple-600/30 rounded-full blur-[100px] sm:blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-indigo-600/30 rounded-full blur-[100px] sm:blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-800/90 backdrop-blur-xl p-5 sm:p-8 rounded-3xl border border-slate-700/60 shadow-2xl z-10">

        {/* Header Branding */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-tr from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-indigo-500/30 mb-3 sm:mb-4 transform hover:rotate-6 transition-transform">
            <FaPalette className="w-7 h-7 sm:w-9 sm:h-9 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-purple-400 via-indigo-300 to-pink-400 bg-clip-text text-transparent">
            Realtime Canvas
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">Multiplayer Collaborative Whiteboard & Game</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 p-3.5 sm:p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center space-x-3 text-rose-300 text-xs sm:text-sm animate-shake">
            <FiAlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Username Input */}
        <div className="mb-5 sm:mb-6">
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
            className="w-full px-4 py-3 bg-slate-900/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Action Choice Buttons */}
        {!action && (
          <div className="space-y-3 sm:space-y-4">
            <button
              onClick={handleCreateRoom}
              className="w-full py-3.5 sm:py-4 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center space-x-3 group cursor-pointer text-sm sm:text-base"
            >
              <FaPalette className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>Create New Room</span>
            </button>

            <div className="flex items-center my-3 sm:my-4">
              <div className="flex-grow border-t border-slate-700/60" />
              <span className="mx-4 text-xs font-semibold text-slate-500 uppercase tracking-widest">or</span>
              <div className="flex-grow border-t border-slate-700/60" />
            </div>

            <button
              onClick={handleJoinRoom}
              className="w-full py-3.5 sm:py-4 px-6 bg-slate-700/60 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-600/50 transition-all flex items-center justify-center space-x-3 group cursor-pointer text-sm sm:text-base"
            >
              <FiLogIn className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              <span>Join Existing Room</span>
            </button>
          </div>
        )}

        {/* Create Room View */}
        {action === 'create' && (
          <div className="space-y-5 sm:space-y-6 animate-fade-in">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Your Room Code
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={roomId}
                  readOnly
                  className="w-full px-4 py-3 bg-slate-900/90 border-2 border-indigo-500/40 rounded-xl font-mono text-xl sm:text-2xl text-indigo-300 tracking-widest text-center focus:outline-none"
                />
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="p-3 sm:p-3.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-xl border border-indigo-500/30 transition-colors flex-shrink-0 cursor-pointer"
                  title="Copy code"
                >
                  {copied ? <FiCheck className="w-5 h-5 text-emerald-400" /> : <FiCopy className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2 text-center">
                Share this 5-character code with your friends to collaborate!
              </p>
            </div>

            <div className="flex space-x-2.5 sm:space-x-3">
              <button
                type="button"
                onClick={() => setAction('')}
                className="p-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl transition cursor-pointer flex items-center justify-center"
                title="Back"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={proceedToCanvas}
                className="flex-1 py-3 sm:py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/25 transition flex items-center justify-center space-x-2 cursor-pointer text-sm sm:text-base"
              >
                <FiPlay className="w-5 h-5" />
                <span>Launch Whiteboard</span>
              </button>
            </div>
          </div>
        )}

        {/* Join Room View */}
        {action === 'join' && (
          <form onSubmit={proceedToCanvas} className="space-y-5 sm:space-y-6 animate-fade-in">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Enter Room Code
                </label>
                {roomStatus === 'checking' && (
                  <span className="text-[10px] text-indigo-400 flex items-center space-x-1 animate-pulse">
                    <FiLoader className="w-3 h-3 animate-spin" />
                    <span>Verifying...</span>
                  </span>
                )}
                {roomStatus === 'valid' && (
                  <span className="text-[10px] text-emerald-400 font-bold flex items-center space-x-1">
                    <FiCheck className="w-3 h-3" />
                    <span>Room Found!</span>
                  </span>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={roomId}
                  onChange={handleRoomIdChange}
                  onPaste={handlePaste}
                  maxLength={5}
                  placeholder="ABCDE"
                  className={`w-full px-4 py-3 bg-slate-900/90 border rounded-xl font-mono text-xl sm:text-2xl text-center tracking-widest uppercase focus:outline-none transition-all ${
                    roomStatus === 'valid'
                      ? 'border-emerald-500/80 text-emerald-300 ring-2 ring-emerald-500/20'
                      : roomStatus === 'invalid'
                      ? 'border-rose-500/80 text-rose-300 ring-2 ring-rose-500/20'
                      : 'border-slate-700 text-indigo-300 focus:ring-2 focus:ring-indigo-500'
                  }`}
                />
                {roomStatus === 'valid' && (
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-400 pointer-events-none">
                    <FiCheck className="w-5 h-5" />
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 text-center">
                Paste or type the 5-character code
              </p>
            </div>

            <div className="flex space-x-2.5 sm:space-x-3">
              <button
                type="button"
                onClick={() => {
                  setAction('');
                  setRoomStatus('idle');
                  setError('');
                }}
                className="p-3 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-xl transition cursor-pointer flex items-center justify-center"
                title="Back"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="submit"
                disabled={isLoading || roomId.length !== 5}
                className="flex-1 py-3 sm:py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/25 transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 text-sm sm:text-base"
              >
                {isLoading ? (
                  <>
                    <FiLoader className="w-4 h-4 animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <FiLogIn className="w-5 h-5" />
                    <span>Join Room</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};

export default RoomAccess;
