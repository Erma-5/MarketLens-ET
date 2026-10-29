import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Scale,
  TrendingUp,
  MapPin,
  Calendar,
  CheckSquare,
  Shield,
  Info,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const { isStaff } = useAuth();

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/compare', label: 'Compare Prices', icon: Scale },
    { to: '/history', label: 'Price History', icon: TrendingUp },
    { to: '/markets', label: 'Markets', icon: MapPin },
    { to: '/products', label: 'Products', icon: Calendar },
    { to: '/my-reports', label: 'My Submissions', icon: CheckSquare },
    { to: '/admin', label: 'Admin Dashboard', icon: Shield },
  ];

  return (
    <aside className="w-56 shrink-0 flex flex-col justify-between py-6 px-3 bg-[#F8FAF7] border-r border-[#E1E8E2] min-h-[calc(100vh-65px)]">
      {/* Top Nav List */}
      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#E7F4EE] text-[#105C3B] font-semibold shadow-xs'
                    : 'text-[#65736A] hover:text-[#17231D] hover:bg-white/80'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Info Card */}
      <div className="pt-6">
        <div className="bg-white/80 border border-[#E1E8E2] rounded-2xl p-3.5 space-y-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <div className="w-5 h-5 rounded-full bg-[#E1E8E2]/60 flex items-center justify-center shrink-0 mt-0.5">
              <Info className="w-3 h-3 text-[#65736A]" />
            </div>
            <p className="text-[10px] text-[#65736A] leading-relaxed">
              MarketLens ET reports observed data, not guaranteed prices. Always check the observation
              date, number of reports and verification status before making decisions.
            </p>
          </div>

          <div className="pt-2 border-t border-[#E1E8E2]/60 flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-[#178354] flex items-center justify-center text-white shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3 h-3">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              </svg>
            </div>
            <span className="text-[9px] font-bold text-[#105C3B] leading-tight">
              Better Prices.<br />Stronger Communities.
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
