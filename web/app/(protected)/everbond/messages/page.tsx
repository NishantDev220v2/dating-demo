"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Heart,
  MoreHorizontal,
  Search,
  X,
  MessageCircle,
  Send,
  Bot,
  Image as LucideImage,
  Phone,
  Video,
  CheckCheck,
  Paperclip,
  CloudSun,
  MapPin,
  Sparkles as SparklesIcon,
  Shirt,
  Star,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import {
  fetchAiDateSuggestions,
  fetchChatMatches,
  uploadChatImage,
} from "@/lib/api/chat";
import { encryptAndUploadChatImage } from "@/lib/e2ee/media";
import ChatMessageContent from "@/components/chat/ChatMessageContent";
import PresenceDot from "@/components/chat/PresenceDot";
import { getChatMessagePreview } from "@/lib/chat-message-utils";
import type { AiDateSuggestionsResponse } from "@/lib/api/chat";
import { toastApiError, toastError } from "@/lib/toast";
import { compressChatImageFile, validateChatImageSource } from "@/lib/compress-image";
import {
  fetchLastChatMessage,
  useChatMessages,
} from "@/lib/hooks/use-chat-messages";
import {
  isSameUserId,
  useCurrentUserId,
} from "@/lib/hooks/use-current-user-id";
import { usePresenceMap } from "@/lib/hooks/use-presence-map";
import { useUnreadMessages } from "@/lib/hooks/use-unread-messages";
import {
  formatMessageTime,
  mapChatMatches,
  sortChatsByRecent,
  type MessageChat,
} from "@/lib/messages-mappers";
import {
  findChatMatchByChatId,
  findChatMatchByUserId,
} from "@/lib/messages-navigation";

const PAGE_SIZE = 20;

