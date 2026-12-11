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
  MessageSquare,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { useMessagingSocket } from '../../hooks/useMessagingSocket';
import { NotificationsDropdown } from './NotificationsDropdown';

interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { user, isAuthenticated, logout, isStaff, hasActiveSubscription } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState(() => {
    return localStorage.getItem('marketlens_selected_city') || 'Arba Minch';
  });
  const [isLocating, setIsLocating] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: unreadData } = useQuery({
    queryKey: ['unreadMessageCount'],
    queryFn: () => api.getUnreadMessageCount(),
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  useMessagingSocket({
    enabled: isAuthenticated,
    onNewMessage: () => {
      queryClient.invalidateQueries({ queryKey: ['unreadMessageCount'] });
    },
  });

  // Attempt browser geolocation auto-select if granted
  React.useEffect(() => {
    if (!localStorage.getItem('marketlens_selected_city') && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude } = pos.coords;
          // Approximate latitude check in Ethiopia:
          // Addis Ababa ~ 9.0, Hawassa ~ 7.0, Arba Minch ~ 6.0, Bahir Dar ~ 11.6
          if (latitude >= 8.5 && latitude <= 9.5) {
            handleCityChange('Addis Ababa');
          } else if (latitude >= 6.7 && latitude <= 7.3) {
            handleCityChange('Hawassa');
          } else if (latitude >= 11.2 && latitude <= 12.0) {
            handleCityChange('Bahir Dar');
          } else {
            handleCityChange('Arba Minch');
          }
        },
        () => {
          // Denied or unavailable, stay Arba Minch
        },
        { timeout: 5000 }
      );
    }
  }, []);

  const handleCityChange = (newCity: string) => {
    setSelectedCity(newCity);
    localStorage.setItem('marketlens_selected_city', newCity);
  };

  const handleDetectLocation = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude } = pos.coords;
        if (latitude >= 8.5 && latitude <= 9.5) {
          handleCityChange('Addis Ababa');
        } else if (latitude >= 6.7 && latitude <= 7.3) {
          handleCityChange('Hawassa');
        } else if (latitude >= 11.2 && latitude <= 12.0) {
          handleCityChange('Bahir Dar');
        } else {
          handleCityChange('Arba Minch');
        }
      },
      () => {
        setIsLocating(false);
      },
      { timeout: 6000 }
    );
  };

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
            <button
              type="button"
              onClick={handleDetectLocation}
              title="Auto-detect current city via GPS"
              className="hover:scale-110 transition-transform"
            >
              <MapPin className={`w-3.5 h-3.5 ${isLocating ? 'text-amber-500 animate-spin' : 'text-[#178354]'}`} />
            </button>
            <select
              value={selectedCity}
              onChange={(e) => handleCityChange(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer font-bold text-[#105C3B] pr-1"
            >
              <option value="Arba Minch">Arba Minch</option>
              <option value="Addis Ababa">Addis Ababa</option>
              <option value="Hawassa">Hawassa</option>
              <option value="Bahir Dar">Bahir Dar</option>
              <option value="Chencha">Chencha</option>
              <option value="Dilla">Dilla</option>
            </select>
          </div>
        </form>

        {/* Right: Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/marketplace"
            className="flex items-center gap-1.5 px-3 py-2 bg-[#EBF7F0] hover:bg-[#D5EFE0] text-[#105C3B] rounded-xl text-xs font-bold transition-all border border-[#D5EFE0]"
          >
            <span className="text-sm">🛒</span>
            <span>Explore Vendor Ads</span>
          </Link>

          <Link
            to="/submit"
            className="flex items-center gap-2 px-4 py-2 bg-[#178354] hover:bg-[#105C3B] text-white rounded-xl text-xs font-semibold shadow-sm transition-all transform active:scale-95 touch-target"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Price</span>
          </Link>

          {/* Direct Messages Link with Live Unread Badge */}
          {isAuthenticated && (
            <Link
              to="/messages"
              className="relative p-2 rounded-xl border border-[#E1E8E2] hover:bg-[#F2F6F3] text-[#17231D] transition-colors"
              title="Messages & Proposals"
            >
              <MessageSquare className="w-4 h-4 text-[#105C3B]" />
              {(unreadData?.unreadCount || 0) > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#105C3B] text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadData!.unreadCount > 99 ? '99+' : unreadData!.unreadCount}
                </span>
              )}
            </Link>
          )}

          {/* Notification Bell */}
          <NotificationsDropdown />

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
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E1E8E2] rounded-2xl shadow-hover py-2 z-50 animate-in fade-in">
                  <div className="px-4 py-2 border-b border-[#E1E8E2]">
                    <p className="text-xs font-bold text-[#17231D] truncate">{user?.displayName}</p>
                    <p className="text-[10px] text-[#65736A] truncate">{user?.email}</p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#E7F4EE] text-[#105C3B]">
                        {user?.role}
                      </span>
                      {hasActiveSubscription ? (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-100 text-emerald-800">
                          PREMIUM
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-100 text-amber-800">
                          FREE
                        </span>
                      )}
                    </div>
                  </div>
                  <Link
                    to="/my-subscription"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center justify-between px-4 py-2 text-xs text-[#17231D] hover:bg-[#F2F6F3]"
                  >
                    <span>My Subscription</span>
                    {!hasActiveSubscription && (
                      <span className="text-[10px] text-[#178354] font-bold">Upgrade</span>
                    )}
                  </Link>
                  <Link
                    to="/vendor/dashboard"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-xs font-semibold text-[#17231D] hover:bg-[#F2F6F3]"
                  >
                    Vendor Portal (My Ads)
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-xs font-semibold text-[#17231D] hover:bg-[#F2F6F3]"
                  >
                    Edit Profile
                  </Link>
                  <Link
                    to="/my-reports"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-xs text-[#17231D] hover:bg-[#F2F6F3]"
                  >
                    My Submissions
                  </Link>
                  {isStaff && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-semibold text-[#178354] hover:bg-[#F2F6F3]"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <Link
                    to="/settings/notifications"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-4 py-2 text-xs text-[#17231D] hover:bg-[#F2F6F3]"
                  >
                    Notification Settings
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
