import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  Bell,
  ShieldCheck,
  Smartphone,
  Mail,
  Radio,
  CheckCircle2,
  AlertCircle,
  Lock,
  History,
} from 'lucide-react';

export const NotificationSettingsPage: React.FC = () => {
  const { user } = useAuth();

  const [smsAlerts, setSmsAlerts] = useState<boolean>(user?.smsAlerts ?? true);
  const [emailAlerts, setEmailAlerts] = useState<boolean>(user?.emailAlerts ?? true);
  const [pushAlerts, setPushAlerts] = useState<boolean>(user?.pushAlerts ?? true);
  const [emailPrefNewMessage, setEmailPrefNewMessage] = useState<boolean>(true);
  const [emailPrefOfferUpdates, setEmailPrefOfferUpdates] = useState<boolean>(true);
  const [emailPrefListings, setEmailPrefListings] = useState<boolean>(true);
  const [emailPrefAnnouncements, setEmailPrefAnnouncements] = useState<boolean>(true);

  const [emailHistory, setEmailHistory] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    api
      .getEmailPreferences()
      .then((prefs) => {
        if (!prefs) return;
        setSmsAlerts(prefs.smsAlerts);
        setEmailAlerts(prefs.emailAlerts);
        setPushAlerts(prefs.pushAlerts);
        setEmailPrefNewMessage(prefs.emailPrefNewMessage);
        setEmailPrefOfferUpdates(prefs.emailPrefOfferUpdates);
        setEmailPrefListings(prefs.emailPrefListings);
        setEmailPrefAnnouncements(prefs.emailPrefAnnouncements);
      })
      .catch(() => {});

    api
      .getEmailHistory(20)
      .then((hist) => setEmailHistory(hist || []))
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await api.updateEmailPreferences({
        smsAlerts,
        emailAlerts,
        pushAlerts,
        emailPrefNewMessage,
        emailPrefOfferUpdates,
        emailPrefListings,
        emailPrefAnnouncements,
      });
      setSuccessMsg('Notification and email preferences saved successfully!');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update preferences');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="border-b border-[#E1E8E2] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#17231D]">Notification & Email Preferences</h1>
            <p className="text-xs text-[#65736A] mt-0.5">
              Control how MarketLens ET notifies you about messages, purchase offers, listings, and market alerts.
            </p>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#105C3B] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSave} className="space-y-4">
        {/* Essential Security & Transaction Notice */}
        <div className="bg-[#F4F9F5] border border-[#D5EFE0] rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#105C3B] text-white flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-[#17231D]">
                Essential Security & Payment Confirmations
              </h3>
              <p className="text-[11px] text-[#2B4B38] mt-0.5 max-w-lg">
                Account verification, security alerts, payment receipts, and subscription expiry reminders remain active to protect your account.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#D5EFE0] text-[10px] font-bold text-[#105C3B] shrink-0">
            <Lock className="w-3 h-3" /> Always On
          </span>
        </div>

        {/* SMS Channel */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#F0F4F1] text-[#17231D] flex items-center justify-center shrink-0 mt-0.5">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-[#17231D]">SMS Text Alerts (USSD & Direct Mobile)</h3>
              <p className="text-[11px] text-[#65736A] mt-0.5 max-w-md">
                Receive instant SMS notifications when watched produce prices drop or a B2B buyer sends a wholesale inquiry.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={(e) => setSmsAlerts(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#105C3B]"></div>
          </label>
        </div>

        {/* In-App & Push Notifications */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#F0F4F1] text-[#17231D] flex items-center justify-center shrink-0 mt-0.5">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-[#17231D]">In-App Real-Time Alerts</h3>
              <p className="text-[11px] text-[#65736A] mt-0.5 max-w-md">
                Show live badge alerts inside the top navigation bell for messages, offers, moderation reports, and restock prompts.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={pushAlerts}
              onChange={(e) => setPushAlerts(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#105C3B]"></div>
          </label>
        </div>

        {/* Master Email & Granular Non-Essential Email Toggles */}
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F0F4F1] text-[#17231D] flex items-center justify-center shrink-0 mt-0.5">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#17231D]">Non-Essential Email Notifications</h3>
                <p className="text-[11px] text-[#65736A] mt-0.5 max-w-md">
                  Master switch and per-category controls for non-essential email notifications.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#105C3B]"></div>
            </label>
          </div>

          {emailAlerts && (
            <div className="pl-12 pt-2 border-t border-[#F0F4F1] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] cursor-pointer">
                <span className="font-semibold text-[#17231D]">New Direct Messages</span>
                <input
                  type="checkbox"
                  checked={emailPrefNewMessage}
                  onChange={(e) => setEmailPrefNewMessage(e.target.checked)}
                  className="accent-[#105C3B] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] cursor-pointer">
                <span className="font-semibold text-[#17231D]">Purchase Offers & Contracts</span>
                <input
                  type="checkbox"
                  checked={emailPrefOfferUpdates}
                  onChange={(e) => setEmailPrefOfferUpdates(e.target.checked)}
                  className="accent-[#105C3B] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] cursor-pointer">
                <span className="font-semibold text-[#17231D]">New Listings & Demands</span>
                <input
                  type="checkbox"
                  checked={emailPrefListings}
                  onChange={(e) => setEmailPrefListings(e.target.checked)}
                  className="accent-[#105C3B] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAFBF9] border border-[#E1E8E2] cursor-pointer">
                <span className="font-semibold text-[#17231D]">Admin Announcements</span>
                <input
                  type="checkbox"
                  checked={emailPrefAnnouncements}
                  onChange={(e) => setEmailPrefAnnouncements(e.target.checked)}
                  className="accent-[#105C3B] w-4 h-4"
                />
              </label>
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? 'Saving Changes...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Email Notification History */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
          <History className="w-4 h-4 text-[#105C3B]" />
          <span>Recent Email Notification History</span>
        </h2>

        {emailHistory.length === 0 ? (
          <p className="text-xs text-[#65736A]">No email notifications recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAFBF9] text-[#65736A] border-b border-[#E1E8E2]">
                  <th className="py-2 px-3">Subject</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F1]">
                {emailHistory.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 font-medium text-[#17231D]">{item.subject}</td>
                    <td className="py-2.5 px-3 text-[#65736A]">
                      {item.notificationType.replace(/_/g, ' ')}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'SENT'
                            ? 'bg-[#E7F4EE] text-[#105C3B]'
                            : item.status === 'FAILED'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#65736A]">
                      {new Date(item.createdAt).toLocaleString()}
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
