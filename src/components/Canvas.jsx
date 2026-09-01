import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import Drawingtools from './Drawingtools';
import GameControls from './GameControls';
import ChatBox from './ChatBox';
import WordSelection from './WordSelection';
import GameOverModal from './GameOverModal';
import { FiEdit3, FiEye, FiClock, FiCheckCircle } from 'react-icons/fi';

const SERVER_URL = 'https://whiteboard-backend-kvy5.onrender.com';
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
  const [tool, setTool] = useState('pencil'); // 'pencil' | 'erase' | 'line' | 'rectangle' | 'circle' | 'fill'
  const [pointerSize, setPointerSize] = useState(6);
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState(null);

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
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  // Mouse / Touch Event Handlers
  const handlePointerDown = (e) => {
    if (!isDrawingTurn || gameState !== 'drawing') return;
    const pos = getCoordinates(e);
    if (!pos) return;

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
    <div className="h-screen bg-slate-950 text-white flex flex-col overflow-hidden font-sans select-none">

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

      {/* Header Banner */}
      <header className="bg-slate-900/90 border-b border-slate-800 px-6 py-3 flex items-center justify-between z-20 flex-shrink-0">
        <div className="flex items-center space-x-3">
          <span className="font-extrabold text-lg bg-gradient-to-r from-purple-400 to-indigo-300 bg-clip-text text-transparent">
            Multiplayer Whiteboard
          </span>
          <span className="px-2.5 py-1 bg-slate-800 border border-slate-700 text-xs font-mono font-bold rounded-lg text-indigo-300">
            Room: {roomId}
          </span>
        </div>

        {/* Word Display / Hint Banner */}
        {gameState === 'drawing' && (
          <div className="flex items-center space-x-3">
            {isDrawingTurn ? (
              <div className="px-4 py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl font-bold text-sm flex items-center space-x-2">
                <FiEdit3 className="w-4 h-4" />
                <span>You are drawing: <strong className="text-white underline">{currentWord}</strong></span>
              </div>
            ) : (
              <div className="px-4 py-1.5 bg-indigo-500/20 text-indigo-200 border border-indigo-500/40 rounded-xl font-mono font-bold text-base tracking-widest flex items-center space-x-2">
                <FiEye className="w-4 h-4 text-indigo-400" />
                <span>Word Hint: <strong className="text-amber-300">{currentWordHint || '_ _ _ _ _'}</strong></span>
              </div>
            )}
          </div>
        )}

        {/* Current Drawer Banner */}
        <div className="text-xs font-medium text-slate-400">
          Artist: <span className="font-bold text-slate-200">{currentDrawer?.username || 'Waiting...'}</span>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <div className="flex-1 flex overflow-hidden p-4 gap-4">

        {/* Left Side: Whiteboard Workspace */}
        <div className="flex-1 flex flex-col gap-3 min-w-0">

          {/* Canvas Container */}
          <div className="flex-1 bg-slate-900 border border-slate-800 rounded-3xl p-3 shadow-2xl relative flex items-center justify-center overflow-hidden">

            {!isDrawingTurn && gameState === 'drawing' && (
              <div className="absolute top-4 left-4 bg-slate-800/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-medium text-slate-300 pointer-events-none z-10 flex items-center space-x-1.5">
                <FiEye className="w-4 h-4 text-indigo-400" />
                <span>Guess what's being drawn live!</span>
              </div>
            )}

            <canvas
              ref={canvasRef}
              onMouseDown={handlePointerDown}
              onMouseMove={handlePointerMove}
              onMouseUp={handlePointerUp}
              onMouseLeave={handlePointerUp}
              onTouchStart={handlePointerDown}
              onTouchMove={handlePointerMove}
              onTouchEnd={handlePointerUp}
              className="bg-white rounded-2xl shadow-inner max-w-full max-h-full aspect-[3/2] touch-none"
              style={{
                cursor: isDrawingTurn && gameState === 'drawing' ? 'crosshair' : 'not-allowed'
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

        {/* Right Side: Game Controls & Chat (Fixed 340px width) */}
        <div className="w-[340px] flex flex-col gap-4 flex-shrink-0">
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

      </div>
    </div>
  );
};

export default Canvas;
