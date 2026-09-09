import React from 'react';
import { FiEdit3, FiZap } from 'react-icons/fi';

const WordSelection = ({ onWordSelect, options }) => {
  if (!options) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 animate-fade-in">
      <div className="bg-slate-800 border border-slate-700/80 p-4 sm:p-8 rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl space-y-4 sm:space-y-6 max-h-[90dvh] overflow-y-auto custom-scrollbar">

        <div className="text-center space-y-1.5 sm:space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-xs font-bold uppercase tracking-wider">
            <FiEdit3 className="w-4 h-4" />
            <span>It's Your Turn!</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white">Choose a Word to Draw</h3>
          <p className="text-slate-400 text-xs">Select any word below to start drawing on the canvas</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {/* Easy Column */}
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-emerald-500/30 space-y-3">
            <div className="text-center text-xs font-black uppercase tracking-wider text-emerald-400 pb-1 border-b border-emerald-500/20">
              🟢 Easy (+50 pts)
            </div>
            <div className="flex flex-col space-y-2">
              {options.easy?.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => onWordSelect(word)}
                  className="w-full py-3 px-4 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-300 hover:text-white border border-emerald-500/30 rounded-xl font-bold transition-all transform hover:scale-[1.03] cursor-pointer text-sm shadow-md"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>

          {/* Medium Column */}
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-amber-500/30 space-y-3">
            <div className="text-center text-xs font-black uppercase tracking-wider text-amber-400 pb-1 border-b border-amber-500/20">
              🟡 Medium (+75 pts)
            </div>
            <div className="flex flex-col space-y-2">
              {options.medium?.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => onWordSelect(word)}
                  className="w-full py-3 px-4 bg-amber-500/10 hover:bg-amber-500 text-amber-300 hover:text-white border border-amber-500/30 rounded-xl font-bold transition-all transform hover:scale-[1.03] cursor-pointer text-sm shadow-md"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>

          {/* Hard Column */}
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-rose-500/30 space-y-3">
            <div className="text-center text-xs font-black uppercase tracking-wider text-rose-400 pb-1 border-b border-rose-500/20">
              🔴 Hard (+100 pts)
            </div>
            <div className="flex flex-col space-y-2">
              {options.hard?.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => onWordSelect(word)}
                  className="w-full py-3 px-4 bg-rose-500/10 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 rounded-xl font-bold transition-all transform hover:scale-[1.03] cursor-pointer text-sm shadow-md"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default WordSelection;