function formatPreviewTime(timestamp?: number): string {
  if (!timestamp) return "";
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function MessagesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const deepLinkUserId = searchParams.get("userId");
  const deepLinkChatId = searchParams.get("chatId");
  const deepLinkResolvedRef = useRef(false);
  const currentUserId = useCurrentUserId();
  const { getUnreadForChat, markChatRead } = useUnreadMessages();
  const composerInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [chats, setChats] = useState<MessageChat[]>([]);
  const [activeChat, setActiveChat] = useState<MessageChat | null>(null);
  const [isPlannerOpen, setIsPlannerOpen] = useState(false);

  const [listLoading, setListLoading] = useState(true);
  const [listFailed, setListFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [plannerLoading, setPlannerLoading] = useState(false);
  const [plannerFailed, setPlannerFailed] = useState(false);
  const [plannerData, setPlannerData] = useState<AiDateSuggestionsResponse | null>(
    null,
  );

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const peerHistoryFingerprint = (
    activeChat?.e2eePublicKeyHistory ?? []
  )
    .map((h) => h.keyId ?? h.publicKey ?? "")
    .join("|");

  const peerKeyHistory = useMemo(
    () => activeChat?.e2eePublicKeyHistory ?? null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fingerprint stabilizes list refreshes
    [activeChat?.e2eePublicKey, activeChat?.e2eeKeyId, peerHistoryFingerprint],
  );

  const {
    messages,
    loading: messagesLoading,
    loadedChatId,
    sendMessage,
    sendImageMessage,
    canEncrypt,
  } = useChatMessages(
    activeChat?.chatId ?? null,
    activeChat?.e2eePublicKey,
    peerKeyHistory,
  );

  const composerBusy = sending || uploadingImage;

  const presenceUserIds = useMemo(
    () => chats.map((c) => c.userId),
    [chats],
  );
  const presenceMap = usePresenceMap(presenceUserIds);
  const activeChatOnline = activeChat
    ? Boolean(presenceMap[activeChat.userId])
    : false;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadChats = useCallback(
    async (pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setListLoading(true);
      setListFailed(false);
      try {
        const data = await fetchChatMatches({
          page: pageNum,
          limit: PAGE_SIZE,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
        const mapped = mapChatMatches(data.users ?? []);
        const synced = await Promise.all(
          mapped.map(async (chat) => {
            if (
              chat.lastMessageAt > 0 &&
              chat.message !== "Start a conversation"
            ) {
              return chat;
            }
            const latest = await fetchLastChatMessage(
              chat.chatId,
              chat.e2eePublicKey,
              chat.e2eePublicKeyHistory,
            ).catch(() => null);
            if (!latest?.text) return chat;

            return {
              ...chat,
              message: latest.text,
              time: formatPreviewTime(latest.timestamp),
              lastMessageAt: Math.max(
                chat.lastMessageAt ?? 0,
                latest.timestamp ?? 0,
              ),
            };
          }),
        );
        setChats((prev) =>
          sortChatsByRecent(append ? [...prev, ...synced] : synced),
        );
        setPage(pageNum);
        setHasNextPage(Boolean(data.pagination?.hasNextPage));
      } catch (e) {
        if (!append) {
          setChats([]);
          setListFailed(true);
          toastApiError(e, "Could not load conversations. Please try again.");
        }
      } finally {
        setListLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedSearch],
  );

  useEffect(() => {
    void loadChats(1, false);
  }, [loadChats]);

  // Keep the open chat's peer E2E key fresh when the list reloads (value compare only).
  useEffect(() => {
    if (!activeChat) return;
    const fresh = chats.find((c) => c.chatId === activeChat.chatId);
    if (!fresh) return;
    if (
      fresh.e2eePublicKey === activeChat.e2eePublicKey &&
      fresh.e2eeKeyId === activeChat.e2eeKeyId
    ) {
      return;
    }
    setActiveChat(fresh);
  }, [chats, activeChat?.chatId, activeChat?.e2eePublicKey, activeChat?.e2eeKeyId]);

  useEffect(() => {
    if (deepLinkResolvedRef.current) return;
    if (!deepLinkUserId && !deepLinkChatId) return;
    if (listLoading) return;

    const matchInList =
      chats.find((chat) =>
        deepLinkChatId
          ? chat.chatId === deepLinkChatId
          : isSameUserId(chat.userId, deepLinkUserId),
      ) ?? null;

    if (matchInList) {
      setActiveChat(matchInList);
      deepLinkResolvedRef.current = true;
      router.replace("/messages", { scroll: false });
      return;
    }

    deepLinkResolvedRef.current = true;
    void (async () => {
      try {
        const match = deepLinkChatId
          ? await findChatMatchByChatId(deepLinkChatId)
          : deepLinkUserId
            ? await findChatMatchByUserId(deepLinkUserId)
            : null;
        if (match) {
          setChats((prev) => {
            const exists = prev.some((chat) => chat.chatId === match.chatId);
            return exists ? prev : sortChatsByRecent([match, ...prev]);
          });
          setActiveChat(match);
        }
      } finally {
        router.replace("/messages", { scroll: false });
      }
    })();
  }, [
    chats,
    deepLinkChatId,
    deepLinkUserId,
    listLoading,
    router,
  ]);

  useEffect(() => {
    if (!activeChat?.chatId || !currentUserId) return;
    if (loadedChatId !== activeChat.chatId) return;

    const latestTs = messages.reduce(
      (max, m) => Math.max(max, m.timestamp ?? 0),
      0,
    );
    markChatRead(activeChat.chatId, latestTs || Date.now());
  }, [activeChat?.chatId, currentUserId, messages, markChatRead]);

  useEffect(() => {
    if (loadedChatId !== activeChat?.chatId) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeChat?.chatId]);

  useEffect(() => {
    if (!activeChat?.chatId || messages.length === 0) return;
    // Guard: strictly ensure loaded messages belong to the currently active chat
    if (loadedChatId !== activeChat.chatId) return;

    const latest = messages[messages.length - 1];
    const preview = getChatMessagePreview(latest);
    if (!preview) return;

    setChats((prev) =>
      sortChatsByRecent(
        prev.map((chat) =>
          chat.chatId === activeChat.chatId
            ? {
                ...chat,
                message: preview,
                time: formatPreviewTime(latest.timestamp),
                lastMessageAt: Math.max(
                  chat.lastMessageAt ?? 0,
                  latest.timestamp ?? 0,
                ),
              }
            : chat,
        ),
      ),
    );
    setActiveChat((prev) =>
      prev && prev.chatId === activeChat.chatId
        ? {
            ...prev,
            message: preview,
            time: formatPreviewTime(latest.timestamp),
          }
        : prev,
    );
  }, [activeChat?.chatId, messages]);

  const openPlanner = async () => {
    if (!activeChat?.userId) return;
    setIsPlannerOpen(true);
    setPlannerLoading(true);
    setPlannerFailed(false);
    setPlannerData(null);
    try {
      const data = await fetchAiDateSuggestions(activeChat.userId);
      setPlannerData(data);
    } catch (e) {
      setPlannerFailed(true);
      toastApiError(e, "Could not load date suggestions.");
    } finally {
      setPlannerLoading(false);
    }
  };

  const handleSend = async () => {
    if (!draft.trim() || !currentUserId || composerBusy) return;
    setSending(true);
    try {
      await sendMessage(draft, currentUserId);
      setDraft("");
    } catch {
      toastError("Failed to send message. Try again.");
    } finally {
      setSending(false);
      requestAnimationFrame(() => {
        composerInputRef.current?.focus();
      });
    }
  };

  const handleImageSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeChat?.chatId || !currentUserId || composerBusy) return;

    const validationError = validateChatImageSource(file);
    if (validationError) {
      toastError(validationError);
      return;
    }

    setUploadingImage(true);
    try {
      if (canEncrypt) {
        const prepared = await compressChatImageFile(file);
        const payload = await encryptAndUploadChatImage(
          activeChat.chatId,
          prepared,
        );
        await sendImageMessage(payload, currentUserId);
      } else {
        const { url } = await uploadChatImage(activeChat.chatId, file);
        await sendImageMessage({ url }, currentUserId);
      }
    } catch (err) {
      toastApiError(
        err,
        "Could not send image. Try a smaller photo or a different format.",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const suggestions = plannerData?.suggestions;

  return (
    <div className={appShell.page}>
      {/* Soft background blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/8" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/12 blur-3xl dark:bg-secondary-coral/8" />
      </div>



      {/* ── Layout ── */}
      <div className={appShell.layout}>

        {/* Shared sidebar */}
        <AppSidebar />

        {/* ── MAIN ── */}
        <main className={appShell.main}>

          {/* Common Top Bar - Hidden on mobile when chat is active */}
          <div className={`${activeChat ? 'hidden md:block' : 'block'}`}>
            <TopBar
              placeholder="Search messages..."
              searchValue={search}
              onSearchChange={setSearch}
            />
          </div>

          {/* Chat Layout Area */}
          <div className={appShell.contentArea}>
            
            {/* Chat List Pane - Hidden on mobile if a chat is active */}
            <div className={`
              ${activeChat ? 'hidden md:flex' : 'flex'}
              md:w-[320px] lg:w-[360px] flex-col border border-outline bg-surface/70 backdrop-blur-xl rounded-[2rem] overflow-hidden 
              max-md:h-full max-md:rounded-none max-md:border-0 max-md:bg-transparent
            `}>
              
              {/* List Header */}
              <div className={`flex items-center ${appShell.contentPaddingX} pt-2 pb-2 md:pt-4 md:pb-3`}>
                <h2 className={appShell.pageTitle}>Messages</h2>
              </div>

              {/* Internal List Search */}
              <div className={`mb-2 md:mb-3 md:hidden ${appShell.contentPaddingX}`}>
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted group-focus-within:text-primary-rose transition-colors" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search messages..."
                    className="w-full rounded-2xl bg-surface-alt py-3 pl-11 pr-4 outline-none border border-border focus:border-primary-rose/30 focus:bg-surface text-sm font-sans text-text-primary transition-all"
                  />
                </div>
              </div>

              {/* User List */}
              <div className="app-scroll flex-1 min-h-0 thin-scrollbar px-3 pb-[calc(80px+env(safe-area-inset-bottom))] md:pb-4">
                {listLoading ? (
                  <p className="py-12 text-center text-sm text-text-secondary">
                    Loading conversations…
                  </p>
                ) : listFailed && chats.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-sm text-text-secondary">
                      Could not load conversations.
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadChats(1, false)}
                      className="mt-3 text-xs font-bold text-primary-rose"
                    >
                      Retry
                    </button>
                  </div>
                ) : chats.length === 0 ? (
                  <p className="py-12 text-center text-sm text-text-secondary px-4">
                    No matches yet. When you and someone both like each other, chat
                    will appear here.
                  </p>
                ) : (
                  chats.map((chat) => {
                    const unread = getUnreadForChat(chat.chatId);
                    const isOnline = Boolean(presenceMap[chat.userId]);
                    return (
                      <button
                        key={chat.chatId}
                        type="button"
                        onClick={() => setActiveChat(chat)}
                        className={`w-full flex items-center gap-4 py-3 md:py-4 px-3 rounded-[20px] transition-all relative border-b border-outline/40 last:border-0 ${
                          activeChat?.chatId === chat.chatId
                            ? "bg-primary-rose/10"
                            : "hover:bg-surface-alt/70"
                        }`}
                      >
                        <div className="relative shrink-0">
                          <img
                            src={chat.image}
                            alt={chat.name}
                            className="h-14 w-14 rounded-full object-cover shadow-sm border border-border"
                          />
                          <PresenceDot online={isOnline} size="md" />
                        </div>

                        <div className="flex-1 min-w-0 text-left py-0.5">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-base font-bold text-text-primary font-sans truncate">
                              {chat.name}
                            </p>
                            <span className="text-[11px] font-bold text-text-muted uppercase tracking-tight">
                              {chat.time}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <p
                              className={`text-[13px] truncate pr-4 ${
                                unread > 0
                                  ? "font-bold text-text-primary"
                                  : "text-text-secondary"
                              }`}
                            >
                              {chat.message}
                            </p>
                            {unread > 0 && (
                              <span className="h-5 min-w-[20px] px-1.5 flex items-center justify-center rounded-full bg-primary-rose text-white text-[10px] font-black shadow-sm shadow-primary-rose/20">
                                {unread > 99 ? "99+" : unread}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
                {hasNextPage && !listLoading && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void loadChats(page + 1, true)}
                    className="mx-auto mt-4 block rounded-full border border-outline px-4 py-2 text-xs font-bold text-text-primary disabled:opacity-50"
                  >
                    {loadingMore ? "Loading…" : "Load more"}
                  </button>
                )}
              </div>
            </div>

            {/* Conversation Pane - Hidden on mobile if no chat is active */}
            <div className={`
              ${activeChat ? 'flex' : 'hidden md:flex'}
              flex-1 flex flex-col border border-outline/90 bg-surface/85 backdrop-blur-xl rounded-[1.75rem] shadow-[0_12px_34px_-16px_rgba(34,24,20,0.1)] overflow-hidden 
              max-md:absolute max-md:inset-0 max-md:z-50 max-md:h-full max-md:rounded-none max-md:border-0 max-md:bg-surface max-md:shadow-none
            `}>
              
              {activeChat ? (
                <>
                  {/* Active Chat Header */}
                  <div className="px-4 lg:px-8 py-3 border-b border-outline/80 flex items-center justify-between bg-surface/90 backdrop-blur-md md:bg-surface/45">
                    <div className="flex items-center gap-3 md:gap-4">
                      {/* Mobile Back Button */}
                      <button 
                        onClick={() => setActiveChat(null)}
                        className="md:hidden h-10 w-10 flex items-center justify-center rounded-full hover:bg-surface-alt text-text-secondary"
                      >
                        <X size={20} className="rotate-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/users/${activeChat.userId}?from=messages`,
                          )
                        }
                        className="flex items-center gap-3 md:gap-4 min-w-0 text-left rounded-2xl px-1 py-0.5 -mx-1 transition-colors hover:bg-primary-rose/5"
                        aria-label={`View ${activeChat.name}'s profile`}
                      >
                        <div className="relative shrink-0">
                          <img
                            src={activeChat.image}
                            alt={activeChat.name}
                            className="h-10 w-10 md:h-12 md:w-12 rounded-full object-cover border-2 border-primary-rose/10"
                          />
                          <PresenceDot online={activeChatOnline} size="sm" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm md:text-base font-sans flex items-center gap-2 truncate">
                            {activeChat.name}
                            <span
                              className={`hidden md:inline text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                activeChatOnline
                                  ? "text-green-600"
                                  : "text-text-secondary"
                              }`}
                            >
                              {activeChatOnline ? "Online" : "Offline"}
                            </span>
                          </h3>
                          <p className="text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-text-secondary">
                            View profile
                          </p>
                        </div>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 md:gap-2">
                       {/* AI Date Planner — mobile */}
                       <button
                         type="button"
                         onClick={() => void openPlanner()}
                         aria-label="AI Date Planner"
                         className="lg:hidden h-9 w-9 flex shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-md shadow-primary-rose/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                       >
                         <Bot size={16} />
                       </button>

                       {/* AI Date Planner — desktop */}
                       <button 
                         type="button"
                         onClick={() => void openPlanner()}
                         className="hidden lg:flex items-center gap-3 px-4 py-2 rounded-2xl bg-brand-gradient text-white shadow-md shadow-primary-rose/20 transition-all hover:scale-[1.02] active:scale-[0.98] group relative overflow-hidden mr-1"
                       >
                         <div className="flex flex-col text-left">
                           <span className="text-[11px] font-black leading-tight tracking-tight whitespace-nowrap">AI Date Planner</span>
                           <span className="text-[8px] font-bold opacity-80 leading-none">Get ideas</span>
                         </div>
                         <div className="h-7 w-7 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:rotate-12 transition-transform shrink-0">
                           <Bot size={14} className="text-white" />
                         </div>
                         <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                       </button>

                       {/* Removed call and video call buttons */}
                       <button className="h-9 w-9 md:h-10 md:w-10 flex items-center justify-center rounded-2xl bg-surface-dim hover:bg-primary-rose/10 hover:text-primary-rose transition-all text-text-secondary">
                         <MoreHorizontal size={16} />
                       </button>
                    </div>
                  </div>

                  {/* Message Flow Area */}
                  <div className="app-scroll flex-1 min-h-0 thin-scrollbar space-y-3 bg-page-bg/55 p-3 sm:p-4 lg:p-5 relative">
                    {messagesLoading ? (
                      <p className="py-8 text-center text-sm text-text-secondary">
                        Loading messages…
                      </p>
                    ) : messages.length === 0 ? (
                      <p className="py-8 text-center text-sm text-text-secondary">
                        No messages yet. Say hello!
                      </p>
                    ) : (
                      messages.map((msg) => {
                        // Own vs peer must use the logged-in user id — not the peer id.
                        // Event matches sometimes lack a clean peer profile; peer-based
                        // checks then mark every bubble as "from them" (all left).
                        const isOwn = isSameUserId(msg.senderId, currentUserId);
                        if (isOwn) {
                          return (
                            <div key={msg.id} className="flex justify-end">
                              <div className="max-w-[90%] md:max-w-[75%]">
                                <div
                                  className={`text-sm font-sans leading-relaxed ${
                                    msg.type === "image"
                                      ? "overflow-hidden rounded-[20px] rounded-br-none shadow-lg shadow-primary-rose/20"
                                      : "rounded-[20px] rounded-br-none bg-brand-gradient px-4 py-3 text-white shadow-lg shadow-primary-rose/20"
                                  }`}
                                >
                                  <ChatMessageContent msg={msg} isOwn />
                                </div>
                                <div className="flex justify-end items-center gap-1.5 mt-1 mr-2">
                                  <span className="text-[9px] font-bold text-text-secondary uppercase tracking-wider">
                                    {formatMessageTime(msg.timestamp)}
                                  </span>
                                  <CheckCheck size={12} className="text-primary-rose" />
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={msg.id}
                            className="flex gap-2 md:gap-3 max-w-[90%] md:max-w-[75%]"
                          >
                            <img
                              src={activeChat.image}
                              alt={activeChat.name}
                              className="h-7 w-7 md:h-8 md:w-8 rounded-full object-cover shrink-0 mt-auto shadow-sm"
                            />
                            <div>
                              <div
                                className={`text-sm font-sans leading-relaxed ${
                                  msg.type === "image"
                                    ? "overflow-hidden rounded-[20px] rounded-bl-none shadow-sm"
                                    : "rounded-[20px] rounded-bl-none border border-outline bg-surface text-text-primary px-4 py-3 shadow-sm"
                                }`}
                              >
                                <ChatMessageContent msg={msg} />
                              </div>
                              <span className="text-[9px] font-bold text-text-secondary ml-2 mt-1 block uppercase tracking-wider">
                                {formatMessageTime(msg.timestamp)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Chat Input Area */}
                  <div className="p-3 sm:p-5 lg:p-6 border-t border-outline bg-surface pb-[max(env(safe-area-inset-bottom),12px)]">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => void handleImageSelect(e)}
                    />
                    <div className="flex items-center gap-2 sm:gap-3 bg-surface-dim border border-outline rounded-full px-2 sm:px-3 py-1.5 shadow-inner">
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        disabled={composerBusy || !activeChat}
                        aria-label="Send photo"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-primary-rose/10 hover:text-primary-rose disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {uploadingImage ? (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-rose/30 border-t-primary-rose" />
                        ) : (
                          <Paperclip size={18} strokeWidth={2.25} />
                        )}
                      </button>

                      <input
                        ref={composerInputRef}
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void handleSend();
                          }
                        }}
                        placeholder="Type a message..."
                        className="flex-1 bg-transparent outline-none text-sm px-1 font-sans h-9"
                      />

                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => void handleSend()}
                        disabled={composerBusy || !draft.trim()}
                        className="h-10 w-10 shrink-0 rounded-full bg-brand-gradient text-white flex items-center justify-center shadow-lg shadow-primary-rose/30 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                      >
                        <Send size={16} className="rotate-0 ml-0.5" />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-surface/20">
                  <div className="w-20 h-20 rounded-full bg-primary-rose/8 border border-primary-rose/15 flex items-center justify-center mb-6">
                    <MessageCircle size={38} className="text-primary-rose/55" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold mb-2 text-text-primary">Your Conversations</h3>
                  <p className="text-sm text-text-secondary max-w-xs font-medium">Select a chat from the left to start messaging your matches.</p>
                </div>
              )}
            </div>

          </div>
        </main>
      </div>

      {/* ── AI Date Planner Drawer ── */}
      <div
        className={`fixed inset-0 z-[100] transition-opacity duration-300 ${
          isPlannerOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      >
        <div
          className="absolute inset-0 bg-overlay backdrop-blur-md"
          onClick={() => setIsPlannerOpen(false)}
          aria-hidden
        />

        <aside
          className={`absolute top-0 right-0 flex h-full w-full max-w-[600px] flex-col overflow-hidden bg-surface border-l border-border shadow-2xl transition-transform duration-500 ${
            isPlannerOpen ? "translate-x-0" : "translate-x-full"
          }`}
          aria-label="AI Date Planner"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-outline bg-surface-alt/50 px-6 py-5 sm:px-8 sm:py-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-[#FFFDF9] shadow-lg shadow-primary-rose/20">
                <Bot size={20} />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
                  AI Date Planner
                </h2>
                <p className="truncate text-[10px] font-bold uppercase tracking-widest text-text-secondary sm:text-xs">
                  Personalized for you &amp; {activeChat?.name || "your match"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPlannerOpen(false)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-alt text-text-muted transition-all hover:bg-primary-rose/10 hover:text-primary-rose"
              aria-label="Close AI Date Planner"
            >
              <X size={20} />
            </button>
          </div>

          <div className="visible-scrollbar min-h-0 flex-1 space-y-8 overflow-x-hidden overflow-y-scroll overscroll-contain p-6 sm:p-8">
              {plannerLoading ? (
                <p className="py-16 text-center text-sm text-text-secondary">
                  Generating personalized ideas…
                </p>
              ) : plannerFailed ? (
                <div className="py-16 text-center">
                  <p className="text-sm text-text-secondary">
                    Could not load suggestions.
                  </p>
                  <button
                    type="button"
                    onClick={() => void openPlanner()}
                    className="mt-3 text-xs font-bold text-primary-rose"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  {(plannerData?.weather || plannerData?.locationProximity) && (
                    <div className="flex flex-wrap gap-4">
                      {plannerData?.weather && (
                        <div className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-2 text-amber-700">
                          <CloudSun size={16} />
                          <span className="text-xs font-bold">
                            Current Weather:{" "}
                            {plannerData.weather.description ??
                              plannerData.weather.category ??
                              "—"}
                          </span>
                        </div>
                      )}
                      {plannerData?.locationProximity && (
                        <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-blue-700">
                          <MapPin size={16} />
                          <span className="text-xs font-bold">
                            Proximity: {plannerData.locationProximity}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {suggestions?.overallVibe && (
                    <section className="relative overflow-hidden rounded-2xl border border-primary-rose/20 bg-primary-rose/10 p-6">
                      <div className="relative z-10">
                        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary-rose">
                          <SparklesIcon size={18} className="fill-primary-rose" />{" "}
                          Overall Vibe
                        </h3>
                        <p className="text-sm font-medium leading-relaxed text-text-secondary">
                          {suggestions.overallVibe}
                        </p>
                      </div>
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <SparklesIcon size={80} className="text-primary-rose" />
                      </div>
                    </section>
                  )}

                  {(suggestions?.dateIdeas?.length ?? 0) > 0 && (
                    <section className="space-y-4">
                      <h3 className="flex items-center gap-2 px-2 text-sm font-bold uppercase tracking-wider text-text-primary">
                        <Heart size={18} className="fill-primary-rose text-primary-rose" />{" "}
                        Date Ideas
                      </h3>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {suggestions!.dateIdeas!.map((idea, idx) => (
                          <div
                            key={`${idea.theme}-${idx}`}
                            className="group rounded-2xl border border-outline bg-surface-alt p-5 transition-all hover:border-primary-rose/30"
                          >
                            <div className="mb-3 flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-text-muted transition-all group-hover:bg-primary-rose/10 group-hover:text-primary-rose">
                                <Star size={18} />
                              </div>
                              <h4 className="text-sm font-bold text-text-primary">
                                {idea.theme}
                              </h4>
                            </div>
                            <p className="mb-3 text-sm font-medium leading-relaxed text-text-secondary">
                              {idea.description}
                            </p>
                            {idea.why && (
                              <div className="rounded-lg border-l-2 border-primary-rose bg-surface p-3 text-xs font-bold italic text-primary-rose">
                                Why: {idea.why}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {(suggestions?.outfitSuggestions?.length ?? 0) > 0 && (
                    <section className="space-y-4">
                      <h3 className="flex items-center gap-2 px-2 text-sm font-black uppercase tracking-wider text-slate-900">
                        <Shirt size={18} className="text-blue-500" /> Outfit Suggestions
                      </h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {suggestions!.outfitSuggestions!.map((item, idx) => (
                          <div
                            key={`${item.occasion}-${idx}`}
                            className="rounded-xl border border-blue-100 bg-blue-50/30 p-4"
                          >
                            <h5 className="mb-1 text-[10px] font-black uppercase text-blue-600">
                              {item.occasion}
                            </h5>
                            <p className="mb-1 text-sm font-bold text-slate-700">
                              {item.suggestion}
                            </p>
                            <p className="text-xs font-medium italic text-blue-500">
                              Vibe: {item.vibe}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {(suggestions?.conversationTopics?.length ?? 0) > 0 && (
                    <section className="space-y-4">
                      <h3 className="flex items-center gap-2 px-2 text-sm font-black uppercase tracking-wider text-slate-900">
                        <MessageCircle size={18} className="text-green-500" />{" "}
                        Conversation Starters
                      </h3>
                      <div className="space-y-3 rounded-2xl border border-green-100 bg-green-50/30 p-5">
                        {suggestions!.conversationTopics!.map((q, idx) => (
                          <div key={idx} className="flex items-start gap-3">
                            <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-green-500" />
                            <p className="text-sm font-medium text-slate-600">{q}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {!suggestions?.overallVibe &&
                    !(suggestions?.dateIdeas?.length ?? 0) &&
                    !(suggestions?.outfitSuggestions?.length ?? 0) &&
                    !(suggestions?.conversationTopics?.length ?? 0) && (
                      <p className="py-8 text-center text-sm text-text-secondary">
                        No suggestions returned yet. Try generating again.
                      </p>
                    )}
                </>
              )}
          </div>

          <div className="shrink-0 border-t border-outline bg-surface-alt/50 p-6 sm:p-8">
            <button
              type="button"
              onClick={() => void openPlanner()}
              disabled={plannerLoading}
              className="w-full rounded-full bg-brand-gradient py-4 text-sm font-bold text-[#FFFDF9] shadow-[0_12px_30px_-8px_rgba(194,89,63,0.4)] transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-50"
            >
              {plannerLoading ? "Generating…" : "Generate New Ideas"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
