import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MessageSquare,
  Search,
  Send,
  Paperclip,
  Archive,
  ArchiveRestore,
  Flag,
  Ban,
  ChevronLeft,
  CheckCheck,
  Check,
  Package,
  FileText,
  Handshake,
  Trash2,
  ExternalLink,
  AlertCircle,
  X,
  Upload,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useMessagingSocket } from '../hooks/useMessagingSocket';

export const MessagesPage: React.FC = () => {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();

  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<{
    attachmentUrl: string;
    attachmentName: string;
    attachmentMimeType: string;
    attachmentSize: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Pagination for older messages
  const [olderMessages, setOlderMessages] = useState<any[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  // Modals: Offer Form, Offer History, Report Message
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showOffersPanel, setShowOffersPanel] = useState(false);
  const [reportTargetMsgId, setReportTargetMsgId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  // Offer form state
  const [offerQty, setOfferQty] = useState<number>(10);
  const [offerPrice, setOfferPrice] = useState<number>(100);
  const [offerLocation, setOfferLocation] = useState('');
  const [offerDate, setOfferDate] = useState('');
  const [offerTerms, setOfferTerms] = useState('');
  const [offerDocUrl, setOfferDocUrl] = useState('');

  // Counteroffer inline state
  const [counterOfferId, setCounterOfferId] = useState<string | null>(null);
  const [counterPrice, setCounterPrice] = useState<number>(0);
  const [counterQty, setCounterQty] = useState<number>(0);
  const [counterNote, setCounterNote] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Conversations list
  const { data: conversations = [], refetch: refetchConversations } = useQuery({
    queryKey: ['conversations', search, showArchived],
    queryFn: () =>
      api.getConversations({
        search: search || undefined,
        includeArchived: showArchived,
      }),
    enabled: isAuthenticated,
  });

  // Active conversation details
  const { data: activeConv } = useQuery({
    queryKey: ['conversationDetails', conversationId],
    queryFn: () => api.getConversationDetails(conversationId!),
    enabled: isAuthenticated && !!conversationId,
  });

  // Active conversation messages (latest page)
  const { data: messagesPage, refetch: refetchMessages } = useQuery({
    queryKey: ['conversationMessages', conversationId],
    queryFn: () => api.getConversationMessages(conversationId!, { limit: 30 }),
    enabled: isAuthenticated && !!conversationId,
  });

  // Active conversation offers
  const { data: offers = [], refetch: refetchOffers } = useQuery({
    queryKey: ['conversationOffers', conversationId],
    queryFn: () => api.getConversationOffers(conversationId!),
    enabled: isAuthenticated && !!conversationId,
  });

  // Reset pagination & mark read when switching conversations
  useEffect(() => {
    setOlderMessages([]);
    setHasMoreOlder(false);
    setNextCursor(null);
    setActionError(null);
    if (conversationId && isAuthenticated) {
      api.markConversationRead(conversationId)
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ['unreadMessageCount'] });
          refetchConversations();
        })
        .catch(() => {});
    }
  }, [conversationId, isAuthenticated]);

  useEffect(() => {
    if (messagesPage) {
      setHasMoreOlder(messagesPage.hasMore);
      setNextCursor(messagesPage.nextCursor);
    }
  }, [messagesPage]);

  // Real-time WebSocket integration
  useMessagingSocket({
    enabled: isAuthenticated,
    conversationId,
    onNewMessage: (payload) => {
      const msgConvId = payload?.conversationId;
      refetchConversations();
      queryClient.invalidateQueries({ queryKey: ['unreadMessageCount'] });
      if (!msgConvId || msgConvId === conversationId) {
        refetchMessages();
        if (conversationId) {
          api.markConversationRead(conversationId).catch(() => {});
        }
      }
    },
    onOfferUpdated: () => {
      refetchOffers();
      refetchMessages();
      refetchConversations();
    },
    onMessagesRead: () => {
      queryClient.invalidateQueries({ queryKey: ['conversationDetails', conversationId] });
      refetchConversations();
    },
  });

  const allMessages = React.useMemo(() => {
    const latest = messagesPage?.items || [];
    const seen = new Set<string>();
    const combined: any[] = [];
    for (const m of [...olderMessages, ...latest]) {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        combined.push(m);
      }
    }
    return combined;
  }, [olderMessages, messagesPage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages.length]);

  const handleLoadOlder = async () => {
    if (!conversationId || !nextCursor) return;
    const older = await api.getConversationMessages(conversationId, {
      cursor: nextCursor,
      limit: 30,
    });
    setOlderMessages((prev) => [...older.items, ...prev]);
    setHasMoreOlder(older.hasMore);
    setNextCursor(older.nextCursor);
  };

  const sendMessageMutation = useMutation({
    mutationFn: (body: any) => api.sendMessage(conversationId!, body),
    onSuccess: () => {
      setMessageInput('');
      setPendingAttachment(null);
      setActionError(null);
      refetchMessages();
      refetchConversations();
    },
    onError: (err: any) => {
      setActionError(err.message || 'Failed to send message');
    },
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversationId) return;
    if (!messageInput.trim() && !pendingAttachment) return;
    sendMessageMutation.mutate({
      content: messageInput.trim() || `Attached file: ${pendingAttachment?.attachmentName}`,
      ...(pendingAttachment || {}),
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Attachment exceeds the 5MB size limit.');
      return;
    }
    try {
      const res = await api.uploadMessageAttachment(file);
      setPendingAttachment(res);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload attachment.');
    } finally {
      e.target.value = '';
    }
  };

  const createOfferMutation = useMutation({
    mutationFn: (body: any) => api.createPurchaseOffer(body),
    onSuccess: () => {
      setShowOfferModal(false);
      setShowOffersPanel(true);
      setOfferTerms('');
      setOfferLocation('');
      setOfferDocUrl('');
      refetchOffers();
      refetchMessages();
    },
    onError: (err: any) => {
      setActionError(err.message || 'Failed to send offer');
    },
  });

  const respondOfferMutation = useMutation({
    mutationFn: ({ offerId, body }: { offerId: string; body: any }) =>
      api.respondPurchaseOffer(offerId, body),
    onSuccess: () => {
      setCounterOfferId(null);
      setCounterNote('');
      refetchOffers();
      refetchMessages();
    },
    onError: (err: any) => {
      setActionError(err.message || 'Failed to update offer');
    },
  });

  const handleAttachContractToOffer = async (offerId: string, file: File) => {
    try {
      const uploaded = await api.uploadMessageAttachment(file);
      respondOfferMutation.mutate({
        offerId,
        body: {
          action: 'ATTACH_CONTRACT',
          contractDocUrl: uploaded.attachmentUrl,
          responseNote: `Uploaded contract document: ${uploaded.attachmentName}`,
        },
      });
    } catch (err: any) {
      setActionError(err.message || 'Failed to upload contract');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <MessageSquare className="w-12 h-12 text-[#105C3B] mx-auto opacity-70" />
        <h1 className="text-xl font-bold text-[#17231D]">Sign In to Access Direct Messaging</h1>
        <p className="text-xs text-[#65736A]">
          Communicate directly with verified suppliers, demanders, and product owners.
        </p>
        <Link
          to="/login"
          className="inline-block px-5 py-2.5 bg-[#105C3B] text-white rounded-xl text-xs font-bold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const otherParticipant = activeConv?.participants?.find((p: any) => p.userId !== user?.id);
  const contextProductId = activeConv?.productId || activeConv?.advertisement?.productId;

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-110px)] min-h-[560px] bg-white border border-[#E1E8E2] rounded-3xl shadow-xs overflow-hidden flex">
      {/* LEFT PANE: Conversation Inbox */}
      <div
        className={`w-full md:w-80 lg:w-96 border-r border-[#E1E8E2] flex flex-col bg-[#FAFBF9] ${
          conversationId ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-[#E1E8E2] bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-black text-[#17231D] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#105C3B]" />
              <span>Messages</span>
            </h1>
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                showArchived
                  ? 'bg-[#105C3B] text-white border-[#105C3B]'
                  : 'bg-white text-[#65736A] border-[#E1E8E2] hover:text-[#17231D]'
              }`}
            >
              {showArchived ? 'Showing Archived' : 'Show Archived'}
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8C9A90] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations, products..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E1E8E2] bg-[#FAFBF9] focus:bg-white focus:border-[#105C3B] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E1E8E2]/60">
          {conversations.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-[#8C9A90] mx-auto opacity-40" />
              <p className="text-xs font-semibold text-[#17231D]">No conversations yet</p>
              <p className="text-[11px] text-[#65736A]">
                Click "Contact Supplier" on any marketplace product to start a discussion.
              </p>
              <Link
                to="/marketplace"
                className="inline-block mt-2 px-4 py-2 bg-[#105C3B] text-white rounded-xl text-[11px] font-bold"
              >
                Explore Marketplace
              </Link>
            </div>
          ) : (
            conversations.map((conv: any) => {
              const isSelected = conv.id === conversationId;
              const peer = conv.otherParticipant;
              const displayName =
                peer?.vendorProfile?.businessName || peer?.displayName || 'MarketLens User';
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => navigate(`/messages/${conv.id}`)}
                  className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 cursor-pointer ${
                    isSelected ? 'bg-[#E7F4EE]' : 'hover:bg-white'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#105C3B] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {displayName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#17231D] truncate">
                        {displayName}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#105C3B] text-white text-[10px] font-bold shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-white border border-[#E1E8E2] text-[#65736A]">
                        {peer?.role || 'USER'}
                      </span>
                      {(conv.product?.name || conv.advertisement?.title) && (
                        <span className="text-[10px] text-[#105C3B] font-semibold truncate">
                          • {conv.product?.name || conv.advertisement?.title}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#65736A] truncate mt-1">
                      {conv.latestMessage?.content || 'No messages yet'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT PANE: Conversation Screen & Context */}
      <div
        className={`flex-1 flex flex-col bg-white ${
          !conversationId ? 'hidden md:flex' : 'flex'
        }`}
      >
        {!conversationId || !activeConv ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#E7F4EE] text-[#105C3B] flex items-center justify-center">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h2 className="text-base font-bold text-[#17231D]">Select a Conversation</h2>
            <p className="text-xs text-[#65736A] max-w-sm">
              Discuss product pricing, quantities, delivery terms, and exchange structured purchase proposals in real time.
            </p>
          </div>
        ) : (
          <>
            {/* Conversation Header */}
            <div className="px-4 py-3 border-b border-[#E1E8E2] flex items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => navigate('/messages')}
                  className="md:hidden p-1.5 rounded-lg hover:bg-[#FAFBF9] text-[#17231D]"
                  aria-label="Back to conversations"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#17231D] truncate">
                      {otherParticipant?.user?.vendorProfile?.businessName ||
                        otherParticipant?.user?.displayName ||
                        'Conversation'}
                    </h2>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E7F4EE] text-[#105C3B]">
                      {otherParticipant?.user?.role}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#65736A] truncate">
                    {activeConv.conversationType.replace(/_/g, ' ')}
                    {activeConv.subject ? ` • ${activeConv.subject}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {contextProductId && (
                  <button
                    type="button"
                    onClick={() => {
                      setOfferPrice(
                        activeConv.advertisement?.price
                          ? Number(activeConv.advertisement.price)
                          : 100,
                      );
                      setShowOfferModal(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#105C3B] hover:bg-[#0c472d] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Make an Offer</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowOffersPanel((v) => !v)}
                  className="px-2.5 py-1.5 rounded-xl border border-[#E1E8E2] hover:bg-[#FAFBF9] text-[11px] font-semibold text-[#17231D] flex items-center gap-1 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#105C3B]" />
                  <span className="hidden sm:inline">Proposals</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-[#E7F4EE] text-[#105C3B] text-[10px] font-bold">
                    {offers.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const currentPart = activeConv.participants?.find(
                      (p: any) => p.userId === user?.id,
                    );
                    await api.archiveConversation(activeConv.id, !currentPart?.archivedAt);
                    refetchConversations();
                    navigate('/messages');
                  }}
                  title="Archive / Unarchive conversation"
                  className="p-2 rounded-xl border border-[#E1E8E2] hover:bg-[#FAFBF9] text-[#65736A] cursor-pointer"
                >
                  {activeConv.participants?.find((p: any) => p.userId === user?.id)?.archivedAt ? (
                    <ArchiveRestore className="w-3.5 h-3.5" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>

                {otherParticipant && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm('Block this user from messaging you?')) {
                        await api.blockUser(otherParticipant.userId, 'Blocked from conversation');
                        setActionError('User has been blocked.');
                      }
                    }}
                    title="Block user"
                    className="p-2 rounded-xl border border-[#E1E8E2] hover:bg-rose-50 text-[#65736A] hover:text-rose-600 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Product / Demand Contextual Information Panel */}
            {(activeConv.product || activeConv.demand || activeConv.advertisement) && (
              <div className="px-4 py-2.5 bg-[#F4F9F5] border-b border-[#D5EFE0] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Package className="w-4 h-4 text-[#105C3B] shrink-0" />
                  <div className="truncate">
                    <span className="font-bold text-[#17231D]">
                      {activeConv.advertisement?.title || activeConv.product?.name || 'Inquiry Context'}
                    </span>
                    {activeConv.advertisement && (
                      <span className="text-[11px] text-[#105C3B] font-semibold ml-2">
                        {Number(activeConv.advertisement.price).toFixed(2)} ETB •{' '}
                        {activeConv.advertisement.market?.name}
                      </span>
                    )}
                    {activeConv.demand && (
                      <span className="text-[11px] text-[#65736A] ml-2">
                        Demand: {activeConv.demand.organizationName} ({activeConv.demand.quantity} units)
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {activeConv.productId && (
                    <Link
                      to={`/compare?productId=${activeConv.productId}`}
                      className="text-[11px] font-bold text-[#105C3B] hover:underline flex items-center gap-1"
                    >
                      <span>View Product Prices</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* Collapsible Proposal & Contract History Panel */}
            {showOffersPanel && (
              <div className="bg-[#FAFBF9] border-b border-[#E1E8E2] p-4 max-h-72 overflow-y-auto space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-[#17231D]">
                      Structured Proposals & Negotiation History
                    </h3>
                    <p className="text-[10px] text-[#65736A]">
                      Proposals are non-binding terms until formally accepted and a contract agreement is executed.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOffersPanel(false)}
                    className="text-xs text-[#65736A] hover:text-[#17231D] p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {offers.length === 0 ? (
                  <p className="text-xs text-[#65736A] italic">No purchase proposals sent yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {offers.map((offer: any) => {
                      const isRecipient = offer.recipientId === user?.id;
                      const isParty = offer.senderId === user?.id || offer.recipientId === user?.id;
                      return (
                        <div
                          key={offer.id}
                          className="bg-white border border-[#E1E8E2] rounded-2xl p-3 text-xs space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div>
                              <span className="font-bold text-[#17231D]">
                                {offer.product?.name} — {offer.quantity} units @{' '}
                                <span className="text-[#105C3B]">
                                  {Number(offer.proposedPrice).toFixed(2)} {offer.currency}
                                </span>
                              </span>
                              <div className="text-[10px] text-[#65736A]">
                                From {offer.sender?.displayName} → {offer.recipient?.displayName}
                                {offer.deliveryLocation ? ` • Delivery: ${offer.deliveryLocation}` : ''}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                offer.status === 'ACCEPTED' || offer.status === 'CONTRACT_UPLOADED'
                                  ? 'bg-[#E7F4EE] text-[#105C3B]'
                                  : offer.status === 'REJECTED'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {offer.status}
                            </span>
                          </div>

                          {offer.deliveryTerms && (
                            <p className="text-[11px] text-[#65736A] bg-[#FAFBF9] p-2 rounded-lg">
                              Terms: {offer.deliveryTerms}
                            </p>
                          )}

                          {offer.contractDocUrl && (
                            <a
                              href={offer.contractDocUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#105C3B] hover:underline"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Download Attached Contract</span>
                            </a>
                          )}

                          {/* Action buttons for recipient */}
                          {isRecipient &&
                            (offer.status === 'PENDING' || offer.status === 'INFO_REQUESTED') && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    respondOfferMutation.mutate({
                                      offerId: offer.id,
                                      body: { action: 'ACCEPT' },
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-[#105C3B] text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Accept Offer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCounterOfferId(offer.id);
                                    setCounterPrice(Number(offer.proposedPrice));
                                    setCounterQty(Number(offer.quantity));
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-bold cursor-pointer"
                                >
                                  Counteroffer
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    respondOfferMutation.mutate({
                                      offerId: offer.id,
                                      body: {
                                        action: 'REQUEST_INFO',
                                        responseNote: 'Please share additional delivery/grade details.',
                                      },
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-[#E1E8E2] text-[10px] font-semibold cursor-pointer"
                                >
                                  Request Info
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    respondOfferMutation.mutate({
                                      offerId: offer.id,
                                      body: { action: 'REJECT' },
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[10px] font-bold cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            )}

                          {/* Contract upload for accepted offers */}
                          {isParty && offer.status === 'ACCEPTED' && (
                            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#105C3B] text-[#105C3B] text-[10px] font-bold cursor-pointer hover:bg-[#E7F4EE]">
                              <Upload className="w-3 h-3" />
                              <span>Attach Contract Document</span>
                              <input
                                type="file"
                                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleAttachContractToOffer(offer.id, f);
                                }}
                              />
                            </label>
                          )}

                          {/* Inline counteroffer form */}
                          {counterOfferId === offer.id && (
                            <div className="p-2.5 bg-[#FAFBF9] border border-[#E1E8E2] rounded-xl space-y-2 mt-2">
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="number"
                                  value={counterQty}
                                  onChange={(e) => setCounterQty(Number(e.target.value))}
                                  placeholder="Quantity"
                                  className="p-1.5 rounded-lg border border-[#E1E8E2] text-xs"
                                />
                                <input
                                  type="number"
                                  value={counterPrice}
                                  onChange={(e) => setCounterPrice(Number(e.target.value))}
                                  placeholder="Counter Price (ETB)"
                                  className="p-1.5 rounded-lg border border-[#E1E8E2] text-xs"
                                />
                              </div>
                              <input
                                type="text"
                                value={counterNote}
                                onChange={(e) => setCounterNote(e.target.value)}
                                placeholder="Counteroffer terms/notes..."
                                className="w-full p-1.5 rounded-lg border border-[#E1E8E2] text-xs"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    respondOfferMutation.mutate({
                                      offerId: offer.id,
                                      body: {
                                        action: 'COUNTER',
                                        counterPrice,
                                        counterQuantity: counterQty,
                                        responseNote: counterNote,
                                      },
                                    })
                                  }
                                  className="px-3 py-1 bg-[#105C3B] text-white rounded-lg text-[10px] font-bold cursor-pointer"
                                >
                                  Submit Counteroffer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCounterOfferId(null)}
                                  className="px-3 py-1 bg-white border border-[#E1E8E2] rounded-lg text-[10px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Error Banner */}
            {(actionError || uploadError) && (
              <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {actionError || uploadError}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActionError(null);
                    setUploadError(null);
                  }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFBF9]">
              {hasMoreOlder && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleLoadOlder}
                    className="px-3 py-1 rounded-full bg-white border border-[#E1E8E2] text-[11px] font-semibold text-[#105C3B] hover:bg-[#E7F4EE] cursor-pointer"
                  >
                    Load older messages
                  </button>
                </div>
              )}

              {allMessages.map((msg: any) => {
                const isMine = msg.senderId === user?.id;
                const isOfferOrSystem =
                  msg.messageType === 'OFFER' ||
                  msg.messageType === 'COUNTEROFFER' ||
                  msg.messageType === 'CONTRACT' ||
                  msg.messageType === 'ADMIN_ANNOUNCEMENT';
                const peerLastRead = otherParticipant?.lastReadAt
                  ? new Date(otherParticipant.lastReadAt).getTime()
                  : 0;
                const isSeen = isMine && peerLastRead >= new Date(msg.createdAt).getTime();

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs space-y-1.5 ${
                        isOfferOrSystem
                          ? 'bg-amber-50 border border-amber-200 text-[#17231D]'
                          : isMine
                          ? 'bg-[#105C3B] text-white'
                          : 'bg-white border border-[#E1E8E2] text-[#17231D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] opacity-80">
                        <span className="font-bold">
                          {msg.sender?.vendorProfile?.businessName || msg.sender?.displayName}
                        </span>
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>

                      {msg.attachmentUrl && (
                        <a
                          href={msg.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold underline ${
                            isMine && !isOfferOrSystem
                              ? 'bg-white/15 text-white'
                              : 'bg-[#FAFBF9] text-[#105C3B] border border-[#E1E8E2]'
                          }`}
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>{msg.attachmentName || 'View Attachment'}</span>
                        </a>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-0.5 text-[10px] opacity-75">
                        {isMine ? (
                          <>
                            {isSeen ? (
                              <span className="inline-flex items-center gap-0.5">
                                <CheckCheck className="w-3 h-3" /> Seen
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5">
                                <Check className="w-3 h-3" /> Sent
                              </span>
                            )}
                            {!msg.deletedAt && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await api.deleteMessage(msg.id);
                                  refetchMessages();
                                }}
                                title="Delete message"
                                className="hover:opacity-100 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReportTargetMsgId(msg.id)}
                            title="Report inappropriate message"
                            className="hover:text-rose-600 inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <Flag className="w-3 h-3" /> Report
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Pending Attachment Preview */}
            {pendingAttachment && (
              <div className="px-4 py-2 bg-[#E7F4EE] border-t border-[#D5EFE0] flex items-center justify-between text-xs">
                <span className="font-semibold text-[#105C3B] flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" />
                  Ready to send: {pendingAttachment.attachmentName} (
                  {Math.round(pendingAttachment.attachmentSize / 1024)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => setPendingAttachment(null)}
                  className="text-[#105C3B] hover:text-rose-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Message Input Bar */}
            <form
              onSubmit={handleSend}
              className="p-3 bg-white border-t border-[#E1E8E2] flex items-center gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt"
                className="hidden"
                onChange={handleFileUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file (PDF, image, DOC up to 5MB)"
                className="p-2.5 rounded-xl border border-[#E1E8E2] hover:bg-[#FAFBF9] text-[#65736A] hover:text-[#105C3B] cursor-pointer"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Type your message, pricing question, or delivery terms..."
                className="flex-1 py-2.5 px-3.5 rounded-xl border border-[#E1E8E2] text-xs focus:border-[#105C3B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendMessageMutation.isPending}
                className="px-4 py-2.5 bg-[#105C3B] hover:bg-[#0c472d] disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </>
        )}
      </div>

      {/* Make an Offer Modal */}
      {showOfferModal && contextProductId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E1E8E2] pb-3">
              <h3 className="text-base font-bold text-[#17231D] flex items-center gap-2">
                <Handshake className="w-5 h-5 text-[#105C3B]" />
                <span>Send Purchase Proposal</span>
              </h3>
              <button type="button" onClick={() => setShowOfferModal(false)}>
                <X className="w-4 h-4 text-[#65736A]" />
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
              This proposal initiates structured negotiation and is not automatically a legally binding contract.
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createOfferMutation.mutate({
                  conversationId,
                  productId: contextProductId,
                  quantity: offerQty,
                  proposedPrice: offerPrice,
                  currency: 'ETB',
                  deliveryLocation: offerLocation || undefined,
                  expectedDeliveryDate: offerDate || undefined,
                  deliveryTerms: offerTerms || undefined,
                  supportingDocUrl: offerDocUrl || undefined,
                });
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    required
                    value={offerQty}
                    onChange={(e) => setOfferQty(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Proposed Price (ETB) *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    required
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Delivery Location</label>
                  <input
                    type="text"
                    value={offerLocation}
                    onChange={(e) => setOfferLocation(e.target.value)}
                    placeholder="e.g. Sikela, Arba Minch"
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#17231D] block mb-1">Expected Delivery</label>
                  <input
                    type="date"
                    value={offerDate}
                    onChange={(e) => setOfferDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-[#17231D] block mb-1">Additional Terms</label>
                <textarea
                  rows={2}
                  value={offerTerms}
                  onChange={(e) => setOfferTerms(e.target.value)}
                  placeholder="Quality inspection on delivery, payment upon verification..."
                  className="w-full p-2.5 rounded-xl border border-[#E1E8E2]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOfferModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createOfferMutation.isPending}
                  className="flex-1 py-2.5 rounded-xl bg-[#105C3B] text-white text-xs font-bold cursor-pointer"
                >
                  Send Proposal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Message Modal */}
      {reportTargetMsgId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#17231D] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>Report Inappropriate Message</span>
              </h3>
              <button type="button" onClick={() => setReportTargetMsgId(null)}>
                <X className="w-4 h-4 text-[#65736A]" />
              </button>
            </div>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe why this message violates MarketLens ET guidelines..."
              className="w-full p-2.5 rounded-xl border border-[#E1E8E2] text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReportTargetMsgId(null)}
                className="flex-1 py-2 rounded-xl bg-gray-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!reportReason.trim()) return;
                  await api.reportMessage(reportTargetMsgId, reportReason.trim());
                  setReportTargetMsgId(null);
                  setReportReason('');
                  setActionError('Message reported to moderation staff.');
                }}
                className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
