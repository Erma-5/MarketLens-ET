import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Info,
  Mail,
  ShieldCheck,
  HelpCircle,
  MapPin,
  Phone,
  CheckCircle2,
  FileText,
  Lock,
  MessageSquare,
  Send,
  TrendingUp,
  Users,
  Scale,
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <section className="bg-[#EBF7F0] border border-[#D5EFE0] rounded-3xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 text-[#105C3B] text-xs font-bold mb-3 border border-[#D5EFE0]">
          <Info className="w-3.5 h-3.5" />
          About MarketLens ET
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17231D] tracking-tight">
          Transparent Market Intelligence for Ethiopia
        </h1>
        <p className="text-sm text-[#49574F] mt-2 max-w-3xl leading-relaxed">
          MarketLens ET is a community-driven price intelligence and B2B/consumer marketplace platform
          starting in Arba Minch, Gamo Zone, South Ethiopia. We empower households, verified stall
          vendors, wholesale demanders, and researchers with real-time observed prices and direct
          supplier communication.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-[#E7F4EE] flex items-center justify-center text-[#178354]">
            <Scale className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-[#17231D]">Observed & Normalized Data</h2>
          <p className="text-xs text-[#65736A] leading-relaxed">
            Every price report is normalized to canonical metric units (kg, L, pcs) and tagged with
            its market hub and observation date.
          </p>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-[#E7F4EE] flex items-center justify-center text-[#178354]">
            <Users className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-[#17231D]">Verified Local Suppliers</h2>
          <p className="text-xs text-[#65736A] leading-relaxed">
            Physical market stall owners publish live inventory, accept purchase inquiries, and
            negotiate supply terms directly with buyers.
          </p>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-[#E7F4EE] flex items-center justify-center text-[#178354]">
            <TrendingUp className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-[#17231D]">Smart Personalization</h2>
          <p className="text-xs text-[#65736A] leading-relaxed">
            Our recommendation engine surfaces relevant verified listings and market opportunities
            while giving users full transparency and reset controls.
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#17231D]">Ready to explore local market prices?</h3>
          <p className="text-xs text-[#65736A] mt-0.5">
            Compare prices across markets or connect directly with verified suppliers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/compare"
            className="px-4 py-2 rounded-xl bg-[#178354] text-white text-xs font-bold hover:bg-[#105C3B] transition-colors"
          >
            Compare Prices
          </Link>
          <Link
            to="/marketplace"
            className="px-4 py-2 rounded-xl border border-[#E1E8E2] text-[#17231D] text-xs font-bold hover:bg-[#F8FAF7] transition-colors"
          >
            Explore Marketplace
          </Link>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <section className="bg-white border border-[#E1E8E2] rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F4EE] text-[#105C3B] text-xs font-bold mb-3">
          <Mail className="w-3.5 h-3.5" />
          Contact Us
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17231D]">Get in Touch</h1>
        <p className="text-sm text-[#65736A] mt-1">
          Reach out to the MarketLens ET team for vendor onboarding, data partnerships, or technical
          assistance.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#17231D]">Direct Channels</h2>
            <div className="space-y-3 text-xs text-[#49574F]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#178354] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-[#17231D]">Regional Operations Hub</p>
                  <p>Arba Minch, Gamo Zone, South Ethiopia</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#178354] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-[#17231D]">Support & Partnerships</p>
                  <p>support@marketlens.et</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#178354] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-[#17231D]">Vendor Helpdesk</p>
                  <p>Mon - Sat, 8:00 AM - 6:00 PM EAT</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#F8FAF7] border border-[#E1E8E2] rounded-2xl p-5 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#17231D]">
              Already Signed In?
            </h3>
            <p className="text-xs text-[#65736A]">
              You can message verified suppliers or administrators directly inside the platform.
            </p>
            <Link
              to="/messages"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#178354] hover:underline pt-1"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Open Direct Messages
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E1E8E2] rounded-2xl p-6 shadow-xs">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#178354] mx-auto" />
              <h3 className="text-base font-bold text-[#17231D]">Message Received</h3>
              <p className="text-xs text-[#65736A] max-w-md mx-auto">
                Thank you, {name}. Our support team will review your {topic.toLowerCase()} and
                follow up at {email}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="px-4 py-2 rounded-xl bg-[#E7F4EE] text-[#105C3B] text-xs font-bold hover:bg-[#D5EFE0]"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-sm font-bold text-[#17231D]">Send Us a Message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#49574F] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Abebe Kebede"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#178354]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#49574F] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#178354]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#49574F] mb-1">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E1E8E2] bg-white focus:outline-none focus:border-[#178354]"
                >
                  <option>General Inquiry</option>
                  <option>Vendor Verification</option>
                  <option>Subscription & Billing</option>
                  <option>Data & API Partnership</option>
                  <option>Report an Issue</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#49574F] mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us how we can help..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E1E8E2] focus:outline-none focus:border-[#178354]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#178354] hover:bg-[#105C3B] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const PoliciesPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <section className="bg-white border border-[#E1E8E2] rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7F4EE] text-[#105C3B] text-xs font-bold mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          Platform Policies & Trust
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17231D]">
          Privacy, Terms & Data Integrity
        </h1>
        <p className="text-sm text-[#65736A] mt-1">
          Clear rules protecting buyers, verified suppliers, contributors, and user privacy on
          MarketLens ET.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#17231D] font-bold text-sm">
            <Lock className="w-4 h-4 text-[#178354]" />
            <h2>Privacy & Personalization Policy</h2>
          </div>
          <p className="text-xs text-[#65736A] leading-relaxed">
            Behavioral signals (searches, product views, favorites, and inquiries) are used solely to
            personalize your MarketLens ET feed. Your private contact details are never exposed to
            unauthorized parties, and you can pause personalization or reset your recommendation
            history anytime from the homepage or your notification settings.
          </p>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#17231D] font-bold text-sm">
            <FileText className="w-4 h-4 text-[#178354]" />
            <h2>Terms of Marketplace Use</h2>
          </div>
          <p className="text-xs text-[#65736A] leading-relaxed">
            MarketLens ET connects buyers and verified stall vendors for transparent price discovery
            and direct B2B/retail negotiation. Vendors must publish accurate, up-to-date prices and
            honor verified stall listings. Spam, misleading pricing, or unauthorized messaging is
            subject to account suspension.
          </p>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#17231D] font-bold text-sm">
            <Scale className="w-4 h-4 text-[#178354]" />
            <h2>Observed Price Disclaimer</h2>
          </div>
          <p className="text-xs text-[#65736A] leading-relaxed">
            Community-reported prices represent observed transactions and market surveys at a
            specific date and location, not merchant-guaranteed quotes. Always check the
            observation timestamp, sample size, and vendor verification badge before committing.
          </p>
        </div>

        <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#17231D] font-bold text-sm">
            <Mail className="w-4 h-4 text-[#178354]" />
            <h2>Email & Notification Policy</h2>
          </div>
          <p className="text-xs text-[#65736A] leading-relaxed">
            Essential security, account verification, and transaction updates remain enabled to
            protect your account. Optional marketing or non-essential alerts can be configured at
            any time in{' '}
            <Link to="/settings/notifications" className="text-[#178354] font-semibold hover:underline">
              Notification Preferences
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export const SupportPage: React.FC = () => {
  const faqs = [
    {
      q: 'How do I contact a verified supplier or product owner?',
      a: 'Open Explore Marketplace or Recommended for You, click Contact Supplier on any active listing, and send an inquiry or purchase offer directly via real-time messaging.',
    },
    {
      q: 'How are community price reports verified?',
      a: 'Submitted reports pass automated outlier validation against market averages and are reviewed by moderators before receiving an Approved verification badge.',
    },
    {
      q: 'How do I manage or reset my AI recommendations?',
      a: 'Click Personalization & Privacy inside the Recommended for You section on the homepage to view learned interests, pause tracking, or reset your history.',
    },
    {
      q: 'How do vendors update stall prices quickly?',
      a: 'Vendors can use the Vendor Dashboard to publish listings, toggle Active/Paused status, or submit quick price confirmations via SMS / USSD Daily Check-in.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <section className="bg-[#EBF7F0] border border-[#D5EFE0] rounded-3xl p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 text-[#105C3B] text-xs font-bold mb-3 border border-[#D5EFE0]">
          <HelpCircle className="w-3.5 h-3.5" />
          Help & Support Center
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17231D]">
          How Can We Help You?
        </h1>
        <p className="text-sm text-[#49574F] mt-1">
          Quick answers for buyers, suppliers, and community price contributors.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {faqs.map((item) => (
          <div
            key={item.q}
            className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-2 shadow-xs"
          >
            <h2 className="text-sm font-bold text-[#17231D]">{item.q}</h2>
            <p className="text-xs text-[#65736A] leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#17231D]">Still need help?</h3>
          <p className="text-xs text-[#65736A] mt-0.5">
            Contact our support team or adjust your notification preferences.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/contact"
            className="px-4 py-2 rounded-xl bg-[#178354] text-white text-xs font-bold hover:bg-[#105C3B] transition-colors"
          >
            Contact Support
          </Link>
          <Link
            to="/settings/notifications"
            className="px-4 py-2 rounded-xl border border-[#E1E8E2] text-[#17231D] text-xs font-bold hover:bg-[#F8FAF7] transition-colors"
          >
            Notification Settings
          </Link>
        </div>
      </div>
    </div>
  );
};
