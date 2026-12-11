import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Megaphone,
  Mail,
  ShieldAlert,
  Ban,
  CheckCircle2,
  Eye,
  Send,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../lib/api';

export const AdminCommunicationsPanel: React.FC = () => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('ALL');
  const [sendEmail, setSendEmail] = useState(true);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  const [directRecipientId, setDirectRecipientId] = useState('');
  const [directSubject, setDirectSubject] = useState('');
  const [directMessage, setDirectMessage] = useState('');

  const [inspectedMessages, setInspectedMessages] = useState<any[] | null>(null);
  const [suspendReason, setSuspendReason] = useState('Inappropriate or spam messaging');

  const { data: reports = [], refetch: refetchReports } = useQuery({
    queryKey: ['adminReportedMessages'],
    queryFn: () => api.adminGetReportedMessages(),
  });

  const { data: emailLogs = [], refetch: refetchLogs } = useQuery({
    queryKey: ['adminEmailLogs'],
    queryFn: () => api.adminGetEmailLogs(),
  });

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusFeedback(null);
    setErrorFeedback(null);
    try {
      const res = await api.adminSendAnnouncement({
        title,
        message,
        targetRole,
        sendEmail,
      });
      setStatusFeedback(`Announcement delivered to ${res.recipientCount} active users.`);
      setTitle('');
      setMessage('');
      refetchLogs();
    } catch (err: any) {
      setErrorFeedback(err.message || 'Failed to send announcement.');
    }
  };

  const handleDirectSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusFeedback(null);
    setErrorFeedback(null);
    try {
      await api.adminSendDirectMessage({
        recipientId: directRecipientId.trim(),
        subject: directSubject.trim() || undefined,
        message: directMessage.trim(),
      });
      setStatusFeedback('Direct administrative message sent successfully.');
      setDirectRecipientId('');
      setDirectSubject('');
      setDirectMessage('');
      refetchLogs();
    } catch (err: any) {
      setErrorFeedback(err.message || 'Failed to send direct message.');
    }
  };

  return (
    <div className="space-y-6">
      {statusFeedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#105C3B] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}
      {errorFeedback && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorFeedback}</span>
        </div>
      )}

      {/* Dedicated Notification Management Link Banner */}
      <div className="bg-[#F4F9F5] border border-[#D5EFE0] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#17231D]">
            Targeted Notification Management & Scheduled Campaigns
          </h3>
          <p className="text-xs text-[#2B4B38] mt-0.5">
            Target Demanders Only, Suppliers Only, Specific Users, or Attribute Groups with delivery & read tracking.
          </p>
        </div>
        <Link
          to="/admin/notifications"
          className="px-4 py-2 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-xs font-bold shrink-0 text-center"
        >
          Open Notification Management →
        </Link>
      </div>

      {/* Top Row: Broadcast Announcement & Direct User Message */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleBroadcast}
          className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-3 text-xs"
        >
          <h3 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#105C3B]" />
            <span>Broadcast Announcement & Email</span>
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#17231D] block mb-1">Target Group</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[#E1E8E2] bg-white"
              >
                <option value="ALL">All Active Users</option>
                <option value="VENDOR">Suppliers & Vendors Only</option>
                <option value="B2B_BUYER">B2B Buyers Only</option>
                <option value="USER">Shoppers / Demanders Only</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#17231D]">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="accent-[#105C3B] w-4 h-4"
                />
                <span>Also send transactional email</span>
              </label>
            </div>
          </div>

          <div>
            <label className="font-bold text-[#17231D] block mb-1">Announcement Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scheduled System Maintenance or New Regional Market Hub"
              className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
            />
          </div>

          <div>
            <label className="font-bold text-[#17231D] block mb-1">Message Body *</label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the official MarketLens ET announcement..."
              className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Broadcast</span>
          </button>
        </form>

        <form
          onSubmit={handleDirectSend}
          className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-3 text-xs"
        >
          <h3 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
            <Send className="w-4 h-4 text-[#105C3B]" />
            <span>Contact Individual Supplier / Demander</span>
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#17231D] block mb-1">Recipient User ID *</label>
              <input
                type="text"
                required
                value={directRecipientId}
                onChange={(e) => setDirectRecipientId(e.target.value)}
                placeholder="usr-..."
                className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
              />
            </div>
            <div>
              <label className="font-bold text-[#17231D] block mb-1">Subject</label>
              <input
                type="text"
                value={directSubject}
                onChange={(e) => setDirectSubject(e.target.value)}
                placeholder="Official Notice"
                className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-[#17231D] block mb-1">Message *</label>
            <textarea
              rows={3}
              required
              value={directMessage}
              onChange={(e) => setDirectMessage(e.target.value)}
              placeholder="Write a direct message to the user..."
              className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#17231D] hover:bg-black text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Direct Message</span>
          </button>
        </form>
      </div>

      {/* Reported Conversations & Moderation */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Reported Messages & Messaging Privileges ({reports.length})</span>
          </h3>
          <input
            type="text"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder="Reason for suspension..."
            className="px-3 py-1.5 rounded-xl border border-[#E1E8E2] text-xs w-64"
          />
        </div>

        {reports.length === 0 ? (
          <p className="text-xs text-[#65736A]">No reported messages in the moderation queue.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAFBF9] text-[#65736A] border-b border-[#E1E8E2]">
                  <th className="py-2 px-3">Sender</th>
                  <th className="py-2 px-3">Reported Content</th>
                  <th className="py-2 px-3">Reason</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F1]">
                {reports.map((rep: any) => (
                  <tr key={rep.id}>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#17231D]">
                        {rep.message?.sender?.displayName}
                      </div>
                      <div className="text-[10px] text-[#65736A]">
                        ID: {rep.message?.senderId}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 max-w-xs truncate">{rep.message?.content}</td>
                    <td className="py-2.5 px-3 text-rose-700">{rep.reason}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        {rep.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.adminInspectReportedConversation(
                            rep.conversationId,
                          );
                          setInspectedMessages(res.items || []);
                        }}
                        className="px-2 py-1 rounded-lg border border-[#E1E8E2] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> Inspect
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminResolveMessageReport(rep.id, {
                            status: 'RESOLVED',
                            adminNotes: 'Reviewed and resolved by admin.',
                          });
                          refetchReports();
                        }}
                        className="px-2 py-1 rounded-lg bg-[#E7F4EE] text-[#105C3B] text-[10px] font-bold cursor-pointer"
                      >
                        Resolve
                      </button>
                      {rep.message?.senderId && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.adminSetMessagingPrivilege(rep.message.senderId, {
                              suspended: !rep.message.sender?.messagingSuspended,
                              reason: suspendReason || 'Admin moderation action',
                            });
                            refetchReports();
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" />
                          {rep.message.sender?.messagingSuspended ? 'Restore' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {inspectedMessages && (
          <div className="p-3 bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#17231D]">
                Audit-Logged Conversation Transcript ({inspectedMessages.length} messages)
              </span>
              <button
                type="button"
                onClick={() => setInspectedMessages(null)}
                className="text-xs underline text-[#65736A]"
              >
                Close
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {inspectedMessages.map((m: any) => (
                <div key={m.id} className="p-2 bg-white rounded-lg border border-[#E1E8E2]">
                  <span className="font-bold">{m.sender?.displayName}: </span>
                  <span>{m.content}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Email Delivery Logs */}
      <div className="bg-white border border-[#E1E8E2] rounded-2xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
          <Mail className="w-4 h-4 text-[#105C3B]" />
          <span>Transactional Email Delivery & Notification Logs ({emailLogs.length})</span>
        </h3>

        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#FAFBF9] text-[#65736A] border-b border-[#E1E8E2]">
                <th className="py-2 px-3">Recipient</th>
                <th className="py-2 px-3">Subject</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Provider</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F4F1]">
              {emailLogs.map((log: any) => (
                <tr key={log.id}>
                  <td className="py-2 px-3 font-medium text-[#17231D]">{log.recipientEmail}</td>
                  <td className="py-2 px-3 max-w-xs truncate">{log.subject}</td>
                  <td className="py-2 px-3 text-[#65736A]">{log.notificationType}</td>
                  <td className="py-2 px-3 uppercase text-[10px] font-bold">{log.provider}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.status === 'SENT'
                          ? 'bg-[#E7F4EE] text-[#105C3B]'
                          : log.status === 'FAILED'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-[#65736A]">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
