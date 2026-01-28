
import React, { useState, useCallback, useEffect } from 'react';
import { AppView, ProjectState, DEFAULT_FILTERS } from './types';
import Editor from './components/Editor';
import Header from './components/Header';
import HistoryView from './components/HistoryView';
import { generateImage, editImageWithAI, enhancePrompt, blendImagesWithAI } from './services/gemini';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('create');
  const [loading, setLoading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  
  const [project, setProject] = useState<ProjectState>({
    originalImage: null,
    generatedImage: null,
    stickers: [],
    overlayImages: [],
    textOverlays: [],
    filters: { ...DEFAULT_FILTERS },
    watermark: true,
    selectedMusic: null,
  });

  const [history, setHistory] = useState<ProjectState[]>([]);
  const [future, setFuture] = useState<ProjectState[]>([]);

  const [prompt, setPrompt] = useState('');

  // Helper to commit current state to history before a change
  const commitToHistory = useCallback(() => {
    setHistory(prev => [...prev, JSON.parse(JSON.stringify(project))]);
    setFuture([]);
  }, [project]);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setFuture(prev => [JSON.parse(JSON.stringify(project)), ...prev]);
    setHistory(prev => prev.slice(0, -1));
    setProject(previous);
  }, [history, project]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory(prev => [...prev, JSON.parse(JSON.stringify(project))]);
    setFuture(prev => prev.slice(1));
    setProject(next);
  }, [future, project]);

  // Handle restoring from History View
  const restoreFromHistory = (index: number) => {
    const allStates = [...history, project];
    const selectedState = allStates[index];
    if (selectedState) {
      // If we're picking an older one, anything after it becomes 'future'
      // but for simplicity in "History View" we'll just treat it as a new commit 
      // or jump back and clear future.
      commitToHistory();
      setProject(selectedState);
      setView('edit');
    }
  };

  const deleteFromHistory = (index: number) => {
    const allStates = [...history, project];
    if (index === allStates.length - 1) {
      alert("Cannot delete the active state.");
      return;
    }
    setHistory(prev => prev.filter((_, i) => i !== index));
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
        redo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  const handleEnhance = async () => {
    if (!prompt.trim()) return;
    setEnhancing(true);
    try {
      const betterPrompt = await enhancePrompt(prompt);
      setPrompt(betterPrompt);
    } catch (err) {
      console.error(err);
    } finally {
      setEnhancing(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const imageUrl = await generateImage(prompt);
      // Reset history on new generation
      setHistory([]);
      setFuture([]);
      setProject({ 
        originalImage: null,
        generatedImage: imageUrl, 
        stickers: [], 
        overlayImages: [],
        textOverlays: [],
        filters: { ...DEFAULT_FILTERS },
        watermark: true,
        selectedMusic: null,
      });
      setView('edit');
    } catch (err) {
      alert("Failed to generate image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (readerEvent) => {
        const result = readerEvent.target?.result as string;
        setHistory([]);
        setFuture([]);
        setProject({ 
          originalImage: result, 
          generatedImage: result,
          stickers: [],
          overlayImages: [],
          textOverlays: [],
          filters: { ...DEFAULT_FILTERS },
          watermark: true,
          selectedMusic: null,
        });
        setView('edit');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAIEdit = async (editPrompt: string) => {
    if (!project.generatedImage || !editPrompt.trim()) return;
    setLoading(true);
    try {
      const imageUrl = await editImageWithAI(project.generatedImage, editPrompt);
      commitToHistory();
      setProject(prev => ({ ...prev, generatedImage: imageUrl }));
    } catch (err) {
      alert("AI Editing failed. Try a different prompt.");
    } finally {
      setLoading(false);
    }
  };

  const handleAIBlend = async (overlayId: string) => {
    if (!project.generatedImage) return;
    const overlay = project.overlayImages.find(o => o.id === overlayId);
    if (!overlay) return;

    setLoading(true);
    try {
      const resultImageUrl = await blendImagesWithAI(project.generatedImage, overlay.src);
      commitToHistory();
      setProject(prev => ({
        ...prev,
        generatedImage: resultImageUrl,
        overlayImages: prev.overlayImages.filter(o => o.id !== overlayId)
      }));
    } catch (err) {
      alert("Creative blending failed. Please try a different mix photo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col max-w-lg mx-auto border-x border-slate-900 shadow-2xl overflow-hidden selection:bg-indigo-500/30">
      <Header view={view} setView={setView} />

      <main className="flex-1 relative overflow-y-auto custom-scrollbar bg-slate-950">
        {view === 'create' && (
          <div className="p-6 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out">
            <div className="text-center space-y-3">
              <div className="inline-block px-3 py-1 bg-indigo-500/10 rounded-full border border-indigo-500/20 mb-4">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Next-Gen AI Studio</span>
              </div>
              <h1 className="text-5xl font-black tracking-tighter bg-gradient-to-br from-white via-indigo-200 to-indigo-500 bg-clip-text text-transparent">
                TSK AI
              </h1>
              <p className="text-slate-500 font-bold text-sm tracking-tight">Imagination turned into professional art.</p>
            </div>

            <div className="space-y-6">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-3xl blur opacity-10 group-focus-within:opacity-25 transition duration-1000"></div>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your masterpiece..."
                  className="relative w-full h-56 p-6 bg-slate-900/90 border border-slate-800 rounded-3xl focus:ring-1 focus:ring-indigo-500/50 outline-none resize-none transition-all placeholder:text-slate-700 text-slate-100 leading-relaxed font-medium shadow-2xl"
                />
                
                <button
                  onClick={handleEnhance}
                  disabled={!prompt.trim() || enhancing}
                  className={`absolute bottom-5 left-5 px-5 py-2.5 rounded-2xl text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2.5 ${
                    enhancing 
                      ? 'bg-slate-800 text-slate-500' 
                      : 'bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 active:scale-95'
                  }`}
                >
                  {enhancing ? (
                    <div className="w-3 h-3 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                  ) : '✨ Perfect Prompt'}
                </button>

                <div className="absolute bottom-5 right-6 text-[9px] text-slate-800 font-black tracking-widest uppercase pointer-events-none">
                  {prompt.length} / 500
                </div>
              </div>

              <button
                onClick={handleGenerate}
                disabled={loading || !prompt.trim() || enhancing}
                className="w-full py-5 bg-white text-black rounded-3xl font-black text-xs tracking-[0.3em] uppercase shadow-2xl shadow-indigo-500/10 hover:bg-slate-100 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {loading ? (
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    <span>Processing...</span>
                  </div>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    Generate Art
                  </>
                )}
              </button>
            </div>
            
            <div className="grid grid-cols-1 gap-4 pb-10">
               <p className="text-[10px] text-slate-700 font-black uppercase tracking-widest ml-1">Inspiring Styles</p>
               {[
                 { label: 'Cyber Punk', prompt: 'Cinematic wide shot, cybernetic samurai standing on a skyscraper rooftop, neon purple rainy Tokyo night background, hyper-detailed, ray tracing, 8k', color: 'text-purple-400' },
                 { label: 'Cloud Dream', prompt: 'Ethereal floating islands in a sea of pink clouds, golden hour lighting, whimsical dreamscape, studio Ghibli aesthetic, 8k', color: 'text-pink-300' }
               ].map((sample, i) => (
                 <button 
                   key={i}
                   onClick={() => { setPrompt(sample.prompt); }}
                   className="p-6 bg-slate-900/40 border border-slate-800/80 rounded-3xl text-xs text-left text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-all group relative overflow-hidden"
                 >
                   <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-100 transition-opacity">
                      <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                   </div>
                   <div className={`font-black ${sample.color} mb-2 uppercase tracking-[0.2em]`}>{sample.label}</div>
                   <div className="line-clamp-2 leading-relaxed opacity-60 font-medium">"{sample.prompt}"</div>
                 </button>
               ))}
            </div>
          </div>
        )}

        {view === 'edit' && (
          <Editor 
            project={project} 
            setProject={setProject} 
            onAIEdit={handleAIEdit}
            onAIBlend={handleAIBlend}
            onFileUpload={handleFileUpload}
            loading={loading}
            undo={undo}
            redo={redo}
            canUndo={history.length > 0}
            canRedo={future.length > 0}
            commitToHistory={commitToHistory}
          />
        )}

        {view === 'history' && (
          <HistoryView 
            history={history} 
            currentProject={project}
            onRestore={restoreFromHistory}
            onDelete={deleteFromHistory}
          />
        )}
      </main>

      <footer className="h-24 bg-slate-950 border-t border-slate-900 px-6 flex items-center justify-around shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
        <button 
          onClick={() => setView('create')} 
          className={`flex flex-col items-center gap-2 transition-all ${view === 'create' ? 'text-indigo-400 scale-110' : 'text-slate-700 hover:text-slate-500'}`}
        >
          <div className={`w-1.5 h-1.5 rounded-full mb-1 transition-all ${view === 'create' ? 'bg-indigo-500' : 'bg-transparent'}`}></div>
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
          <span className="text-[10px] font-black uppercase tracking-[0.3em]">Studio</span>
        </button>
        <button 
          onClick={() => setView('edit')} 
          className={`flex flex-col items-center gap-2 transition-all ${view === 'edit' ? 'text-indigo-400 scale-110' : 'text-slate-700 hover:text-slate-500'}`}
        >
          <div className={`w-1.5 h-1.5 rounded-full mb-1 transition-all ${view === 'edit' ? 'bg-indigo-500' : 'bg-transparent'}`}></div>
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
          <span className="text-[10px] font-black uppercase tracking-[0.3em]">Editor</span>
        </button>
        <button 
          onClick={() => setView('history')} 
          className={`flex flex-col items-center gap-2 transition-all ${view === 'history' ? 'text-indigo-400 scale-110' : 'text-slate-700 hover:text-slate-500'}`}
        >
          <div className={`w-1.5 h-1.5 rounded-full mb-1 transition-all ${view === 'history' ? 'bg-indigo-500' : 'bg-transparent'}`}></div>
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>
          <span className="text-[10px] font-black uppercase tracking-[0.3em]">History</span>
        </button>
        <button 
          className="flex flex-col items-center gap-2 text-slate-700 hover:text-slate-500 transition-all"
          onClick={() => alert("Cloud Sync is active for Pro members only.")}
        >
          <div className="w-1.5 h-1.5 rounded-full mb-1 bg-transparent"></div>
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
          <span className="text-[10px] font-black uppercase tracking-[0.3em]">Cloud</span>
        </button>
      </footer>
    </div>
  );
};

export default App;
