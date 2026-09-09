import React, { useState, useEffect, useRef } from 'react';
import { FiSend, FiCheckCircle, FiInfo, FiMessageSquare, FiEdit3 } from 'react-icons/fi';

const ChatBox = ({ onSendMessage, messages = [], isDrawing = false, currentWord = '', hasGuessed = false }) => {
  const [inputMessage, setInputMessage] = useState('');
  const messagesEndRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputMessage.trim()) {
      onSendMessage(inputMessage.trim());
      setInputMessage('');
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Determine input visibility: user is playing, not drawer, and hasn't guessed yet
  const canGuess = !isDrawing && !hasGuessed;

  return (
    <div className="bg-slate-800/90 backdrop-blur-xl border border-slate-700/60 rounded-2xl shadow-xl flex flex-col h-full overflow-hidden">

      {/* Header */}
      <div className="p-3.5 bg-slate-900/80 border-b border-slate-700/60 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <FiMessageSquare className="w-5 h-5 text-indigo-400" />
          <span className="font-bold text-slate-200 text-sm">Room Chat & Guesses</span>
        </div>

        {hasGuessed && (
          <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold rounded-full flex items-center space-x-1 animate-pulse">
            <FiCheckCircle className="w-3.5 h-3.5" />
            <span>Guessed!</span>
          </span>
        )}

        {isDrawing && (
          <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold rounded-full flex items-center space-x-1">
            <FiEdit3 className="w-3.5 h-3.5" />
            <span>Drawing</span>
          </span>
        )}
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-sm custom-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-2 py-8">
            <FiMessageSquare className="w-8 h-8 opacity-40" />
            <p className="text-xs">No messages yet. Start guessing!</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            if (msg.isSystem) {
              return (
                <div key={idx} className="flex justify-center my-1.5">
                  <span className="px-3 py-1 bg-slate-700/50 border border-slate-600/40 text-slate-300 text-xs rounded-full flex items-center space-x-1.5">
                    <FiInfo className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                    <span>{msg.message}</span>
                  </span>
                </div>
              );
            }

            if (msg.isCorrect) {
              return (
                <div key={idx} className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-200 flex items-center justify-between shadow-sm animate-fade-in">
                  <div className="flex items-center space-x-2">
                    <FiCheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>
                      <strong className="text-emerald-300">{msg.username}</strong> {msg.message}
                    </span>
                  </div>
                  {msg.points > 0 && (
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 font-extrabold text-xs rounded-md">
                      +{msg.points} pts
                    </span>
                  )}
                </div>
              );
            }

            return (
              <div key={idx} className="p-2.5 bg-slate-900/60 border border-slate-700/40 rounded-xl text-slate-200 break-words">
                <strong className="text-indigo-300 mr-1.5">{msg.username}:</strong>
                <span className="text-slate-300">{msg.message}</span>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Section */}
      <div className="p-3 bg-slate-900/80 border-t border-slate-700/60">
        {canGuess ? (
          <form onSubmit={handleSubmit} className="flex items-center space-x-2">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Type your guess here..."
              autoComplete="off"
              className="flex-1 px-3 sm:px-3.5 py-2 sm:py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim()}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl transition shadow-lg shadow-indigo-600/20 cursor-pointer flex-shrink-0 flex items-center justify-center min-w-[40px] min-h-[40px]"
              title="Send Guess"
            >
              <FiSend className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="py-2 px-3 text-center text-xs text-slate-400 bg-slate-800/60 rounded-xl border border-slate-700/40">
            {isDrawing
              ? "✏️ You are drawing! Watch others guess."
              : hasGuessed
                ? "🎉 You guessed correctly! Wait for next turn."
                : "⏳ Waiting for word selection..."}
          </div>
        )}
      </div>

    </div>
  );
};

export default ChatBox;
