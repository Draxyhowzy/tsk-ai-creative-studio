
import React, { useState, useRef } from 'react';
import { ProjectState, Sticker, TextOverlay, DEFAULT_FILTERS, OverlayImage } from '../types';

interface EditorProps {
  project: ProjectState;
  setProject: React.Dispatch<React.SetStateAction<ProjectState>>;
  onAIEdit: (prompt: string) => Promise<void>;
  onAIBlend: (overlayId: string) => Promise<void>;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  loading: boolean;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  commitToHistory: () => void;
}

const Editor: React.FC<EditorProps> = ({ 
  project, 
  setProject, 
  onAIEdit, 
  onAIBlend, 
  onFileUpload, 
  loading,
  undo,
  redo,
  canUndo,
  canRedo,
  commitToHistory
}) => {
  const [activeTab, setActiveTab] = useState<'ai' | 'filter' | 'sticker' | 'text' | 'import'>('import');
  const [editPrompt, setEditPrompt] = useState('');
  const [newText, setNewText] = useState('');
  const [exporting, setExporting] = useState(false);
  
  const STICKERS = ['🔥', '✨', '💖', '🌈', '🎨', '🚀', '👽', '📸', '💎', '👑', '⚡️', '🦄', '🍿', '🎸', '🕹️', '🪐'];

  const AI_QUICK_ACTIONS = [
    { label: 'Background', prompt: 'Remove the background and make it transparent or a clean solid color', icon: '🖼️' },
    { label: 'Cyberpunk', prompt: 'Remix into a cyberpunk style with neon lights and futuristic elements', icon: '🌃' },
    { label: 'Oil Painting', prompt: 'Turn this into a high-quality oil painting on canvas', icon: '🎨' },
    { label: 'Studio Light', prompt: 'Apply professional studio lighting and clean contrast', icon: '💡' },
    { label: 'Anime', prompt: 'Redraw this in a high-quality modern anime style', icon: '🎌' },
    { label: 'Pencil Sketch', prompt: 'Convert this image into a detailed pencil sketch on paper', icon: '✏️' },
  ];

  const handleFilterChange = (key: keyof typeof DEFAULT_FILTERS, value: number) => {
    setProject(prev => ({
      ...prev,
      filters: { ...prev.filters, [key]: value }
    }));
  };

  const handleMixPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const src = event.target?.result as string;
        commitToHistory();
        const newOverlay: OverlayImage = {
          id: Math.random().toString(36).substr(2, 9),
          src,
          x: 50,
          y: 50,
          width: 35,
          height: 35,
          rotation: 0
        };
        setProject(prev => ({ ...prev, overlayImages: [...prev.overlayImages, newOverlay] }));
      };
      reader.readAsDataURL(file);
    }
  };

  const addSticker = (emoji: string) => {
    commitToHistory();
    const newSticker: Sticker = {
      id: Math.random().toString(36).substr(2, 9),
      type: 'emoji',
      content: emoji,
      x: 50,
      y: 50,
      size: 64,
      rotation: (Math.random() - 0.5) * 20
    };
    setProject(prev => ({ ...prev, stickers: [...prev.stickers, newSticker] }));
  };

  const addText = () => {
    if (!newText.trim()) return;
    commitToHistory();
    const overlay: TextOverlay = {
      id: Math.random().toString(36).substr(2, 9),
      content: newText,
      x: 50,
      y: 50,
      fontSize: 40,
      color: '#ffffff',
      fontFamily: 'Inter'
    };
    setProject(prev => ({ ...prev, textOverlays: [...prev.textOverlays, overlay] }));
    setNewText('');
  };

  const removeSticker = (id: string) => {
    commitToHistory();
    setProject(prev => ({ ...prev, stickers: prev.stickers.filter(s => s.id !== id) }));
  };

  const removeOverlayImage = (id: string) => {
    commitToHistory();
    setProject(prev => ({ ...prev, overlayImages: prev.overlayImages.filter(o => o.id !== id) }));
  };

  const removeText = (id: string) => {
    commitToHistory();
    setProject(prev => ({ ...prev, textOverlays: prev.textOverlays.filter(t => t.id !== id) }));
  };

  const compositeAndDownload = async () => {
    if (!project.generatedImage) return;
    setExporting(true);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = project.generatedImage;

    await new Promise((resolve) => {
      img.onload = resolve;
    });

    canvas.width = img.width;
    canvas.height = img.height;

    // 1. Base Image with Filters
    ctx.filter = `
      brightness(${project.filters.brightness}%)
      contrast(${project.filters.contrast}%)
      saturate(${project.filters.saturate}%)
      grayscale(${project.filters.grayscale}%)
      sepia(${project.filters.sepia}%)
      blur(${project.filters.blur}px)
      hue-rotate(${project.filters.hueRotate}deg)
    `;
    ctx.drawImage(img, 0, 0);
    ctx.filter = 'none';

    // 2. Overlay Images (Mixed Photos)
    for (const overlay of project.overlayImages) {
      const oImg = new Image();
      oImg.src = overlay.src;
      await new Promise((resolve) => { oImg.onload = resolve; });
      
      ctx.save();
      const x = (overlay.x / 100) * canvas.width;
      const y = (overlay.y / 100) * canvas.height;
      const w = (overlay.width / 100) * canvas.width;
      const h = (oImg.height / oImg.width) * w;
      
      ctx.translate(x, y);
      ctx.rotate((overlay.rotation * Math.PI) / 180);
      ctx.drawImage(oImg, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    // 3. Stickers
    project.stickers.forEach(sticker => {
      ctx.save();
      const x = (sticker.x / 100) * canvas.width;
      const y = (sticker.y / 100) * canvas.height;
      const size = (sticker.size / 400) * canvas.width;
      ctx.translate(x, y);
      ctx.rotate((sticker.rotation * Math.PI) / 180);
      ctx.font = `${size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sticker.content, 0, 0);
      ctx.restore();
    });

    // 4. Text
    project.textOverlays.forEach(text => {
      ctx.save();
      const x = (text.x / 100) * canvas.width;
      const y = (text.y / 100) * canvas.height;
      const size = (text.fontSize / 400) * canvas.width;
      ctx.font = `bold ${size}px ${text.fontFamily}`;
      ctx.fillStyle = text.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
      ctx.fillText(text.content, x, y);
      ctx.restore();
    });

    // 5. Watermark
    if (project.watermark) {
      ctx.save();
      const padding = 20;
      const fontSize = canvas.width * 0.02;
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.textAlign = 'right';
      ctx.fillText('TSK CREATIVE STUDIO', canvas.width - padding, canvas.height - padding);
      ctx.restore();
    }

    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `tsk-export-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExporting(false);
  };

  const filterStyle = {
    filter: `
      brightness(${project.filters.brightness}%)
      contrast(${project.filters.contrast}%)
      saturate(${project.filters.saturate}%)
      grayscale(${project.filters.grayscale}%)
      sepia(${project.filters.sepia}%)
      blur(${project.filters.blur}px)
      hue-rotate(${project.filters.hueRotate}deg)
    `
  };

  return (
    <div className="h-full flex flex-col animate-in fade-in duration-300">
      {/* Undo/Redo Bar */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center justify-between">
         <div className="flex items-center gap-1">
            <button 
              onClick={undo}
              disabled={!canUndo}
              className={`p-2 rounded-lg transition-all ${canUndo ? 'text-slate-300 hover:bg-slate-800 active:scale-90' : 'text-slate-700'}`}
              title="Undo (Ctrl+Z)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 10h10a8 8 0 018 8v2M3 10l5 5m-5-5l5-5"/></svg>
            </button>
            <button 
              onClick={redo}
              disabled={!canRedo}
              className={`p-2 rounded-lg transition-all ${canRedo ? 'text-slate-300 hover:bg-slate-800 active:scale-90' : 'text-slate-700'}`}
              title="Redo (Ctrl+Shift+Z)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 10h-10a8 8 0 00-8 8v2M21 10l-5 5m5-5l-5-5"/></svg>
            </button>
         </div>
         <div className="flex items-center gap-4">
            <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest bg-slate-800/50 px-3 py-1 rounded-full">
               Layers: {1 + project.overlayImages.length + project.stickers.length + project.textOverlays.length}
            </div>
         </div>
      </div>

      <div className="relative flex-1 bg-slate-900 overflow-hidden flex items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 to-slate-950">
        <div className="relative shadow-[0_32px_64px_-12px_rgba(0,0,0,0.8)] overflow-hidden aspect-square max-w-full max-h-full bg-slate-800 rounded-lg group" style={{ width: '100%' }}>
          {project.generatedImage ? (
            <>
              <img 
                src={project.generatedImage} 
                className="w-full h-full object-contain select-none"
                style={filterStyle}
                alt="Workspace"
              />
              
              <div className="absolute inset-0 pointer-events-none">
                {project.overlayImages.map(img => (
                  <div 
                    key={img.id}
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer select-none hover:ring-2 hover:ring-indigo-500 rounded transition-all"
                    style={{ 
                      left: `${img.x}%`, 
                      top: `${img.y}%`, 
                      width: `${img.width}%`,
                      rotate: `${img.rotation}deg`
                    }}
                    onClick={() => removeOverlayImage(img.id)}
                  >
                    <img src={img.src} className="w-full h-auto rounded-sm shadow-lg" alt="Mixed Overlay" />
                  </div>
                ))}

                {project.stickers.map(sticker => (
                  <div 
                    key={sticker.id}
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer select-none hover:scale-110 active:scale-90 transition-transform"
                    style={{ 
                      left: `${sticker.x}%`, 
                      top: `${sticker.y}%`, 
                      fontSize: `${sticker.size}px`,
                      rotate: `${sticker.rotation}deg`
                    }}
                    onClick={() => removeSticker(sticker.id)}
                  >
                    {sticker.content}
                  </div>
                ))}
                
                {project.textOverlays.map(text => (
                  <div 
                    key={text.id}
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer select-none whitespace-nowrap drop-shadow-2xl font-black uppercase tracking-tight text-center px-4"
                    style={{ 
                      left: `${text.x}%`, 
                      top: `${text.y}%`, 
                      fontSize: `${text.fontSize}px`,
                      color: text.color,
                      fontFamily: text.fontFamily
                    }}
                    onClick={() => removeText(text.id)}
                  >
                    {text.content}
                  </div>
                ))}

                {project.watermark && (
                  <div className="absolute bottom-6 right-6 text-white/20 font-black text-[9px] uppercase tracking-[0.4em] select-none bg-black/40 px-3 py-1.5 rounded-full backdrop-blur-xl border border-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    TSK CREATIVE
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="w-16 h-16 bg-slate-900 rounded-3xl border border-slate-800 flex items-center justify-center text-3xl">
                🖼️
              </div>
              <div>
                <h3 className="text-slate-200 font-black uppercase tracking-widest text-sm">No Image Loaded</h3>
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Generate in Studio or Import below</p>
              </div>
            </div>
          )}

          {(loading || exporting) && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 animate-in fade-in">
              <div className="text-center space-y-6">
                <div className="relative mx-auto w-16 h-16">
                   <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
                   <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <div className="space-y-1">
                  <p className="text-white font-black uppercase tracking-widest text-sm">{exporting ? 'Processing High-Res' : 'Creative Blending'}</p>
                  <p className="text-indigo-400/60 text-[10px] font-bold uppercase tracking-widest animate-pulse">Wait for magic...</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-950 border-t border-slate-900 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        <div className="flex overflow-x-auto custom-scrollbar border-b border-slate-900/50">
          {[
            { id: 'import', label: 'Mix & Layer', icon: '📥' },
            { id: 'ai', label: 'AI Remix', icon: '🪄' },
            { id: 'filter', label: 'Filters', icon: '🌈' },
            { id: 'sticker', label: 'Stickers', icon: '⚡️' },
            { id: 'text', label: 'Text', icon: 'Aa' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 min-w-[70px] py-4 px-1 text-[9px] font-black uppercase tracking-[0.15em] transition-all flex flex-col items-center gap-2 ${
                activeTab === tab.id ? 'text-white bg-slate-900/50 relative after:absolute after:bottom-0 after:left-0 after:right-0 after:h-1 after:bg-indigo-500 shadow-inner' : 'text-slate-600 hover:text-slate-400'
              }`}
            >
              <span className={`text-xl transition-transform ${activeTab === tab.id ? 'scale-110' : ''}`}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 h-60 overflow-y-auto custom-scrollbar bg-slate-950/80 backdrop-blur-sm">
          {activeTab === 'import' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col items-center justify-center p-6 border border-slate-800 hover:border-indigo-500/40 rounded-3xl bg-slate-900/20 cursor-pointer group transition-all text-center">
                  <div className="w-10 h-10 bg-slate-900 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform border border-slate-800">
                    <svg className="w-5 h-5 text-slate-500 group-hover:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  </div>
                  <span className="text-[9px] font-black text-slate-500 group-hover:text-slate-300 uppercase tracking-widest">Add Mix Photo</span>
                  <input type="file" className="hidden" accept="image/*" onChange={handleMixPhotoUpload} />
                </label>

                <label className="flex flex-col items-center justify-center p-6 border border-slate-800 hover:border-pink-500/40 rounded-3xl bg-slate-900/20 cursor-pointer group transition-all text-center">
                  <div className="w-10 h-10 bg-slate-900 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform border border-slate-800">
                    <svg className="w-5 h-5 text-slate-500 group-hover:text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                  </div>
                  <span className="text-[9px] font-black text-slate-500 group-hover:text-slate-300 uppercase tracking-widest">Replace Base</span>
                  <input type="file" className="hidden" accept="image/*" onChange={onFileUpload} />
                </label>
              </div>

              {/* Layer Management */}
              {project.overlayImages.length > 0 && (
                <div className="space-y-3">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em] ml-1">Active Mix Layers</p>
                  <div className="space-y-2">
                    {project.overlayImages.map((overlay) => (
                      <div key={overlay.id} className="flex items-center gap-3 p-2 bg-slate-900 border border-slate-800 rounded-2xl group">
                        <img src={overlay.src} className="w-12 h-12 rounded-xl object-cover border border-slate-800" />
                        <div className="flex-1">
                           <p className="text-[10px] text-white font-black uppercase tracking-widest">Layer Mixing</p>
                           <p className="text-[8px] text-slate-500 font-bold uppercase">Ready for AI fusion</p>
                        </div>
                        <button 
                          onClick={() => onAIBlend(overlay.id)}
                          disabled={loading}
                          className="px-3 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl text-indigo-400 font-black text-[8px] uppercase tracking-widest transition-all disabled:opacity-50"
                        >
                          ✨ AI Blend
                        </button>
                        <button 
                          onClick={() => removeOverlayImage(overlay.id)}
                          className="p-2 text-slate-600 hover:text-red-400 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
              {/* Quick Action Grid */}
              <div className="grid grid-cols-3 gap-2">
                {AI_QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => onAIEdit(action.prompt)}
                    disabled={loading || !project.generatedImage}
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50 group"
                  >
                    <span className="text-xl mb-1 group-hover:scale-110 transition-transform">{action.icon}</span>
                    <span className="text-[8px] font-black uppercase tracking-tighter text-slate-400 group-hover:text-slate-200">{action.label}</span>
                  </button>
                ))}
              </div>

              {/* Manual Input */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-slate-900"></div>
                  <span className="text-[8px] font-black text-slate-700 uppercase tracking-[0.2em]">or manual remix</span>
                  <div className="h-px flex-1 bg-slate-900"></div>
                </div>
                <div className="relative">
                  <input 
                    type="text"
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="Describe custom changes..."
                    disabled={!project.generatedImage}
                    className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm text-slate-200 placeholder:text-slate-700 font-medium disabled:opacity-50"
                  />
                  <button 
                    onClick={() => onAIEdit(editPrompt)}
                    disabled={loading || !editPrompt.trim() || !project.generatedImage}
                    className="absolute right-2 top-2 bottom-2 px-5 bg-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-500 disabled:opacity-50 transition-all text-white shadow-lg shadow-indigo-500/20"
                  >
                    Remix
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'filter' && (
            <div className="grid grid-cols-2 gap-x-8 gap-y-5 animate-in slide-in-from-bottom-2 duration-300">
              {[
                { key: 'brightness', label: 'Brightness', unit: '%' },
                { key: 'contrast', label: 'Contrast', unit: '%' },
                { key: 'saturate', label: 'Vibrance', unit: '%' },
                { key: 'hueRotate', label: 'Color Shift', unit: '°', max: 360 }
              ].map(f => (
                <div className="space-y-2" key={f.key}>
                  <div className="flex justify-between text-[9px] text-slate-500 uppercase font-black tracking-widest">
                    <span>{f.label}</span>
                    <span className="text-indigo-400/60">{(project.filters as any)[f.key]}{f.unit}</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max={f.max || 200} 
                    value={(project.filters as any)[f.key]} 
                    disabled={!project.generatedImage}
                    onMouseDown={commitToHistory}
                    onTouchStart={commitToHistory}
                    onChange={(e) => handleFilterChange(f.key as any, Number(e.target.value))} 
                    className="w-full h-1 bg-slate-900 rounded-full appearance-none cursor-pointer accent-indigo-500 disabled:opacity-30" 
                  />
                </div>
              ))}
              <button 
                onClick={() => { commitToHistory(); setProject(p => ({ ...p, filters: { ...DEFAULT_FILTERS } })); }} 
                disabled={!project.generatedImage}
                className="col-span-2 py-3 text-[9px] text-indigo-400 font-black uppercase tracking-[0.25em] hover:bg-indigo-500/10 rounded-xl transition-all border border-indigo-500/20 disabled:opacity-50"
              >
                Restore Defaults
              </button>
            </div>
          )}

          {activeTab === 'sticker' && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 animate-in slide-in-from-bottom-2 duration-300">
              {STICKERS.map(s => (
                <button 
                  key={s} 
                  onClick={() => addSticker(s)}
                  disabled={!project.generatedImage}
                  className="aspect-square bg-slate-900 rounded-2xl text-2xl flex items-center justify-center hover:bg-slate-800 active:scale-90 transition-all border border-slate-800/50 shadow-lg disabled:opacity-30"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'text' && (
            <div className="space-y-5 animate-in slide-in-from-bottom-2 duration-300">
              <div className="relative">
                <input 
                  type="text"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Enter bold text..."
                  disabled={!project.generatedImage}
                  className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm text-slate-200 placeholder:text-slate-700 font-bold disabled:opacity-50"
                />
                <button 
                  onClick={addText}
                  disabled={!project.generatedImage || !newText.trim()}
                  className="absolute right-2 top-2 bottom-2 px-6 bg-white text-black rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all shadow-xl disabled:opacity-50"
                >
                  Add
                </button>
              </div>
              <div className="flex items-center justify-between p-4 bg-slate-900/40 rounded-2xl border border-slate-900/50">
                 <div className="space-y-0.5">
                   <p className="text-[10px] text-white font-black uppercase tracking-widest">Professional Branding</p>
                   <p className="text-[8px] text-slate-600 font-bold uppercase tracking-tight">Includes TSK logo on export</p>
                 </div>
                 <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={project.watermark} 
                      onChange={(e) => { commitToHistory(); setProject(p => ({ ...p, watermark: e.target.checked })); }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                 </label>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 bg-slate-950 border-t border-slate-900">
        <button 
          onClick={compositeAndDownload}
          disabled={exporting || !project.generatedImage}
          className="w-full py-5 bg-white text-black rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] shadow-[0_20px_40px_rgba(255,255,255,0.1)] hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-4 group disabled:opacity-50"
        >
          {exporting ? (
            <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />
          ) : (
            <svg className="w-5 h-5 group-hover:-translate-y-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          )}
          {exporting ? 'Processing...' : 'Finalize & Export'}
        </button>
      </div>
    </div>
  );
};

export default Editor;
