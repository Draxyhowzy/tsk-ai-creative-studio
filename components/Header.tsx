
import React from 'react';
import { AppView } from '../types';

interface HeaderProps {
  view: AppView;
  setView: (view: AppView) => void;
}

const Header: React.FC<HeaderProps> = ({ view, setView }) => {
  return (
    <header className="h-16 flex items-center justify-between px-6 bg-slate-950/50 backdrop-blur-md sticky top-0 z-50">
      <div className="flex items-center gap-2" onClick={() => setView('create')}>
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center font-black text-white cursor-pointer hover:bg-indigo-500 transition-colors">
          T
        </div>
        <span className="font-bold text-xl tracking-tight text-slate-200">TSK.</span>
      </div>
      
      <div className="flex items-center gap-3">
        <button className="p-2 text-slate-400 hover:text-slate-200 transition-colors">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
        </button>
      </div>
    </header>
  );
};

export default Header;
