import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  TrendingDown,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MapPin,
  Sparkles,
  CheckCheck,
  Trash2,
  X,
  ExternalLink,
  Clock,
  Layers,
  CreditCard,
  ShieldAlert,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export interface MarketLensNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  timestamp?: number;
  type: 'price' | 'submission' | 'market' | 'subscription' | 'payment' | 'admin' | 'system';
  actionStatus?: 'approved' | 'rejected' | 'needs_correction' | 'pending' | 'info';
  unread?: boolean;
  link?: string;
  details?: Record<string, any>;
}

const DEFAULT_NOTIFICATIONS: MarketLensNotification[] = [
  {
    id: 'guest-1',
    title: 'MarketLens Price Alerts Active',
    message: 'Ethiopian regional commodity trackers are online. Monitor fresh produce, grains, and livestock prices.',
    time: '10m ago',
    timestamp: Date.now() - 600000,
    type: 'price',
    actionStatus: 'info',
    unread: true,
    link: '/compare',
  },
  {
    id: 'guest-2',
    title: 'Addis Ababa & Regional Markets Live',
    message: 'Merkato, Hawassa, and Arba Minch central retail & wholesale benchmarks are updated daily.',
    time: '2h ago',
    timestamp: Date.now() - 7200000,
    type: 'market',
    actionStatus: 'info',
    unread: true,
    link: '/markets',
  },
  {
    id: 'guest-3',
    title: 'MarketLens ET Premium Access',
    message: 'Log in and subscribe to unlock full historical trends, complete price archives, and multi-market analytics.',
    time: '1d ago',
    timestamp: Date.now() - 86400000,
    type: 'subscription',
    actionStatus: 'info',
    unread: false,
    link: '/subscribe',
  },
];

