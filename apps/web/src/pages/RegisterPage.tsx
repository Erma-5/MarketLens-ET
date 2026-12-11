import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  AlertCircle,
  Eye,
  EyeOff,
  MapPin,
  Plus,
  Store,
  User,
  UserPlus,
  X,
} from 'lucide-react';

interface GoogleProfileState {
  email: string;
  displayName: string;
  googleId: string | null;
  idToken?: string;
}

export const RegisterPage: React.FC = () => {
  const { register, googleAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';

  const [accountType, setAccountType] = useState<'USER' | 'VENDOR'>('USER');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Vendor fields
  const [businessName, setBusinessName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [addressPicklist, setAddressPicklist] = useState<Array<{ id: string; label: string; isCustom: boolean }>>([]);
  const [address1Mode, setAddress1Mode] = useState<'picklist' | 'manual'>('picklist');
  const [address1Pick, setAddress1Pick] = useState('');
  const [address1Manual, setAddress1Manual] = useState('');
  const [showAddress2, setShowAddress2] = useState(false);
  const [address2Mode, setAddress2Mode] = useState<'picklist' | 'manual'>('manual');
  const [address2Pick, setAddress2Pick] = useState('');
  const [address2Manual, setAddress2Manual] = useState('');

  // Shared / Customer Map link
  const [mapLink, setMapLink] = useState('');

  // Google Auth state
  const [googleConfig, setGoogleConfig] = useState<{ enabled: boolean; clientId: string | null }>({
    enabled: false,
    clientId: null,
  });
  const [googleProfile, setGoogleProfile] = useState<GoogleProfileState | null>(null);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleModalEmail, setGoogleModalEmail] = useState('');
  const [googleModalName, setGoogleModalName] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api
      .getAddressPicklist()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setAddressPicklist(list);
          setAddress1Pick(list[0].label);
        } else {
          setAddress1Mode('manual');
        }
      })
      .catch(() => {
        setAddress1Mode('manual');
      });

    api
      .getGoogleAuthConfig()
      .then((cfg) => setGoogleConfig(cfg))
      .catch(() => { });

    const state = location.state as { googleProfile?: GoogleProfileState } | null;
    if (state?.googleProfile) {
      setGoogleProfile(state.googleProfile);
      setDisplayName(state.googleProfile.displayName || '');
      setEmail(state.googleProfile.email || '');
    }
  }, [location.state]);

  const isValidHttpUrl = (val: string) => {
    try {
      const u = new URL(val.trim());
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const resolveVendorAddresses = () => {
    const addr1 = (address1Mode === 'picklist' ? address1Pick : address1Manual).trim();
    const addr2 = showAddress2
      ? (address2Mode === 'picklist' ? address2Pick : address2Manual).trim()
      : '';
    return {
      address1: addr1,
      address2: addr2 || undefined,
      isCustomAddress1: address1Mode === 'manual',
      isCustomAddress2: showAddress2 && address2Mode === 'manual',
    };
  };

  const validateForm = (isGoogleCompletion: boolean): string | null => {
    if (accountType !== 'USER' && accountType !== 'VENDOR') {
      return 'Please select a valid account role: Customer / Shopper or Vendor / Shop Owner.';
    }
    if (!displayName.trim() || displayName.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    if (!isGoogleCompletion) {
      if (!email.trim()) {
        return 'Please enter your email address.';
      }
      if (password.length < 8) {
        return 'Password must be at least 8 characters long.';
      }
    }

    if (accountType === 'VENDOR') {
      if (!isGoogleCompletion && password !== confirmPassword) {
        return 'Passwords do not match. Please repeat your password carefully.';
      }
      if (!businessName.trim()) {
        return 'Please enter your Business / Shop name.';
      }
      if (!contactPhone.trim()) {
        return 'Please enter your Business phone number.';
      }
      const { address1 } = resolveVendorAddresses();
      if (!address1) {
        return 'Please select an address from the picklist or enter your business address manually.';
      }
      if (mapLink.trim() && !isValidHttpUrl(mapLink)) {
        return 'Location / Map link must be a valid URL starting with http:// or https://.';
      }
    } else {
      if (!mapLink.trim()) {
        return 'Please provide your location Map link (e.g. a Google Maps URL).';
      }
      if (!isValidHttpUrl(mapLink)) {
        return 'Map link must be a valid URL starting with http:// or https://.';
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const isGoogleCompletion = Boolean(googleProfile);
    const validationError = validateForm(isGoogleCompletion);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const vendorAddresses = accountType === 'VENDOR' ? resolveVendorAddresses() : null;

      if (isGoogleCompletion && googleProfile) {
        const res = await googleAuth({
          email: googleProfile.email,
          displayName: displayName.trim(),
          googleId: googleProfile.googleId || undefined,
          role: accountType,
          businessName: accountType === 'VENDOR' ? businessName.trim() : undefined,
          contactPhone: accountType === 'VENDOR' ? contactPhone.trim() : undefined,
          address1: vendorAddresses?.address1,
          address2: vendorAddresses?.address2,
          isCustomAddress1: vendorAddresses?.isCustomAddress1,
          isCustomAddress2: vendorAddresses?.isCustomAddress2,
          mapLink: mapLink.trim() || undefined,
        });
        if (!res.requiresProfileCompletion) {
          navigate(accountType === 'VENDOR' ? '/vendor/dashboard' : redirectPath);
        }
      } else {
        await register({
          displayName: displayName.trim(),
          email: email.trim(),
          password,
          confirmPassword: accountType === 'VENDOR' ? confirmPassword : password,
          role: accountType,
          businessName: accountType === 'VENDOR' ? businessName.trim() : undefined,
          contactPhone: accountType === 'VENDOR' ? contactPhone.trim() : undefined,
          address1: vendorAddresses?.address1,
          address2: vendorAddresses?.address2,
          isCustomAddress1: vendorAddresses?.isCustomAddress1,
          isCustomAddress2: vendorAddresses?.isCustomAddress2,
          mapLink: mapLink.trim() || undefined,
        });
        navigate(accountType === 'VENDOR' ? '/vendor/dashboard' : redirectPath);
      }
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Please review your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    setError(null);
    if (googleConfig.enabled && googleConfig.clientId && (window as any).google?.accounts?.id) {
      (window as any).google.accounts.id.initialize({
        client_id: googleConfig.clientId,
        callback: async (response: any) => {
          if (!response?.credential) {
            setError('Google authentication was cancelled or failed.');
            return;
          }
          setIsSubmitting(true);
          try {
            const res = await googleAuth({ idToken: response.credential });
            if (!res.requiresProfileCompletion) {
              navigate(redirectPath);
            } else if (res.googleProfile) {
              setGoogleProfile(res.googleProfile);
              setDisplayName(res.googleProfile.displayName);
              setEmail(res.googleProfile.email);
            }
          } catch (err: any) {
            setError(err?.message || 'Unable to authenticate with Google.');
          } finally {
            setIsSubmitting(false);
          }
        },
      });
      (window as any).google.accounts.id.prompt();
      return;
    }

    // Guided Google account continuation dialog
    setGoogleModalEmail(email || '');
    setGoogleModalName(displayName || '');
    setShowGoogleModal(true);
  };

  const handleGoogleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!googleModalEmail.trim()) {
      setError('Please enter your Google account email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await googleAuth({
        email: googleModalEmail.trim(),
        displayName: googleModalName.trim() || googleModalEmail.split('@')[0],
      });
      setShowGoogleModal(false);
      if (!res.requiresProfileCompletion) {
        navigate(redirectPath);
      } else if (res.googleProfile) {
        setGoogleProfile(res.googleProfile);
        setDisplayName(res.googleProfile.displayName);
        setEmail(res.googleProfile.email);
      }
    } catch (err: any) {
      setShowGoogleModal(false);
      setError(err?.message || 'Google sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto my-8 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-white mx-auto shadow-card">
          <UserPlus className="w-6 h-6 text-accent-gold" />
        </div>
        <h1 className="text-2xl font-black text-content-main tracking-tight">
          {googleProfile ? 'Complete Your Google Registration' : 'Join MarketLens ET'}
        </h1>
        <p className="text-xs text-content-secondary">
          {googleProfile
            ? `Signed in as ${googleProfile.email}. Please select your account role and provide the required details.`
            : 'Register as a Vendor / Shop Owner or Customer / Shopper to access verified market data and actions.'}
        </p>
      </div>

      {/* Register Card */}
      <div className="bg-surface border border-line-border rounded-3xl p-6 sm:p-8 shadow-card space-y-5">
        {/* Red Rectangular Error Banner */}
        {error && (
          <div
            role="alert"
            className="w-full p-3.5 bg-red-50 border-2 border-red-500 rounded-lg text-xs font-medium text-red-800 flex items-start gap-2.5 shadow-2xs"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-red-900">Registration Error</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Continue with Google */}
        {!googleProfile ? (
          <>
            <button
              type="button"
              onClick={handleGoogleContinue}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-line-border rounded-xl text-sm font-semibold text-content-main flex items-center justify-center gap-2.5 shadow-2xs transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-line-border" />
              <span className="shrink mx-3 text-[11px] font-semibold uppercase text-content-secondary">
                Or register with email
              </span>
              <div className="flex-grow border-t border-line-border" />
            </div>
          </>
        ) : (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2 text-xs text-emerald-900">
            <span>
              Continuing with Google: <strong>{googleProfile.email}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setGoogleProfile(null);
                setEmail('');
              }}
              className="text-emerald-700 hover:underline font-semibold cursor-pointer"
            >
              Change
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Account Role Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Account Type *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAccountType('USER');
                  setError(null);
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${accountType === 'USER'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-surface-subtle text-content-main border-line-border hover:bg-surface'
                  }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Customer / Shopper</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountType('VENDOR');
                  setError(null);
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${accountType === 'VENDOR'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-surface-subtle text-content-main border-line-border hover:bg-surface'
                  }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Vendor / Shop Owner</span>
              </button>
            </div>
          </div>

          {/* Full Name */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase text-content-secondary">
              Full Name *
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Abebech Tadesse"
              required
              minLength={2}
              maxLength={80}
              className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
            />
          </div>

          {/* Vendor / Shop Owner Specific Fields */}
          {accountType === 'VENDOR' && (
            <>
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase text-content-secondary">
                  Business / Shop Name *
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Almaz Highland Produce / Shop #14"
                  required
                  className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
                />
              </div>

              {/* Address 1 (Picklist or Manual) */}
              <div className="space-y-2 p-3.5 bg-surface-subtle/60 border border-line-border rounded-2xl">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold uppercase text-content-secondary">
                    Business Address 1 *
                  </label>
                  {addressPicklist.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setAddress1Mode((m) => (m === 'picklist' ? 'manual' : 'picklist'))
                      }
                      className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                    >
                      {address1Mode === 'picklist'
                        ? 'Enter manually instead'
                        : 'Select from picklist'}
                    </button>
                  )}
                </div>

                {address1Mode === 'picklist' && addressPicklist.length > 0 ? (
                  <select
                    value={address1Pick}
                    onChange={(e) => setAddress1Pick(e.target.value)}
                    className="w-full py-2.5 px-3 bg-white border border-line-border rounded-xl text-sm text-content-main touch-target"
                  >
                    {addressPicklist.map((addr) => (
                      <option key={addr.id} value={addr.label}>
                        {addr.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={address1Manual}
                    onChange={(e) => setAddress1Manual(e.target.value)}
                    placeholder="e.g. Merkato, Tana Building Ground Floor, Addis Ababa"
                    className="w-full py-2.5 px-3 bg-white border border-line-border rounded-xl text-sm text-content-main touch-target"
                  />
                )}

                {!showAddress2 ? (
                  <button
                    type="button"
                    onClick={() => setShowAddress2(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer pt-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add a second address (optional)</span>
                  </button>
                ) : (
                  <div className="space-y-1.5 pt-2 border-t border-line-border">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-semibold uppercase text-content-secondary">
                        Business Address 2 (Optional)
                      </label>
                      <div className="flex items-center gap-2">
                        {addressPicklist.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setAddress2Mode((m) => (m === 'picklist' ? 'manual' : 'picklist'))
                            }
                            className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            {address2Mode === 'picklist' ? 'Enter manually' : 'Use picklist'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddress2(false);
                            setAddress2Manual('');
                          }}
                          className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {address2Mode === 'picklist' && addressPicklist.length > 0 ? (
                      <select
                        value={address2Pick}
                        onChange={(e) => setAddress2Pick(e.target.value)}
                        className="w-full py-2.5 px-3 bg-white border border-line-border rounded-xl text-sm text-content-main touch-target"
                      >
                        <option value="">-- Select secondary address --</option>
                        {addressPicklist.map((addr) => (
                          <option key={addr.id} value={addr.label}>
                            {addr.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={address2Manual}
                        onChange={(e) => setAddress2Manual(e.target.value)}
                        placeholder="e.g. Bole Medhanialem Branch, Addis Ababa"
                        className="w-full py-2.5 px-3 bg-white border border-line-border rounded-xl text-sm text-content-main touch-target"
                      />
                    )}
                  </div>
                )}

                <p className="text-[11px] text-content-secondary">
                  Newly entered addresses are automatically added to the picklist for future use and can be edited by an admin if there is a spelling error.
                </p>
              </div>

              {/* Optional Map Link for Vendor */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase text-content-secondary">
                  Location Link / Map (Optional)
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-content-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={mapLink}
                    onChange={(e) => setMapLink(e.target.value)}
                    placeholder="https://maps.google.com/?q=9.03,38.74"
                    className="w-full py-2.5 pl-9 pr-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
                  />
                </div>
              </div>

              {/* Business Phone */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase text-content-secondary">
                  Business Phone Number *
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+251 911 234567"
                  required
                  className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
                />
              </div>
            </>
          )}

          {/* Email */}
          {!googleProfile && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase text-content-secondary">
                Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full py-2.5 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
              />
            </div>
          )}

          {/* Password (with Eye Icon) */}
          {!googleProfile && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase text-content-secondary">
                Password (min 8 characters) *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  className="w-full py-2.5 pl-3 pr-10 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-content-secondary hover:text-content-main cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {/* Repeat Password for Vendor / Shop Owner */}
          {!googleProfile && accountType === 'VENDOR' && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase text-content-secondary">
                Repeat Password *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={8}
                  className="w-full py-2.5 pl-3 pr-10 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide repeat password' : 'Show repeat password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-content-secondary hover:text-content-main cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {/* Map Link for Customer / Shopper */}
          {accountType === 'USER' && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase text-content-secondary">
                Map Link *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-content-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={mapLink}
                  onChange={(e) => setMapLink(e.target.value)}
                  placeholder="https://maps.google.com/?q=9.03,38.74"
                  required
                  className="w-full py-2.5 pl-9 pr-3 bg-surface-subtle border border-line-border rounded-xl text-sm text-content-main focus:bg-white touch-target"
                />
              </div>
              <p className="text-[11px] text-content-secondary">
                Share your Google Maps or location link to help match nearby verified markets.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white rounded-xl text-sm font-bold shadow-sm transition-all transform active:scale-98 touch-target mt-2 cursor-pointer"
          >
            {isSubmitting
              ? 'Saving Registration...'
              : googleProfile
                ? 'Complete Google Registration'
                : accountType === 'VENDOR'
                  ? 'Create Vendor Account'
                  : 'Create Customer Account'}
          </button>
        </form>

        <div className="text-center text-xs text-content-secondary pt-1">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </div>
      </div>

      {/* Google Account Continuation Modal (when GIS client ID isn't configured) */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line-border rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-content-main">Continue with Google</h3>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="p-1 rounded-lg hover:bg-surface-subtle cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-content-secondary">
              Enter your Google account details to continue. If this is your first time, you will complete your role and required profile fields next.
            </p>
            <form onSubmit={handleGoogleModalSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase text-content-secondary">
                  Google Email *
                </label>
                <input
                  type="email"
                  required
                  value={googleModalEmail}
                  onChange={(e) => setGoogleModalEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full py-2 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase text-content-secondary">
                  Google Full Name
                </label>
                <input
                  type="text"
                  value={googleModalName}
                  onChange={(e) => setGoogleModalName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full py-2 px-3 bg-surface-subtle border border-line-border rounded-xl text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="px-4 py-2 rounded-xl border border-line-border text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer"
                >
                  {isSubmitting ? 'Checking...' : 'Continue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
