"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppSidebar from "@/components/AppSidebar";
import NotificationCard from "@/components/notifications/NotificationCard";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { toastApiError } from "@/lib/toast";
import {
  deleteNotifications,
  fetchNotifications,
  markNotificationsAsRead,
} from "@/lib/api/notifications";
import { fetchChatMatches } from "@/lib/api/chat";
import { useUnreadMessages } from "@/lib/hooks/use-unread-messages";
import {
  buildMessageNotifications,
  isChatNotification,
  mergeNotificationItems,
} from "@/lib/message-notifications";
import { mapChatMatches } from "@/lib/messages-mappers";
import { buildMessagesThreadPath } from "@/lib/messages-navigation";
import { getNotificationHref } from "@/lib/notification-navigation";
import {
  filterNotifications,
  mapNotifications,
  sortNotifications,
  type NotificationFilter,
  type NotificationItem,
} from "@/lib/notifications-mappers";
import { emitSidebarRefresh } from "@/lib/sidebar-refresh-bus";

const FILTERS: NotificationFilter[] = [
  "All",
  "Matches",
  "Likes",
  "Event Updates",
];
const PAGE_SIZE = 10;

export default function NotificationsPage() {
  const router = useRouter();
  const { unreadByChatId, markChatRead } = useUnreadMessages();
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>("All");
  const [search, setSearch] = useState("");
  const [apiItems, setApiItems] = useState<NotificationItem[]>([]);
  const [chatItems, setChatItems] = useState(
    () => [] as ReturnType<typeof mapChatMatches>,
  );
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const messageNotifications = useMemo(
    () => buildMessageNotifications(chatItems, unreadByChatId),
    [chatItems, unreadByChatId],
  );

  const items = useMemo(
    () => mergeNotificationItems(apiItems, messageNotifications),
    [apiItems, messageNotifications],
  );

  const loadChats = useCallback(async () => {
    try {
      const data = await fetchChatMatches({ page: 1, limit: 30 });
      setChatItems(mapChatMatches(data.users ?? []));
    } catch {
      setChatItems([]);
    }
  }, []);

  const loadNotifications = useCallback(async (pageNum: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setLoadFailed(false);
    try {
      const [data] = await Promise.all([
        fetchNotifications({ page: pageNum, limit: PAGE_SIZE }),
        !append ? loadChats() : Promise.resolve(),
      ]);
      let mapped = mapNotifications(data.notifications ?? []);
      const unreadIds = mapped.filter((item) => item.unread).map((item) => item.id);

      if (unreadIds.length) {
        try {
          await markNotificationsAsRead(unreadIds);
          mapped = mapped.map((item) => ({ ...item, unread: false }));
          emitSidebarRefresh();
        } catch {
          /* keep UI state unchanged if auto-mark fails */
        }
      }

      setApiItems((prev) => (append ? [...prev, ...mapped] : mapped));
      setPage(pageNum);
      setHasNextPage(Boolean(data.pagination?.hasNextPage));
    } catch (e) {
      if (!append) {
        setApiItems([]);
        setLoadFailed(true);
        toastApiError(e, "Could not load notifications. Please try again.");
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [loadChats]);

  useEffect(() => {
    void loadNotifications(1, false);
  }, [loadNotifications]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = filterNotifications(items, activeFilter);
    const searched = !query
      ? filtered
      : filtered.filter((item) =>
          [item.title, item.description, item.time]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(query)),
        );
    return sortNotifications(searched);
  }, [activeFilter, items, search]);

  const unreadCount = useMemo(
    () => items.filter((n) => n.unread).length,
    [items],
  );

  const handleMarkAllRead = async () => {
    const unreadApiIds = apiItems.filter((n) => n.unread).map((n) => n.id);
    const unreadChatIds = messageNotifications
      .map((n) => n.chatId)
      .filter((id): id is string => Boolean(id));

    if (!unreadApiIds.length && !unreadChatIds.length) return;

    setMarkingAll(true);
    try {
      if (unreadApiIds.length) {
        await markNotificationsAsRead(unreadApiIds);
        setApiItems((prev) => prev.map((n) => ({ ...n, unread: false })));
      }
      for (const chatId of unreadChatIds) {
        markChatRead(chatId);
      }
      emitSidebarRefresh();
    } catch (e) {
      toastApiError(e, "Could not mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const openMessageThread = (item: NotificationItem) => {
    if (!item.chatId) {
      router.push("/messages");
      return;
    }
    markChatRead(item.chatId);
    router.push(
      buildMessagesThreadPath({
        chatId: item.chatId,
        userId: item.fromUserId,
      }),
    );
  };

  const handleMarkRead = async (item: NotificationItem) => {
    if (isChatNotification(item)) {
      if (item.chatId) markChatRead(item.chatId);
      return;
    }

    try {
      await markNotificationsAsRead([item.id]);
      setApiItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n)),
      );
      emitSidebarRefresh();
    } catch (e) {
      toastApiError(e, "Could not update notification.");
    }
  };

  const handleDelete = async (item: NotificationItem) => {
    if (isChatNotification(item)) {
      if (item.chatId) markChatRead(item.chatId);
      return;
    }

    try {
      await deleteNotifications([item.id]);
      setApiItems((prev) => prev.filter((n) => n.id !== item.id));
      emitSidebarRefresh();
    } catch (e) {
      toastApiError(e, "Could not delete notification.");
    }
  };

  const handleClearAll = async () => {
    const apiOnly = apiItems;
    if (!apiOnly.length && messageNotifications.length === 0) return;
    if (!window.confirm("Clear all notifications?")) return;
    try {
      if (apiOnly.length) {
        await deleteNotifications(apiOnly.map((n) => n.id));
        setApiItems([]);
      }
      for (const item of messageNotifications) {
        if (item.chatId) markChatRead(item.chatId);
      }
      emitSidebarRefresh();
    } catch (e) {
      toastApiError(e, "Could not clear notifications.");
    }
  };

  const openNotification = (item: NotificationItem) => {
    if (item.type === "message") {
      openMessageThread(item);
      return;
    }

    const href = getNotificationHref(item);
    if (!href) {
      if (item.unread) void handleMarkRead(item);
      return;
    }

    if (item.unread) void handleMarkRead(item);
    router.push(href);
  };

  const handleItemActivate = (item: NotificationItem) => {
    openNotification(item);
  };

  return (
    <div className={appShell.page}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/15" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/15 blur-3xl dark:bg-secondary-coral/10" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar
            placeholder="Search notifications..."
            searchValue={search}
            onSearchChange={setSearch}
            collapseOnScroll={false}
          />

          <section className={appShell.fixedPageSection}>
            <div className={appShell.fixedPageShell}>
              <div className={appShell.responsivePageHeader}>
                <div className="md:hidden">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h1 className={`${appShell.pageTitle} max-md:text-xl`}>
                        Notifications
                      </h1>
                      {unreadCount > 0 ? (
                        <p className="mt-0.5 text-xs font-medium text-text-secondary">
                          {unreadCount} unread
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className={`${appShell.tabRow} -mx-1`}>
                    {FILTERS.map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setActiveFilter(filter)}
                        className={`relative shrink-0 pb-2.5 text-xs font-bold transition-all ${
                          activeFilter === filter
                            ? "text-primary-rose"
                            : "text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        {filter}
                        {activeFilter === filter ? (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-primary-rose" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hidden md:flex md:items-center md:justify-between md:gap-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <h1 className={appShell.pageTitle}>Notifications</h1>
                    {unreadCount > 0 ? (
                      <span className="w-fit rounded-full bg-primary-rose/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-rose">
                        {unreadCount} new
                      </span>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-5">
                    {FILTERS.map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setActiveFilter(filter)}
                        className={`relative shrink-0 pb-1 text-sm font-bold transition-all ${
                          activeFilter === filter
                            ? "text-primary-rose"
                            : "text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        {filter}
                        {activeFilter === filter ? (
                          <span className="absolute -bottom-3 left-0 right-0 h-0.5 rounded-full bg-primary-rose" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={appShell.fixedPageScrollBody}>
                {loading && items.length === 0 ? (
                  <p className="py-16 text-center text-sm text-text-secondary">
                    Loading notifications…
                  </p>
                ) : loadFailed && items.length === 0 ? (
                  <div className="py-16 text-center">
                    <p className="text-sm text-text-secondary">
                      Could not load notifications.
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadNotifications(1, false)}
                      className="mt-3 text-xs font-bold text-primary-rose"
                    >
                      Retry
                    </button>
                  </div>
                ) : filteredItems.length === 0 ? (
                  <div className="py-16 text-center px-4">
                    <p className="text-base font-bold text-text-primary mb-2">
                      No notifications yet
                    </p>
                    <p className="text-sm text-text-secondary max-w-sm mx-auto">
                      When someone likes, matches, or messages you, you will see it
                      here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-outline bg-surface divide-y divide-outline/60">
                    {filteredItems.map((item) => (
                      <NotificationCard
                        key={item.id}
                        item={item}
                        onActivate={() => handleItemActivate(item)}
                        onDelete={() => void handleDelete(item)}
                        onMarkRead={() => {
                          if (item.unread) void handleMarkRead(item);
                        }}
                        onOpenChat={() => {
                          if (item.chatId) markChatRead(item.chatId);
                        }}
                      />
                    ))}
                  </div>
                )}

                {hasNextPage && !loading && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void loadNotifications(page + 1, true)}
                    className="mx-auto mt-4 mb-2 block rounded-full border border-border bg-surface px-5 py-2.5 text-xs font-bold text-text-primary transition-colors hover:bg-surface-alt disabled:opacity-50"
                  >
                    {loadingMore ? "Loading…" : "Load more"}
                  </button>
                )}
              </div>

              <div className={appShell.fixedPageFooter}>
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  disabled={markingAll || unreadCount === 0}
                  className="text-xs font-semibold text-primary-rose disabled:opacity-40"
                >
                  {markingAll ? "Updating…" : "Mark all read"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearAll()}
                  disabled={!apiItems.length && messageNotifications.length === 0}
                  className="text-xs font-semibold text-text-secondary hover:text-[#9E3320] disabled:opacity-40"
                >
                  Clear all
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
