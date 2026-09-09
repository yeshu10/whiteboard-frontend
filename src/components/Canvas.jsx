import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import Drawingtools from './Drawingtools';
import GameControls from './GameControls';
import ChatBox from './ChatBox';
import WordSelection from './WordSelection';
import GameOverModal from './GameOverModal';
import { FiEdit3, FiEye, FiClock, FiCheckCircle, FiType, FiMessageSquare, FiUsers, FiX, FiCheck } from 'react-icons/fi';

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:5000'
    : 'https://whiteboard-backend-kvy5.onrender.com');

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 800;

// Flash Toast Notification
const FlashToast = ({ message, duration = 2500 }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  if (!visible) return null;

  return (
    <div className="fixed top-8 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
      <div className="bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-2xl border border-emerald-300/40 text-base font-extrabold flex items-center space-x-2">
        <FiCheckCircle className="w-5 h-5 text-white" />
        <span>{message}</span>
      </div>
    </div>
  );
};

const Canvas = () => {
  const canvasRef = useRef(null);
  const ghostCanvasRef = useRef(null);
  const socketRef = useRef(null);
  const canvasHistoryRef = useRef([]);

  // Drawing tools state
  const [tool, setTool] = useState('pencil'); // 'pencil' | 'erase' | 'line' | 'rectangle' | 'circle' | 'fill' | 'text'
  const [pointerSize, setPointerSize] = useState(6);
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState(null);

  // Mobile layout tab state: 'chat' | 'controls'
  const [mobileTab, setMobileTab] = useState('chat');

  // Text Tool Placement Modal State
  const [textModal, setTextModal] = useState({
    isOpen: false,
    x: 0,
    y: 0,
    text: '',
    fontSize: 24
  });

  // Game state
  const [gameState, setGameState] = useState('waiting');
  const [currentWord, setCurrentWord] = useState('');
  const [currentWordHint, setCurrentWordHint] = useState('');
  const [isDrawingTurn, setIsDrawingTurn] = useState(false);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentRound, setCurrentRound] = useState(0);
  const [maxRounds, setMaxRounds] = useState(3);
  const [timeLeft, setTimeLeft] = useState(0);
  const [hasGuessed, setHasGuessed] = useState(false);
  const [currentDrawer, setCurrentDrawer] = useState(null);
  const [flashMessage, setFlashMessage] = useState(null);
  const [wordOptions, setWordOptions] = useState(null);
  const [roomError, setRoomError] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const username = queryParams.get('username') || 'Player';
  const roomId = (queryParams.get('join') || queryParams.get('roomId') || '').toUpperCase();
  const isCreating = !location.search.includes('join=');

  // Initialize Canvas Background
  const initCanvasBg = (ctx) => {
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  };

  // Helper to render action onto canvas
  const renderAction = useCallback((ctx, action) => {
    if (!ctx || !action) return;

    if (action.type === 'draw') {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = action.size;
      ctx.strokeStyle = action.tool === 'erase' ? '#ffffff' : action.color;
      ctx.beginPath();
      ctx.moveTo(action.prevX, action.prevY);
      ctx.lineTo(action.x, action.y);
      ctx.stroke();
    } else if (action.type === 'shape') {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = action.size;
      ctx.strokeStyle = action.color;
      const width = action.endX - action.startX;
      const height = action.endY - action.startY;

      ctx.beginPath();
      if (action.shapeType === 'line') {
        ctx.moveTo(action.startX, action.startY);
        ctx.lineTo(action.endX, action.endY);
        ctx.stroke();
      } else if (action.shapeType === 'rectangle') {
        ctx.strokeRect(action.startX, action.startY, width, height);
      } else if (action.shapeType === 'circle') {
        const radius = Math.sqrt(width * width + height * height);
        ctx.arc(action.startX, action.startY, radius, 0, 2 * Math.PI);
        ctx.stroke();
      }
    } else if (action.type === 'fill') {
      executeFloodFill(ctx, action.x, action.y, action.color);
    } else if (action.type === 'text') {
      ctx.font = `bold ${action.fontSize || 24}px sans-serif`;
      ctx.fillStyle = action.color || '#000000';
      ctx.textBaseline = 'top';
      ctx.fillText(action.text, action.x, action.y);
    }
  }, []);

  // Re-render entire history
  const redrawHistory = useCallback((history) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    initCanvasBg(ctx);
    if (Array.isArray(history)) {
      history.forEach((act) => renderAction(ctx, act));
    }
  }, [renderAction]);

  // Flood fill algorithm
  const executeFloodFill = (ctx, startX, startY, fillColorHex) => {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    // Resolve hex to RGB
    const tempDiv = document.createElement('div');
    tempDiv.style.color = fillColorHex;
    document.body.appendChild(tempDiv);
    const rgbStr = window.getComputedStyle(tempDiv).color;
    document.body.removeChild(tempDiv);

    const match = rgbStr.match(/\d+/g);
    if (!match) return;
    const targetR = parseInt(match[0], 10);
    const targetG = parseInt(match[1], 10);
    const targetB = parseInt(match[2], 10);
    const targetA = 255;

    const sx = Math.floor(startX);
    const sy = Math.floor(startY);
    if (sx < 0 || sx >= width || sy < 0 || sy >= height) return;

    const startPos = (sy * width + sx) * 4;
    const startR = data[startPos];
    const startG = data[startPos + 1];
    const startB = data[startPos + 2];
    const startA = data[startPos + 3];

    if (startR === targetR && startG === targetG && startB === targetB && startA === targetA) {
      return;
    }

    const queue = [[sx, sy]];
    const visited = new Uint8Array(width * height);

    while (queue.length > 0) {
      const [x, y] = queue.pop();
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      const idx = y * width + x;
      if (visited[idx]) continue;
      visited[idx] = 1;

      const p = idx * 4;
      if (
        Math.abs(data[p] - startR) <= 30 &&
        Math.abs(data[p + 1] - startG) <= 30 &&
        Math.abs(data[p + 2] - startB) <= 30 &&
        Math.abs(data[p + 3] - startA) <= 30
      ) {
        data[p] = targetR;
        data[p + 1] = targetG;
        data[p + 2] = targetB;
        data[p + 3] = targetA;

        queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
    }

    ctx.putImageData(imgData, 0, 0);
  };

  // Socket Connection & Event Handlers
  useEffect(() => {
    if (!roomId || !username) {
      navigate('/');
      return;
    }

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = CANVAS_WIDTH;
      canvas.height = CANVAS_HEIGHT;
      const ctx = canvas.getContext('2d');
      initCanvasBg(ctx);
    }

    const socket = io(SERVER_URL);
    socketRef.current = socket;

    // Join room
    socket.emit('joinRoom', roomId, username, isCreating);

    socket.on('roomError', (msg) => {
      setRoomError(msg);
      setTimeout(() => navigate('/'), 3000);
    });

    socket.on('userJoined', ({ users, newUser }) => {
      setUsers(users);
      setMessages((prev) => [
        ...prev,
        { isSystem: true, message: `👋 ${newUser?.username || 'A player'} joined the room!` }
      ]);
    });

    socket.on('userLeft', ({ username: leftUser, users }) => {
      setUsers(users);
      setMessages((prev) => [
        ...prev,
        { isSystem: true, message: `🚪 ${leftUser} left the game` }
      ]);
    });

    socket.on('roomState', (data) => {
      setUsers(data.users || []);
      setGameState(data.gameState || 'waiting');
      setCurrentRound(data.currentRound || 0);
      setMaxRounds(data.maxRounds || 3);
      setCurrentDrawer(data.currentDrawer);
      setTimeLeft(data.timeLeft || 0);

      const amIDrawer = data.gameState !== 'waiting' && socket.id === data.currentDrawer?.id;
      setIsDrawingTurn(amIDrawer);

      if (amIDrawer) {
        setCurrentWord(data.currentWord || '');
        setCurrentWordHint('');
      } else {
        setCurrentWordHint(data.wordHint || '');
        setCurrentWord('');
      }
    });

    socket.on('canvasHistory', (history) => {
      canvasHistoryRef.current = history;
      redrawHistory(history);
    });

    socket.on('gameStarted', ({ currentRound, maxRounds }) => {
      setCurrentRound(currentRound);
      setMaxRounds(maxRounds);
      setGameState('wordSelection');
      setMessages((prev) => [
        ...prev,
        { isSystem: true, message: `🎮 Game Started! ${maxRounds} Rounds total.` }
      ]);
    });

    socket.on('turnStarted', ({ drawerId, drawerName, wordOptions: turnOptions }) => {
      const amIDrawer = socket.id === drawerId;
      setIsDrawingTurn(amIDrawer);
      setCurrentDrawer({ id: drawerId, username: drawerName });
      setGameState('wordSelection');
      setHasGuessed(false);
      setCurrentWord('');
      setCurrentWordHint('');

      if (amIDrawer && turnOptions) {
        setWordOptions(turnOptions);
      }

      setMessages((prev) => [
        ...prev,
        { isSystem: true, message: `🎨 ${drawerName}'s turn to draw!` }
      ]);
    });

    socket.on('yourTurn', (options) => {
      setIsDrawingTurn(true);
      setGameState('wordSelection');
      if (options) {
        setWordOptions(options);
      }
    });

    socket.on('wordSelected', (data) => {
      setGameState('drawing');
      setTimeLeft(data.timeLeft || 60);
      setHasGuessed(false);

      if (data.word) {
        // I am the drawer
        setCurrentWord(data.word);
        setCurrentWordHint('');
      } else if (data.wordHint) {
        // I am a guesser
        setCurrentWordHint(data.wordHint);
        setCurrentWord('');
      }
    });

    socket.on('timerUpdate', (seconds) => {
      setTimeLeft(seconds);
    });

    socket.on('correctGuess', ({ username, points, users: updatedUsers }) => {
      setUsers(updatedUsers);
      setFlashMessage(`🎉 ${username} guessed the word! (+${points} pts)`);
    });

    socket.on('newMessage', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on('roundEnded', ({ users: updatedUsers, currentRound: roundEnded }) => {
      setUsers(updatedUsers);
      setGameState('waiting');
      setCurrentWord('');
      setCurrentWordHint('');
      setIsDrawingTurn(false);

      setMessages((prev) => [
        ...prev,
        { isSystem: true, message: `🔔 Round ${roundEnded} completed!` }
      ]);
    });

    socket.on('gameEnded', (finalUsers) => {
      setGameState('ended');
      if (Array.isArray(finalUsers)) {
        setUsers(finalUsers);
      }
    });

    // Remote Drawing Events
    socket.on('draw', (actionData) => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        renderAction(ctx, { type: 'draw', ...actionData });
        canvasHistoryRef.current.push({ type: 'draw', ...actionData });
      }
    });

    socket.on('shape', (actionData) => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        renderAction(ctx, { type: 'shape', ...actionData });
        canvasHistoryRef.current.push({ type: 'shape', ...actionData });
      }
    });

    socket.on('fill', (actionData) => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        renderAction(ctx, { type: 'fill', ...actionData });
        canvasHistoryRef.current.push({ type: 'fill', ...actionData });
      }
    });

    socket.on('text', (actionData) => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        renderAction(ctx, { type: 'text', ...actionData });
        canvasHistoryRef.current.push({ type: 'text', ...actionData });
      }
    });

    socket.on('clear', () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        initCanvasBg(ctx);
        canvasHistoryRef.current = [];
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [roomId, username, isCreating, navigate, redrawHistory, renderAction]);

  // Screen-to-Canvas Normalized Coordinates Conversion
  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;

    let clientX = e.clientX;
    let clientY = e.clientY;

    if (clientX === undefined && e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (clientX === undefined && e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    }

    if (clientX === undefined || clientY === undefined) return null;

    return {
      x: Math.max(0, Math.min(CANVAS_WIDTH, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(CANVAS_HEIGHT, (clientY - rect.top) * scaleY))
    };
  };

  // Modern Pointer Event Handlers (Unified Touch & Mouse with Pointer Capture)
  const handlePointerDown = (e) => {
    if (!isDrawingTurn || gameState !== 'drawing') return;
    if (e.isPrimary === false) return;

    if (e.cancelable && e.preventDefault) {
      e.preventDefault();
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (err) {
      // Ignore if unsupported
    }

    const pos = getCoordinates(e);
    if (!pos) return;

    // Text tool: Open placement dialog at tapped position
    if (tool === 'text') {
      setTextModal({
        isOpen: true,
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        text: '',
        fontSize: Math.max(20, pointerSize * 3)
      });
      return;
    }

    if (tool === 'fill') {
      const ctx = canvasRef.current.getContext('2d');
      executeFloodFill(ctx, pos.x, pos.y, selectedColor);
      socketRef.current?.emit('fill', {
        x: pos.x,
        y: pos.y,
        color: selectedColor,
        roomId
      });
      return;
    }

    setIsDrawing(true);
    setStartPos(pos);
  };

  const handlePointerMove = (e) => {
    if (!isDrawing || !isDrawingTurn || !startPos || gameState !== 'drawing') return;
    if (e.isPrimary === false) return;

    if (e.cancelable && e.preventDefault) {
      e.preventDefault();
    }

    const pos = getCoordinates(e);
    if (!pos) return;

    const ctx = canvasRef.current.getContext('2d');

    if (tool === 'pencil' || tool === 'erase') {
      const drawAction = {
        prevX: startPos.x,
        prevY: startPos.y,
        x: pos.x,
        y: pos.y,
        size: pointerSize,
        color: selectedColor,
        tool,
        roomId
      };

      renderAction(ctx, { type: 'draw', ...drawAction });
      socketRef.current?.emit('draw', drawAction);
      canvasHistoryRef.current.push({ type: 'draw', ...drawAction });
      setStartPos(pos);
    }
  };

  const handlePointerUp = (e) => {
    try {
      if (e.currentTarget?.hasPointerCapture && e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch (err) {
      // Ignore
    }

    if (!isDrawing || !isDrawingTurn || !startPos) {
      setIsDrawing(false);
      setStartPos(null);
      return;
    }

    const pos = getCoordinates(e) || startPos;
    const ctx = canvasRef.current.getContext('2d');

    if (tool === 'line' || tool === 'rectangle' || tool === 'circle') {
      const shapeAction = {
        shapeType: tool,
        startX: startPos.x,
        startY: startPos.y,
        endX: pos.x,
        endY: pos.y,
        size: pointerSize,
        color: selectedColor,
        roomId
      };

      renderAction(ctx, { type: 'shape', ...shapeAction });
      socketRef.current?.emit('shape', shapeAction);
      canvasHistoryRef.current.push({ type: 'shape', ...shapeAction });
    }

    setIsDrawing(false);
    setStartPos(null);
  };

  // Confirm Text Tool Placement
  const handleConfirmText = (textValue, fontSizeValue) => {
    if (!textValue || !textValue.trim()) {
      setTextModal({ isOpen: false, x: 0, y: 0, text: '', fontSize: 24 });
      return;
    }

    const ctx = canvasRef.current?.getContext('2d');
    const textAction = {
      type: 'text',
      text: textValue.trim(),
      x: textModal.x,
      y: textModal.y,
      fontSize: fontSizeValue || textModal.fontSize || 24,
      color: selectedColor,
      roomId
    };

    if (ctx) {
      renderAction(ctx, textAction);
    }
    socketRef.current?.emit('text', textAction);
    canvasHistoryRef.current.push(textAction);
    setTextModal({ isOpen: false, x: 0, y: 0, text: '', fontSize: 24 });
  };

  // Canvas Actions
  const handleClearCanvas = () => {
    if (!isDrawingTurn) return;
    const ctx = canvasRef.current.getContext('2d');
    initCanvasBg(ctx);
    canvasHistoryRef.current = [];
    socketRef.current?.emit('clear', roomId);
  };

  const handleUndo = () => {
    if (!isDrawingTurn) return;
    socketRef.current?.emit('undo', roomId);
  };

  const handleStartGame = (rounds) => {
    socketRef.current?.emit('startGame', roomId, rounds);
  };

  const handleWordSelect = (word) => {
    setWordOptions(null);
    socketRef.current?.emit('selectWord', { roomId, word });
  };

  const handleEndGame = () => {
    socketRef.current?.emit('endGame', roomId);
  };

  const handlePlayAgain = () => {
    socketRef.current?.emit('restartGame', roomId);
    setGameState('waiting');
  };

  const handleSendMessage = (msg) => {
    socketRef.current?.emit('sendMessage', { roomId, message: msg, username });
    if (currentWord && msg.toLowerCase() === currentWord.toLowerCase()) {
      setHasGuessed(true);
    }
  };

  return (
    <div className="h-[100dvh] min-h-[100dvh] bg-slate-950 text-white flex flex-col overflow-hidden font-sans select-none">

      {/* Flash Toast */}
      {flashMessage && <FlashToast message={flashMessage} />}

      {/* Room Error Overlay */}
      {roomError && (
        <div className="fixed inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4">
          <div className="bg-rose-500/10 border border-rose-500/30 p-6 rounded-2xl max-w-md w-full text-center space-y-3">
            <h3 className="text-xl font-bold text-rose-400">Connection Error</h3>
            <p className="text-slate-300 text-sm">{roomError}</p>
            <p className="text-xs text-slate-500">Redirecting to lobby...</p>
          </div>
        </div>
      )}

      {/* Game Over Celebration Modal */}
      {gameState === 'ended' && (
        <GameOverModal
          users={users}
          onPlayAgain={handlePlayAgain}
          onLeave={() => navigate('/')}
        />
      )}

      {/* Drawer Word Selection Overlay Modal */}
      {gameState === 'wordSelection' && isDrawingTurn && (
        <WordSelection
          onWordSelect={handleWordSelect}
          options={wordOptions || {
            easy: ['Sun', 'Cat', 'Tree'],
            medium: ['Guitar', 'Elephant', 'Rocket'],
            hard: ['Astronaut', 'Helicopter', 'Submarine']
          }}
        />
      )}

      {/* Text Tool Placement Modal */}
      {textModal.isOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-slate-900 border border-indigo-500/50 p-5 rounded-2xl max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2 text-indigo-300 font-bold text-sm">
                <FiType className="w-5 h-5" />
                <span>Add Text to Whiteboard</span>
              </div>
              <button
                type="button"
                onClick={() => setTextModal({ isOpen: false, x: 0, y: 0, text: '', fontSize: 24 })}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Text Content
              </label>
              <input
                type="text"
                autoFocus
                value={textModal.text}
                onChange={(e) => setTextModal(prev => ({ ...prev, text: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleConfirmText(textModal.text, textModal.fontSize);
                  }
                }}
                placeholder="Type text to place on canvas..."
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Font Size Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Font Size
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Small', size: 18 },
                  { label: 'Medium', size: 26 },
                  { label: 'Large', size: 36 },
                  { label: 'Huge', size: 48 }
                ].map((item) => (
                  <button
                    key={item.size}
                    type="button"
                    onClick={() => setTextModal(prev => ({ ...prev, fontSize: item.size }))}
                    className={`py-2 px-1 rounded-xl text-xs font-bold transition cursor-pointer border ${
                      (textModal.fontSize || 24) === item.size
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-md'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color preview */}
            <div className="flex items-center space-x-2 text-xs text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
              <span>Text Color:</span>
              <span
                className="w-4 h-4 rounded-full border border-slate-600"
                style={{ backgroundColor: selectedColor }}
              />
              <span className="font-mono text-slate-300">{selectedColor}</span>
            </div>

            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setTextModal({ isOpen: false, x: 0, y: 0, text: '', fontSize: 24 })}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmText(textModal.text, textModal.fontSize)}
                disabled={!textModal.text.trim()}
                className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg transition text-sm flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <FiCheck className="w-4 h-4" />
                <span>Place Text</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Responsive Header Banner */}
      <header className="bg-slate-900/90 border-b border-slate-800 px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between z-20 flex-shrink-0 gap-2">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <span className="font-extrabold text-base sm:text-lg bg-gradient-to-r from-purple-400 to-indigo-300 bg-clip-text text-transparent truncate">
            Whiteboard
          </span>
          <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 bg-slate-800 border border-slate-700 text-[10px] sm:text-xs font-mono font-bold rounded-lg text-indigo-300 flex-shrink-0">
            {roomId}
          </span>
        </div>

        {/* Word Display / Hint Banner */}
        {gameState === 'drawing' && (
          <div className="flex items-center space-x-2">
            {isDrawingTurn ? (
              <div className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl font-bold text-xs sm:text-sm flex items-center space-x-1.5 sm:space-x-2">
                <FiEdit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="truncate">Draw: <strong className="text-white underline">{currentWord}</strong></span>
              </div>
            ) : (
              <div className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-indigo-500/20 text-indigo-200 border border-indigo-500/40 rounded-xl font-mono font-bold text-xs sm:text-base tracking-wider sm:tracking-widest flex items-center space-x-1.5 sm:space-x-2">
                <FiEye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400 flex-shrink-0" />
                <span>Hint: <strong className="text-amber-300">{currentWordHint || '_ _ _ _ _'}</strong></span>
              </div>
            )}
          </div>
        )}

        {/* Current Drawer Banner */}
        <div className="text-[10px] sm:text-xs font-medium text-slate-400 flex-shrink-0">
          <span className="hidden sm:inline">Artist: </span><span className="font-bold text-slate-200">{currentDrawer?.username || 'Waiting...'}</span>
        </div>
      </header>

      {/* Main Responsive Grid Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-2 sm:p-4 gap-2 sm:gap-4 min-h-0">

        {/* Left Side: Whiteboard Workspace */}
        <div className="flex-1 flex flex-col gap-2 sm:gap-3 min-w-0 min-h-0">

          {/* Canvas Container */}
          <div className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl p-1.5 sm:p-3 shadow-2xl relative flex items-center justify-center overflow-hidden min-h-0">

            {!isDrawingTurn && gameState === 'drawing' && (
              <div className="absolute top-2 left-2 sm:top-4 sm:left-4 bg-slate-800/80 backdrop-blur-md px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl border border-slate-700 text-[10px] sm:text-xs font-medium text-slate-300 pointer-events-none z-10 flex items-center space-x-1.5">
                <FiEye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400" />
                <span className="hidden sm:inline">Guess what's being drawn live!</span>
              </div>
            )}

            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="bg-white rounded-xl sm:rounded-2xl shadow-inner max-w-full max-h-full aspect-[3/2] touch-none select-none"
              style={{
                cursor: isDrawingTurn && gameState === 'drawing' ? (tool === 'text' ? 'text' : 'crosshair') : 'not-allowed',
                touchAction: 'none'
              }}
            />
          </div>

          {/* Floating Drawing Toolbar (Drawer Only) */}
          {isDrawingTurn && gameState === 'drawing' && (
            <Drawingtools
              tool={tool}
              setTool={setTool}
              selectedColor={selectedColor}
              setSelectedColor={setSelectedColor}
              pointerSize={pointerSize}
              setPointerSize={setPointerSize}
              onClear={handleClearCanvas}
              onUndo={handleUndo}
              canUndo={true}
            />
          )}

        </div>

        {/* Desktop Right Side: Game Controls & Chat (Fixed width on lg+) */}
        <div className="hidden lg:flex w-[340px] xl:w-[380px] flex-col gap-4 flex-shrink-0 min-h-0">
          <GameControls
            isCreator={isCreating}
            gameState={gameState}
            users={users}
            currentRound={currentRound}
            maxRounds={maxRounds}
            timeLeft={timeLeft}
            currentDrawer={currentDrawer}
            roomId={roomId}
            onStartGame={handleStartGame}
            onWordSelect={handleWordSelect}
            onEndGame={handleEndGame}
            isDrawingTurn={isDrawingTurn}
          />

          <div className="flex-1 min-h-0">
            <ChatBox
              onSendMessage={handleSendMessage}
              messages={messages}
              isDrawing={isDrawingTurn}
              currentWord={currentWord}
              hasGuessed={hasGuessed}
            />
          </div>
        </div>

        {/* Mobile Bottom Section: Tab Switcher (Chat vs Players) */}
        <div className="flex lg:hidden flex-col h-[40vh] max-h-[40vh] sm:h-[42vh] flex-shrink-0 bg-slate-900/90 rounded-2xl border border-slate-800 p-2 overflow-hidden">
          {/* Tab Navigation */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 mb-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setMobileTab('chat')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                mobileTab === 'chat'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FiMessageSquare className="w-3.5 h-3.5" />
              <span>Chat & Guesses {messages.length > 0 ? `(${messages.length})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('controls')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                mobileTab === 'controls'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FiUsers className="w-3.5 h-3.5" />
              <span>Players ({users.length})</span>
            </button>
          </div>

          {/* Mobile Tab Content */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {mobileTab === 'chat' ? (
              <ChatBox
                onSendMessage={handleSendMessage}
                messages={messages}
                isDrawing={isDrawingTurn}
                currentWord={currentWord}
                hasGuessed={hasGuessed}
              />
            ) : (
              <div className="h-full overflow-y-auto custom-scrollbar">
                <GameControls
                  isCreator={isCreating}
                  gameState={gameState}
                  users={users}
                  currentRound={currentRound}
                  maxRounds={maxRounds}
                  timeLeft={timeLeft}
                  currentDrawer={currentDrawer}
                  roomId={roomId}
                  onStartGame={handleStartGame}
                  onWordSelect={handleWordSelect}
                  onEndGame={handleEndGame}
                  isDrawingTurn={isDrawingTurn}
                />
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Canvas;
