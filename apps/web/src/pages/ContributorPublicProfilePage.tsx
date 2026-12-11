import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Award,
  MapPin,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Tag,
  ArrowLeft,
  User,
  ShoppingBag,
} from 'lucide-react';
import { api } from '../lib/api';

export const ContributorPublicProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    api
      .getContributorPublicProfile(id)
      .then((data) => {
        setProfile(data);
        setError(null);
      })
      .catch((err) => {
        console.error('Failed to load contributor profile:', err);
        setError(err.message || 'Contributor profile not found or could not be loaded.');
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-3 border-[#105C3B] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#65736A] font-medium">Loading verified contributor profile...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold font-serif text-[#17231D]">Contributor Not Found</h2>
        <p className="text-[#65736A] max-w-md mx-auto">{error || 'This user profile does not exist or has not contributed any approved reports yet.'}</p>
        <Link
          to="/compare"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#105C3B] text-white rounded-xl font-bold text-sm shadow hover:bg-[#0c472d] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Price Comparison
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-in fade-in">
      {/* Top Navigation */}
      <div>
        <Link
          to="/compare"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#65736A] hover:text-[#105C3B] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Market Insights
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="bg-[#FCFBF7] border border-[#E9E5DB] rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#E7F4EE]/50 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-linear-to-br from-[#105C3B] to-[#1E3B2F] text-white flex items-center justify-center text-2xl font-black font-serif shadow-md">
              {profile.displayName?.charAt(0)?.toUpperCase() || 'C'}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black font-serif text-[#17231D]">
                  {profile.displayName}
                </h1>
                {profile.verificationStatus === 'VERIFIED' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E7F4EE] text-[#105C3B] border border-[#105C3B]/20">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified Contributor
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs text-[#65736A] flex-wrap">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#105C3B]" />
                  {profile.generalLocation}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Active since {new Date(profile.joinedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#E9E5DB]/70 text-[#17231D] font-semibold text-[11px]">
                  Role: {profile.role}
                </span>
              </div>
            </div>
          </div>

          {/* Badge & Reputation Card */}
          <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1 bg-white/80 sm:bg-transparent border sm:border-0 border-[#E9E5DB] p-3 sm:p-0 rounded-2xl w-full sm:w-auto justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#105C3B] bg-[#E7F4EE] px-3 py-1 rounded-full border border-[#105C3B]/20">
              <Award className="w-4 h-4" />
              <span>{profile.badge}</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#65736A]">Reputation Score: </span>
              <span className="text-lg font-black font-serif text-[#17231D]">{profile.reputationScore} pts</span>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-8 pt-6 border-t border-[#E9E5DB]">
          <div className="bg-white p-4 rounded-2xl border border-[#E9E5DB]/70">
            <div className="text-xs text-[#65736A] font-medium">Approved Submissions</div>
            <div className="text-2xl font-black font-serif text-[#105C3B] mt-1">{profile.totalApprovedReports}</div>
            <div className="text-[10px] text-[#8C9A90] mt-0.5">100% verified data</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-[#E9E5DB]/70">
            <div className="text-xs text-[#65736A] font-medium">Primary Market</div>
            <div className="text-base font-bold text-[#17231D] mt-1 truncate">{profile.primaryMarket || 'Arba Minch Central'}</div>
            <div className="text-[10px] text-[#8C9A90] mt-0.5">Most active coverage</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-[#E9E5DB]/70">
            <div className="text-xs text-[#65736A] font-medium">Trust Tier</div>
            <div className="text-base font-bold text-[#105C3B] mt-1 flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" />
              {profile.badge}
            </div>
            <div className="text-[10px] text-[#8C9A90] mt-0.5">Community recognized</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-[#E9E5DB]/70">
            <div className="text-xs text-[#65736A] font-medium">Transparency Guarantee</div>
            <div className="text-base font-bold text-amber-700 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              Public Record
            </div>
            <div className="text-[10px] text-[#8C9A90] mt-0.5">No unapproved observations</div>
          </div>
        </div>
      </div>

      {/* Contribution History */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold font-serif text-[#17231D]">Approved Contribution History</h2>
            <p className="text-xs text-[#65736A]">
              Transparent record of verified price reports submitted by {profile.displayName}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#E7F4EE] text-[#105C3B] rounded-lg">
            {profile.recentContributions?.length || 0} observations shown
          </span>
        </div>

        {profile.recentContributions?.length === 0 ? (
          <div className="p-8 text-center bg-[#FCFBF7] border border-[#E9E5DB] rounded-2xl">
            <ShoppingBag className="w-8 h-8 text-[#8C9A90] mx-auto mb-2" />
            <p className="text-sm text-[#65736A]">No approved reports on public record yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto bg-[#FCFBF7] border border-[#E9E5DB] rounded-2xl shadow-xs">
            <table className="w-full text-left text-xs text-[#17231D]">
              <thead className="bg-[#F4F1EA] text-[#65736A] font-bold border-b border-[#E9E5DB]">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Market & City</th>
                  <th className="py-3 px-4">Reported Price</th>
                  <th className="py-3 px-4">Quality Grade</th>
                  <th className="py-3 px-4">Observation Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E5DB]/70">
                {profile.recentContributions.map((c: any) => (
                  <tr key={c.id} className="hover:bg-black/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-bold text-[#17231D] flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#105C3B]" />
                      {c.productName}
                    </td>
                    <td className="py-3.5 px-4 text-[#65736A]">
                      <span className="font-semibold text-[#17231D]">{c.marketName}</span> ({c.city})
                    </td>
                    <td className="py-3.5 px-4 font-black font-serif text-[#105C3B]">
                      {c.price.toFixed(2)} ETB / {c.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#E9E5DB]/60 text-[#17231D]">
                        {c.qualityGrade || 'STANDARD'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#65736A]">
                      {new Date(c.observationDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F4EE] text-[#105C3B]">
                        <CheckCircle2 className="w-3 h-3" />
                        APPROVED
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
