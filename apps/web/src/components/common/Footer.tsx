import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Shield, MapPin, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-surface border-t border-line-border mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand & Mission */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
                <TrendingUp className="w-4 h-4 text-accent-gold" />
              </div>
              <span className="text-base font-bold text-primary-dark">
                MarketLens <span className="text-accent-gold">ET</span>
              </span>
            </div>
            <p className="text-sm text-content-secondary max-w-md leading-relaxed">
              Better Prices. Stronger Communities. An open, community-driven price intelligence
              platform empowering consumers, local vendors, and researchers across Ethiopia with
              transparent, observed market prices.
            </p>
            <div className="flex items-center gap-2 text-xs text-content-secondary">
              <MapPin className="w-4 h-4 text-primary" />
              <span>Initiative starting in Arba Minch, Gamo Zone, South Ethiopia</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-content-main mb-3">
              Explore Markets
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/compare" className="text-content-secondary hover:text-primary transition-colors">
                  Price Comparisons
                </Link>
              </li>
              <li>
                <Link to="/history" className="text-content-secondary hover:text-primary transition-colors">
                  Historical Price Trends
                </Link>
              </li>
              <li>
                <Link to="/markets" className="text-content-secondary hover:text-primary transition-colors">
                  Arba Minch Markets Directory
                </Link>
              </li>
              <li>
                <Link to="/submit" className="text-content-secondary hover:text-primary transition-colors">
                  Submit Observed Price
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Principles */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-content-main mb-3">
              Data Trust & Quality
            </h4>
            <div className="space-y-2 text-xs text-content-secondary leading-relaxed">
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <p>
                  Prices represent community-observed reports, not merchant-guaranteed prices. Always check observation dates and sample sizes.
                </p>
              </div>
              <p className="pt-2 text-[11px] text-content-muted">
                Currency: Ethiopian Birr (ETB). Normalized to canonical metric units.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-line-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-content-secondary">
          <p>© {new Date().getFullYear()} MarketLens ET. Built for transparency and community empowerment.</p>
          <div className="flex items-center gap-1 text-content-muted">
            <span>Crafted with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>for Ethiopian local markets</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
