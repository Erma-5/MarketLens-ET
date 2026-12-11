import React from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Shield, MapPin, Heart, Mail, HelpCircle } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-surface border-t border-line-border mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand & Mission */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white group-hover:bg-primary-dark transition-colors">
                <TrendingUp className="w-4 h-4 text-accent-gold" />
              </div>
              <span className="text-base font-bold text-primary-dark">
                MarketLens <span className="text-accent-gold">ET</span>
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-content-secondary max-w-sm leading-relaxed">
              Better Prices. Stronger Communities. Community-driven price intelligence and verified
              supplier marketplace empowering consumers, vendors, and researchers across Ethiopia.
            </p>
            <div className="flex items-center gap-2 text-xs text-content-secondary">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <span>Arba Minch, Gamo Zone, South Ethiopia</span>
            </div>
          </div>

          {/* Platform & Markets */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-content-main mb-3">
              Explore Platform
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/marketplace" className="text-content-secondary hover:text-primary transition-colors">
                  Explore Marketplace
                </Link>
              </li>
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
                  Markets Directory
                </Link>
              </li>
              <li>
                <Link to="/submit" className="text-content-secondary hover:text-primary transition-colors">
                  Submit Observed Price
                </Link>
              </li>
            </ul>
          </div>

          {/* Company & Support */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-content-main mb-3">
              Company & Support
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link to="/about" className="text-content-secondary hover:text-primary transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="inline-flex items-center gap-1.5 text-content-secondary hover:text-primary transition-colors">
                  <Mail className="w-3.5 h-3.5" />
                  <span>Contact</span>
                </Link>
              </li>
              <li>
                <Link to="/support" className="inline-flex items-center gap-1.5 text-content-secondary hover:text-primary transition-colors">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Help & Support</span>
                </Link>
              </li>
              <li>
                <Link to="/settings/notifications" className="text-content-secondary hover:text-primary transition-colors">
                  Notification Preferences
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Trust */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-content-main mb-3">
              Policies & Data Trust
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm mb-3">
              <li>
                <Link to="/policies" className="text-content-secondary hover:text-primary transition-colors">
                  Privacy & Personalization Policy
                </Link>
              </li>
              <li>
                <Link to="/policies" className="text-content-secondary hover:text-primary transition-colors">
                  Terms & Marketplace Rules
                </Link>
              </li>
            </ul>
            <div className="flex items-start gap-2 text-[11px] text-content-secondary bg-surface-subtle/70 border border-line-border rounded-xl p-2.5 leading-relaxed">
              <Shield className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
              <p>
                Observed community reports, not merchant-guaranteed prices. Currency: ETB (canonical metric units).
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-line-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-content-secondary">
          <p>© {new Date().getFullYear()} MarketLens ET. Built for transparency and community empowerment.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/about" className="hover:text-primary transition-colors">About</Link>
            <Link to="/contact" className="hover:text-primary transition-colors">Contact</Link>
            <Link to="/policies" className="hover:text-primary transition-colors">Policies</Link>
            <Link to="/support" className="hover:text-primary transition-colors">Support</Link>
            <span className="inline-flex items-center gap-1 text-content-muted">
              <span>Crafted with</span>
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span>in Ethiopia</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
