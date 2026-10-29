import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Send,
  Bell,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('Arba Minch');
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/compare?search=${encodeURIComponent(search.trim())}`);
    } else {
      navigate('/compare');
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'ML';
    const parts = name.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E1E8E2] px-4 sm:px-6 py-2.5">
      <div className="flex items-center justify-between gap-4 max-w-[1600px] mx-auto">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="p-1.5 md:hidden text-content-secondary hover:text-content-main rounded-lg hover:bg-surface-subtle"
              aria-label="Toggle Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <Link to="/" className="flex items-center gap-2.5 group">
            {/* Leaf Icon inside rounded green container */}
            <div className="w-9 h-9 rounded-xl bg-[#178354] flex items-center justify-center text-white shadow-sm group-hover:bg-[#105C3B] transition-colors">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5 text-white"
              >
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-[#17231D] leading-none">
                MarketLens <span className="text-[#178354]">ET</span>
              </span>
              <span className="text-[10px] text-[#65736A] font-medium leading-tight mt-0.5">
                Better Prices. Stronger Communities.
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Search & Market Selector Pill */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex items-center flex-1 max-w-2xl bg-white border border-[#E1E8E2] rounded-xl px-3 py-1.5 shadow-sm focus-within:border-[#178354] focus-within:ring-2 focus-within:ring-[#178354]/10 transition-all"
        >
          <div className="flex items-center gap-2 flex-1">
            <Search className="w-4 h-4 text-[#8E9E94] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for products (e.g., tomatoes, rice, oil...)"
              className="w-full text-xs text-[#17231D] placeholder:text-[#8E9E94] bg-transparent focus:outline-none"
            />
          </div>

          <div className="h-5 w-[1px] bg-[#E1E8E2] mx-3" />

          {/* Location Selector */}
          <div className="flex items-center gap-1.5 text-xs text-[#17231D] font-medium shrink-0">
            <MapPin className="w-3.5 h-3.5 text-[#178354]" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer pr-1"
            >
              <option value="Arba Minch">Arba Minch</option>
              <option value="Chencha">Chencha</option>
              <option value="Dilla">Dilla</option>
              <option value="Hawassa">Hawassa</option>
            </select>
          </div>
        </form>

        {/* Right: Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/submit"
            className="flex items-center gap-2 px-4 py-2 bg-[#178354] hover:bg-[#105C3B] text-white rounded-xl text-xs font-semibold shadow-sm transition-all transform active:scale-95 touch-target"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Price</span>
          </Link>

          {/* Notification Bell */}
          <button
            className="p-2 text-[#65736A] hover:text-[#17231D] rounded-xl hover:bg-surface-subtle relative transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#178354] rounded-full ring-2 ring-white" />
          </button>

          {/* User Profile Pill */}
          {isAuthenticated ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full border border-[#E1E8E2] hover:bg-surface-subtle transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-[#17231D] text-white text-[11px] font-bold flex items-center justify-center">
                  {getInitials(user?.displayName)}
                </div>
                <span className="text-xs font-semibold text-[#17231D] hidden sm:inline max-w-[110px] truncate">
                  {user?.displayName || 'Ermias Gesgis'}
                </span>
                <ChevronDown className="w-3 h-3 text-[#65736A]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-[#E1E8E2] rounded-2xl shadow-hover py-2 z-50 animate-in fade-in">
                  <div className="px-4 py-2 border-b border-[#E1E8E2]">
                    <p className="text-xs font-bold text-[#17231D] truncate">{user?.displayName}</p>
                    <p className="text-[10px] text-[#65736A] truncate">{user?.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-[#E7F4EE] text-[#105C3B]">
                      {user?.role}
                    </span>
                  </div>
                  <Link
                    to="/my-reports"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-xs text-[#17231D] hover:bg-[#F2F6F3]"
                  >
                    My Submissions
                  </Link>
                  <Link
                    to="/admin"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-xs text-[#17231D] hover:bg-[#F2F6F3]"
                  >
                    Admin Dashboard
                  </Link>
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 border-t border-[#E1E8E2] mt-1"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                to="/login"
                className="px-3 py-1.5 text-xs font-semibold text-[#17231D] hover:bg-surface-subtle rounded-lg transition-colors"
              >
                Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
