
import React from 'react';
import { Search, User as UserIcon, Bell, Sun, Moon } from 'lucide-react';
import { LogoIcon } from '../constants';
import { User } from '../types';

interface NavbarProps {
  user: User;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSearch: (query: string) => void;
  onProfileClick: () => void;
  onHomeClick: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, theme, onToggleTheme, onSearch, onProfileClick, onHomeClick }) => {
  const [searchVal, setSearchVal] = React.useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchVal);
  };

  return (
    <nav className="sticky top-0 z-50 glass border-b border-slate-200 dark:border-slate-800 px-4 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-2 cursor-pointer group" onClick={onHomeClick}>
          <div className="transition-transform duration-300 group-hover:rotate-12">
            <LogoIcon />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 bg-clip-text text-transparent hidden sm:block">
            AnonNode
          </span>
        </div>

        <form onSubmit={handleSearch} className="flex-1 max-w-md mx-4 relative">
          <input
            type="text"
            placeholder="Search #PostNumber..."
            className="w-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all text-slate-800 dark:text-slate-200"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
          <Search className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" size={16} />
        </form>

        <div className="flex items-center space-x-1 sm:space-x-3">
          <button 
            onClick={onToggleTheme}
            className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-all active:scale-90"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <button className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors relative hidden sm:block">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-cyan-500 rounded-full"></span>
          </button>
          
          <button 
            onClick={onProfileClick}
            className="flex items-center space-x-2 p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors border border-transparent hover:border-slate-300 dark:hover:border-slate-700"
          >
            <div className="w-8 h-8 rounded-full bg-slate-300 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <UserIcon size={18} />
            </div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 pr-2 hidden md:block">
              {user.username}
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
};