export const NotificationsDropdown: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | 'admin-actions'>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Storage keys keyed by user ID to prevent account bleed
  const storageUserKey = user ? `user_${user.id}` : 'guest';
  const READ_STORAGE_KEY = `marketlens_notifs_read_${storageUserKey}`;
  const DELETED_STORAGE_KEY = `marketlens_notifs_deleted_${storageUserKey}`;

  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(READ_STORAGE_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(DELETED_STORAGE_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  // Query live user notifications from backend
  const {
    data: rawApiNotifications,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['my-notifications', user?.id],
    queryFn: () => api.getMyNotifications(),
    enabled: !!isAuthenticated,
    refetchInterval: 30000, // Refetch every 30s for live updates
    staleTime: 15000,
  });

  // Save read & deleted sets
  useEffect(() => {
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(readIds)));
    } catch {
      // ignore
    }
  }, [readIds, READ_STORAGE_KEY]);

  useEffect(() => {
    try {
      localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(Array.from(deletedIds)));
    } catch {
      // ignore
    }
  }, [deletedIds, DELETED_STORAGE_KEY]);

  // Combine and map notifications
  const notifications: MarketLensNotification[] = useMemo(() => {
    let sourceList: MarketLensNotification[] = [];

    if (isAuthenticated && Array.isArray(rawApiNotifications)) {
      sourceList = (rawApiNotifications as any)?.value ?? rawApiNotifications;
    } else if (!isAuthenticated) {
      sourceList = DEFAULT_NOTIFICATIONS;
    } else if (Array.isArray((rawApiNotifications as any)?.value)) {
      sourceList = (rawApiNotifications as any).value;
    }

    if (!Array.isArray(sourceList) || sourceList.length === 0) {
      sourceList = DEFAULT_NOTIFICATIONS;
    }

    return sourceList
      .filter((n) => !deletedIds.has(n.id))
      .map((n) => ({
        ...n,
        unread: !readIds.has(n.id),
      }));
  }, [isAuthenticated, rawApiNotifications, readIds, deletedIds]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAsRead = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setReadIds((prev) => new Set([...prev, id]));
  };

  const handleMarkAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds((prev) => new Set([...prev, ...allIds]));
  };

  const handleDeleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletedIds((prev) => new Set([...prev, id]));
  };

  const handleClearAll = () => {
    const allIds = notifications.map((n) => n.id);
    setDeletedIds((prev) => new Set([...prev, ...allIds]));
  };

  const handleNotificationClick = (n: MarketLensNotification) => {
    handleMarkAsRead(n.id);
    setIsOpen(false);
    if (n.link) {
      navigate(n.link);
    }
  };

  const displayedNotifications = notifications.filter((n) => {
    if (filter === 'unread') return n.unread;
    if (filter === 'admin-actions') {
      return (
        n.actionStatus === 'approved' ||
        n.actionStatus === 'rejected' ||
        n.actionStatus === 'needs_correction' ||
        n.type === 'admin' ||
        n.type === 'payment'
      );
    }
    return true;
  });

  const getNotificationIcon = (n: MarketLensNotification) => {
    if (n.actionStatus === 'approved') {
      return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
    }
    if (n.actionStatus === 'rejected') {
      return <XCircle className="w-4 h-4 text-red-600" />;
    }
    if (n.actionStatus === 'needs_correction') {
      return <AlertTriangle className="w-4 h-4 text-amber-600" />;
    }
    if (n.actionStatus === 'pending') {
      return <Clock className="w-4 h-4 text-blue-600" />;
    }

    switch (n.type) {
      case 'payment':
        return <CreditCard className="w-4 h-4 text-[#105C3B]" />;
      case 'price':
        return <TrendingDown className="w-4 h-4 text-[#105C3B]" />;
      case 'submission':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'market':
        return <MapPin className="w-4 h-4 text-amber-600" />;
      case 'subscription':
        return <Sparkles className="w-4 h-4 text-[#178354]" />;
      case 'admin':
        return <ShieldAlert className="w-4 h-4 text-purple-600" />;
      default:
        return <Layers className="w-4 h-4 text-blue-600" />;
    }
  };

  const getNotificationIconBg = (n: MarketLensNotification) => {
    if (n.actionStatus === 'approved') return 'bg-emerald-50 border border-emerald-100';
    if (n.actionStatus === 'rejected') return 'bg-red-50 border border-red-100';
    if (n.actionStatus === 'needs_correction') return 'bg-amber-50 border border-amber-100';
    if (n.actionStatus === 'pending') return 'bg-blue-50 border border-blue-100';

    switch (n.type) {
      case 'payment':
        return 'bg-[#E7F4EE] border border-emerald-100';
      case 'price':
        return 'bg-[#E7F4EE] border border-emerald-100';
      case 'submission':
        return 'bg-emerald-50 border border-emerald-100';
      case 'market':
        return 'bg-amber-50 border border-amber-100';
      case 'subscription':
        return 'bg-[#EBF7F0] border border-emerald-100';
      case 'admin':
        return 'bg-purple-50 border border-purple-100';
      default:
        return 'bg-blue-50 border border-blue-100';
    }
  };

  const renderActionBadge = (n: MarketLensNotification) => {
    if (n.actionStatus === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
          Approved
        </span>
      );
    }
    if (n.actionStatus === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-red-100 text-red-800 border border-red-200 shrink-0">
          <XCircle className="w-2.5 h-2.5 text-red-600" />
          Rejected
        </span>
      );
    }
    if (n.actionStatus === 'needs_correction') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
          <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
          Needs Revision
        </span>
      );
    }
    if (n.actionStatus === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
          <Clock className="w-2.5 h-2.5 text-blue-600" />
          Pending Review
        </span>
      );
    }
    return null;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="p-2 text-[#65736A] hover:text-[#17231D] rounded-xl hover:bg-surface-subtle relative transition-colors cursor-pointer"
        aria-label="Notifications"
        title="View Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 ? (
          <span className="absolute top-1 right-1 flex items-center justify-center min-w-[16px] h-4 px-1 text-[10px] font-black text-white bg-[#178354] rounded-full ring-2 ring-white animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : (
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#8E9E94] rounded-full ring-2 ring-white opacity-40" />
        )}
      </button>

      {/* Dropdown Menu Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-[420px] bg-white border border-[#E1E8E2] rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-3.5 sm:p-4 border-b border-[#E1E8E2] bg-[#FAFBF9] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#17231D]">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#E7F4EE] text-[#105C3B] border border-[#C5E8D6]">
                  {unreadCount} unread
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="p-1.5 rounded-lg text-[#65736A] hover:text-[#105C3B] hover:bg-white transition-colors cursor-pointer disabled:opacity-50"
                  title="Refresh notifications"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="flex items-center gap-1 text-[11px] font-semibold text-[#178354] hover:text-[#105C3B] px-2 py-1 rounded-lg hover:bg-white transition-colors cursor-pointer"
                  title="Mark all as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Mark read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-[#65736A] hover:text-[#17231D] hover:bg-white cursor-pointer"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="px-3.5 py-2 border-b border-[#F0F4F1] bg-white flex items-center gap-2 text-xs overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer shrink-0 ${
                filter === 'all'
                  ? 'bg-[#105C3B] text-white shadow-2xs'
                  : 'text-[#65736A] hover:bg-[#F2F6F3]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer shrink-0 ${
                filter === 'unread'
                  ? 'bg-[#105C3B] text-white shadow-2xs'
                  : 'text-[#65736A] hover:bg-[#F2F6F3]'
              }`}
            >
              Unread ({unreadCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('admin-actions')}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1 shrink-0 ${
                filter === 'admin-actions'
                  ? 'bg-[#105C3B] text-white shadow-2xs'
                  : 'text-[#65736A] hover:bg-[#F2F6F3]'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Admin Actions</span>
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-[#F0F4F1]">
            {isLoading && isAuthenticated ? (
              <div className="p-8 text-center text-[#65736A]">
                <RefreshCw className="w-6 h-6 animate-spin text-[#105C3B] mx-auto mb-2" />
                <p className="text-xs">Loading latest notifications…</p>
              </div>
            ) : displayedNotifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-10 h-10 rounded-full bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center mx-auto mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-[#17231D]">You're all caught up!</p>
                <p className="text-[11px] text-[#65736A] mt-0.5">
                  {filter === 'unread'
                    ? 'No unread notifications right now.'
                    : filter === 'admin-actions'
                    ? 'No admin verification or rejection records found.'
                    : 'No active notifications to display.'}
                </p>
              </div>
            ) : (
              displayedNotifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-3.5 transition-colors cursor-pointer flex items-start gap-3 relative group ${
                    n.unread ? 'bg-[#F9FCFA] hover:bg-[#F0F8F3]' : 'hover:bg-[#F8FAF7]'
                  }`}
                >
                  {/* Category / Status Icon */}
                  <div
                    className={`w-8 h-8 rounded-xl ${getNotificationIconBg(
                      n,
                    )} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}
                  >
                    {getNotificationIcon(n)}
                  </div>

                  {/* Text Content */}
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p
                        className={`text-xs truncate ${
                          n.unread ? 'font-black text-[#17231D]' : 'font-semibold text-[#37453E]'
                        }`}
                      >
                        {n.title}
                      </p>
                      {renderActionBadge(n)}
                      {n.unread && (
                        <span className="w-2 h-2 rounded-full bg-[#178354] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#65736A] mt-1 line-clamp-3 leading-snug">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-[#8C9A90]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{n.time}</span>
                      </span>
                      {n.link && (
                        <span className="text-[#105C3B] font-semibold flex items-center gap-0.5 group-hover:underline">
                          View details
                          <ExternalLink className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions on hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 absolute top-3 right-3">
                    <button
                      type="button"
                      onClick={(e) => handleDeleteNotification(n.id, e)}
                      className="p-1 rounded text-[#8C9A90] hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Dismiss notification"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-2.5 border-t border-[#E1E8E2] bg-[#FAFBF9] flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={handleClearAll}
                className="text-[#65736A] hover:text-red-600 font-medium px-2 py-1 rounded transition-colors cursor-pointer"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/compare');
                }}
                className="text-[#105C3B] hover:text-[#0c472d] font-bold px-2 py-1 rounded transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>Live Market Feed</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
