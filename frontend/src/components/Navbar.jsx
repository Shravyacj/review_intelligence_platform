import { Link } from 'react-router-dom';
import { LayoutDashboard, LogOut, Code, User } from 'lucide-react';
import { getCurrentUser } from '../api';

export default function Navbar() {
  const user = getCurrentUser();

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  return (
    <nav className="bg-slate-800/80 backdrop-blur-md border-b border-slate-700/50 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-indigo-400">
          <Code className="w-6 h-6" />
          <span>TrustMarket</span>
        </Link>

        <div className="flex items-center gap-6">
          <Link to="/market" className="text-slate-300 hover:text-white transition-colors tracking-wide">Marketplace</Link>
          
          {user ? (
            <div className="flex items-center gap-4 border-l border-slate-700 pl-4">
              {user.role === 'seller' && (
                <Link to="/seller" className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300 transition-colors bg-emerald-400/10 px-4 py-1.5 rounded-full text-sm font-semibold tracking-wide">
                  <LayoutDashboard className="w-4 h-4" /> Seller Hub
                </Link>
              )}
              {user.role === 'admin' && (
                <Link to="/admin" className="flex items-center gap-2 text-rose-400 hover:text-rose-300 transition-colors bg-rose-400/10 px-4 py-1.5 rounded-full text-sm font-semibold tracking-wide">
                  <LayoutDashboard className="w-4 h-4" /> Analytics
                </Link>
              )}
              
              <div className="flex items-center gap-2 text-sm font-medium text-slate-400 bg-slate-800 px-3 py-1.5 rounded-md border border-slate-700">
                <User className="w-4 h-4" /> {user.sub}
              </div>
              <button onClick={handleLogout} className="text-slate-400 hover:text-red-400 p-2 transition-colors rounded-full hover:bg-red-400/10">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors">Login</Link>
              <Link to="/signup" className="px-5 py-2 text-sm font-medium bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg shadow-lg shadow-indigo-500/20 transition-all active:scale-95">Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
