import React from 'react';
import {
    FiEdit3,
    FiType,
    FiSquare,
    FiCircle,
    FiMinus,
    FiTrash2,
    FiRotateCcw,
    FiDroplet
} from 'react-icons/fi';
import { FaEraser } from 'react-icons/fa';

const COLOR_SWATCHES = [
    '#000000', '#ffffff', '#64748b', '#ef4444',
    '#f97316', '#eab308', '#22c55e', '#06b6d4',
    '#3b82f6', '#a855f7', '#ec4899', '#78350f'
];

const Drawingtools = ({
    tool,
    setTool,
    selectedColor,
    setSelectedColor,
    pointerSize,
    setPointerSize,
    onClear,
    onUndo,
    canUndo = true
}) => {
    return (
        <div className="bg-slate-800/95 backdrop-blur-md text-white p-2 sm:p-3 rounded-2xl border border-slate-700/70 shadow-2xl flex flex-wrap items-center justify-between gap-2 sm:gap-3 select-none w-full">

            {/* Tool Groups (Scrollable on small phones) */}
            <div className="flex items-center space-x-1 sm:space-x-1.5 bg-slate-900/80 p-1 sm:p-1.5 rounded-xl border border-slate-700/50 overflow-x-auto max-w-full custom-scrollbar">
                <button
                    type="button"
                    onClick={() => setTool('pencil')}
                    className={`p-2 sm:p-2.5 min-h-[38px] min-w-[38px] rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-semibold flex-shrink-0 ${tool === 'pencil' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                    title="Pencil / Freehand"
                >
                    <FiEdit3 className="w-4 h-4" />
                    <span className="hidden md:inline">Pencil</span>
                </button>

                <button
                    type="button"
                    onClick={() => setTool('erase')}
                    className={`p-2 sm:p-2.5 min-h-[38px] min-w-[38px] rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-semibold flex-shrink-0 ${tool === 'erase' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                    title="Eraser"
                >
                    <FaEraser className="w-4 h-4" />
                    <span className="hidden md:inline">Eraser</span>
                </button>

                <button
                    type="button"
                    onClick={() => setTool('text')}
                    className={`p-2 sm:p-2.5 min-h-[38px] min-w-[38px] rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-semibold flex-shrink-0 ${tool === 'text' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                    title="Text Tool"
                >
                    <FiType className="w-4 h-4" />
                    <span className="hidden md:inline">Text</span>
                </button>

                <button
                    type="button"
                    onClick={() => setTool('line')}
                    className={`p-2 sm:p-2.5 min-h-[38px] min-w-[38px] rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-semibold flex-shrink-0 ${tool === 'line' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                    title="Straight Line"
                >
                    <FiMinus className="w-4 h-4" />
                    <span className="hidden md:inline">Line</span>
                </button>

                <button
                    type="button"
                    onClick={() => setTool('rectangle')}
                    className={`p-2 sm:p-2.5 min-h-[38px] min-w-[38px] rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-semibold flex-shrink-0 ${tool === 'rectangle' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                    title="Rectangle"
                >
                    <FiSquare className="w-4 h-4" />
                    <span className="hidden md:inline">Rect</span>
                </button>

                <button
                    type="button"
                    onClick={() => setTool('circle')}
                    className={`p-2 sm:p-2.5 min-h-[38px] min-w-[38px] rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-semibold flex-shrink-0 ${tool === 'circle' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                    title="Circle"
                >
                    <FiCircle className="w-4 h-4" />
                    <span className="hidden md:inline">Circle</span>
                </button>

                <button
                    type="button"
                    onClick={() => setTool('fill')}
                    className={`p-2 sm:p-2.5 min-h-[38px] min-w-[38px] rounded-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-semibold flex-shrink-0 ${tool === 'fill' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                    title="Fill Bucket"
                >
                    <FiDroplet className="w-4 h-4" />
                    <span className="hidden md:inline">Fill</span>
                </button>
            </div>

            {/* Color Swatches + Custom Picker */}
            <div className="flex items-center space-x-1.5 sm:space-x-2 bg-slate-900/80 p-1 sm:p-1.5 rounded-xl border border-slate-700/50">
                <div className="flex items-center space-x-1 max-w-[140px] sm:max-w-[180px] md:max-w-[200px] overflow-x-auto py-0.5 custom-scrollbar">
                    {COLOR_SWATCHES.map((color) => (
                        <button
                            key={color}
                            type="button"
                            onClick={() => setSelectedColor(color)}
                            className={`w-6 h-6 sm:w-6 sm:h-6 rounded-full transition-transform flex-shrink-0 cursor-pointer ${selectedColor.toLowerCase() === color.toLowerCase() ? 'scale-125 ring-2 ring-indigo-400 ring-offset-2 ring-offset-slate-900' : 'hover:scale-110'
                                }`}
                            style={{ backgroundColor: color }}
                            title={color}
                        />
                    ))}
                </div>

                {/* Custom Color Input */}
                <label
                    className="relative w-7 h-7 rounded-full overflow-hidden cursor-pointer border border-slate-600 hover:scale-105 transition-transform flex-shrink-0"
                    title="Choose Custom Color"
                >
                    <input
                        type="color"
                        value={selectedColor}
                        onChange={(e) => setSelectedColor(e.target.value)}
                        className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                    />
                    <div
                        className="w-full h-full rounded-full"
                        style={{ backgroundColor: selectedColor }}
                    />
                </label>
            </div>

            {/* Brush Size Slider + Indicator */}
            <div className="flex items-center space-x-2 sm:space-x-3 bg-slate-900/80 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-slate-700/50">
                <span className="text-[10px] sm:text-xs text-slate-400 font-semibold uppercase tracking-wider">Size</span>
                <input
                    type="range"
                    min="2"
                    max="40"
                    value={pointerSize}
                    onChange={(e) => setPointerSize(Number(e.target.value))}
                    className="w-16 sm:w-24 accent-indigo-500 cursor-pointer"
                />
                <div className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center bg-slate-800 rounded-lg border border-slate-700 flex-shrink-0">
                    <div
                        className="rounded-full bg-white"
                        style={{ width: `${Math.min(pointerSize, 18)}px`, height: `${Math.min(pointerSize, 18)}px` }}
                    />
                </div>
            </div>

            {/* Action Buttons: Undo & Clear */}
            <div className="flex items-center space-x-1.5 sm:space-x-2 flex-shrink-0">
                <button
                    type="button"
                    onClick={onUndo}
                    disabled={!canUndo}
                    className="p-2 sm:p-2.5 min-h-[38px] min-w-[38px] bg-slate-700/80 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 rounded-xl border border-slate-600/50 transition cursor-pointer flex items-center justify-center space-x-1 text-xs font-semibold"
                    title="Undo Last Stroke"
                >
                    <FiRotateCcw className="w-4 h-4" />
                    <span className="hidden md:inline">Undo</span>
                </button>

                <button
                    type="button"
                    onClick={onClear}
                    className="p-2 sm:p-2.5 min-h-[38px] min-w-[38px] bg-rose-600/80 hover:bg-rose-600 text-white rounded-xl shadow-lg shadow-rose-600/20 transition cursor-pointer flex items-center justify-center space-x-1 text-xs font-semibold"
                    title="Clear Entire Canvas"
                >
                    <FiTrash2 className="w-4 h-4" />
                    <span className="hidden md:inline">Clear</span>
                </button>
            </div>

        </div>
    );
};

export default Drawingtools;
