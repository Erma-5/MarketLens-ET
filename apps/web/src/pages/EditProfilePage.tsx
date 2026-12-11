import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Save, Store, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export function EditProfilePage() {
  const { user: rawUser, isAuthenticated, isLoading } = useAuth();
  const user = rawUser as any;
  const queryClient = useQueryClient();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [mapLink, setMapLink] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setEmail(user.email || '');
      setMapLink(user.vendorProfile?.mapLink || user.mapLink || '');
      setBusinessName(user.vendorProfile?.businessName || '');
      setContactPhone(user.vendorProfile?.contactPhone || '');
      setAddress1(user.vendorProfile?.address1 || '');
      setAddress2(user.vendorProfile?.address2 || '');
    }
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: () =>
      api.updateMyProfile({
        displayName,
        email,
        mapLink,
        ...(user?.vendorProfile
          ? { businessName, contactPhone, address1, address2 }
          : {}),
      }),
    onSuccess: (res) => {
      setErrorMsg('');
      setSuccessMsg(res.message || 'Profile updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
    onError: (err: any) => {
      setSuccessMsg('');
      setErrorMsg(err?.message || 'Failed to update profile.');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-sm text-[#65736A]">
        Loading profile...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <p className="text-sm text-[#65736A]">Please sign in to edit your profile.</p>
        <Link
          to="/login"
          className="inline-block px-4 py-2 rounded-xl bg-[#105C3B] text-white text-xs font-bold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#65736A] hover:text-[#105C3B] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-[#17231D]">Edit My Profile</h1>
          <p className="text-xs text-[#65736A]">
            Update your personal details{user.vendorProfile ? ', trade name, and business address' : ''}.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateMutation.mutate();
        }}
        className="bg-white border border-[#E1E8E2] rounded-2xl p-6 space-y-5 shadow-sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#105C3B] uppercase">
            <UserIcon className="w-4 h-4" />
            <span>Account Information</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#65736A] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#105C3B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#65736A] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#105C3B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#65736A] mb-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                Map Link (optional)
              </span>
            </label>
            <input
              type="url"
              value={mapLink}
              onChange={(e) => setMapLink(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#105C3B]"
            />
          </div>
        </div>

        {user.vendorProfile && (
          <div className="pt-4 border-t border-[#E1E8E2] space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#105C3B] uppercase">
              <Store className="w-4 h-4" />
              <span>Vendor / Trade Information</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#65736A] mb-1">
                  Trade / Business Name
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#105C3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#65736A] mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+251..."
                  className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#105C3B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#65736A] mb-1">
                  Address 1
                </label>
                <input
                  type="text"
                  value={address1}
                  onChange={(e) => setAddress1(e.target.value)}
                  placeholder="e.g. Sebategna, Merkato"
                  className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#105C3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#65736A] mb-1">
                  Address 2 (optional)
                </label>
                <input
                  type="text"
                  value={address2}
                  onChange={(e) => setAddress2(e.target.value)}
                  placeholder="Building, floor, or shop number"
                  className="w-full px-3 py-2 text-sm border border-[#E1E8E2] rounded-xl focus:outline-none focus:border-[#105C3B]"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#105C3B] hover:bg-[#0D4B30] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{updateMutation.isPending ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
