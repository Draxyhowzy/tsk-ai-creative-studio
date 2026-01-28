
import React from 'react';
import { ProjectState } from '../types';

interface HistoryViewProps {
  history: ProjectState[];
  currentProject: ProjectState;
  onRestore: (index: number) => void;
  onDelete: (index: number) => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ history, currentProject, onRestore, onDelete }) => {
  // Combine current project with history for a full view of "reachable" states
  const allStates = [...history, currentProject];

  return (
    <div className="p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-1">
        <h2 className="text-2xl font-black text-white uppercase tracking-tight">Session History</h2>
        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Restore previous versions of your work</p>
      </div>

      {allStates.length === 0 || (!allStates[0].generatedImage) ? (
        <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-16 h-16 bg-slate-900 rounded-full border border-slate-800 flex items-center justify-center text-2xl text-slate-700">
            ⏳
          </div>
          <p className="text-slate-600 font-bold text-xs uppercase tracking-widest">No history yet. Start creating in the Studio!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {allStates.map((state, idx) => (
            <div 
              key={idx} 
              className={`relative group rounded-2xl overflow-hidden border-2 transition-all ${
                idx === allStates.length - 1 ? 'border-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.2)]' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div 
                className="aspect-square bg-slate-900 cursor-pointer overflow-hidden"
                onClick={() => onRestore(idx)}
              >
                {state.generatedImage && (
                  <img 
                    src={state.generatedImage} 
                    className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                    alt={`History item ${idx}`} 
                  />
                )}
                
                {/* Visual indicator for current */}
                {idx === allStates.length - 1 && (
                  <div className="absolute top-2 left-2 px-2 py-0.5 bg-indigo-500 text-[8px] font-black text-white uppercase rounded-md shadow-lg">
                    Active
                  </div>
                )}
                
                {/* Info Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                  <p className="text-[9px] font-black text-white uppercase tracking-widest mb-1">
                    Step {idx + 1}
                  </p>
                  <p className="text-[7px] text-slate-400 font-bold uppercase tracking-tight">
                    {state.stickers.length} Stickers • {state.textOverlays.length} Text
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                <button 
                  onClick={(e) => { e.stopPropagation(); onDelete(idx); }}
                  className="w-8 h-8 bg-black/60 backdrop-blur-md rounded-lg flex items-center justify-center text-red-400 hover:bg-red-500 hover:text-white transition-all shadow-xl"
                  title="Remove from history"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 text-center space-y-2">
         <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Pro Tip</p>
         <p className="text-[9px] text-slate-500 font-medium leading-relaxed">
           Session history is cleared when you refresh the page or start a new generation in the Studio. 
           Always export your final masterworks!
         </p>
      </div>
    </div>
  );
};

export default HistoryView;
