import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Store, MapPin, Search, Calendar, ArrowRight, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { Badge } from '../components/common/Badge';

export const MarketsPage: React.FC = () => {
  const [search, setSearch] = useState('');

  const { data: markets, isLoading } = useQuery({
    queryKey: ['markets', search],
    queryFn: () => api.getMarkets({ search: search || undefined }),
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-content-main tracking-tight">
          Arba Minch Markets Directory
        </h1>
        <p className="text-sm text-content-secondary">
          Track commercial centers, farmer cooperatives, and neighborhood markets across Arba Minch, Gamo Zone.
        </p>
      </div>

      {/* Search Bar */}
      <div className="max-w-md bg-surface border border-line-border rounded-2xl p-2 shadow-subtle flex items-center gap-2">
        <Search className="w-5 h-5 text-content-secondary ml-2 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search market name, sub-city, or sub-region..."
          className="w-full bg-transparent text-sm text-content-main placeholder:text-content-muted focus:outline-none py-1"
        />
      </div>

      {/* Markets Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 bg-surface-subtle animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : markets && markets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {markets.map((market) => (
            <div
              key={market.id}
              className="bg-surface border border-line-border rounded-3xl p-6 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-primary-light text-primary flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5 text-accent-gold" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-content-main">{market.name}</h3>
                      <div className="flex items-center gap-1 text-xs text-content-secondary mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>
                          {market.city}, {market.region}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Badge variant="fresh">Active</Badge>
                </div>

                <p className="text-xs text-content-secondary leading-relaxed mt-4">
                  {market.description || 'Open commercial trade hub serving local community vendors and households.'}
                </p>
              </div>

              <div className="pt-4 border-t border-line-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="text-xs text-content-secondary">
                  <span className="font-semibold text-content-main text-sm">
                    {market._count?.priceReports || 0}
                  </span>{' '}
                  approved observations
                </div>

                <Link
                  to={`/compare?marketId=${market.id}`}
                  className="px-4 py-2 bg-surface-subtle hover:bg-primary hover:text-white text-content-main rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 touch-target"
                >
                  <span>Compare Prices Here</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-surface border border-line-border rounded-3xl p-12 text-center space-y-3">
          <Store className="w-12 h-12 text-content-muted mx-auto" />
          <h3 className="text-base font-semibold text-content-main">No markets found</h3>
          <p className="text-xs text-content-secondary">
            No markets match your search term. Try a different query.
          </p>
        </div>
      )}
    </div>
  );
};
