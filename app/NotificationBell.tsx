"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useQuery,
  useMutation,
} from "convex/react";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type NotificationType =
  | "loan.requested"
  | "loan.approved"
  | "loan.declined"
  | "loan.returned"
  | "loan.overdue";

type NotificationBellProps = {
  onNavigate?: (
    tab: "requests" | "incoming"
  ) => void;
};

// ==================================================
// Notification appearance
// ==================================================

const notificationStyles: Record<
  NotificationType,
  {
    title: string;
    icon: string;
    color: string;
  }
> = {
  "loan.requested": {
    title: "New borrowing request",
    icon: "↗",
    color: "bg-[#FFF3C4] text-amber-900",
  },

  "loan.approved": {
    title: "Request approved",
    icon: "✓",
    color: "bg-green-100 text-green-700",
  },

  "loan.declined": {
    title: "Request declined",
    icon: "×",
    color: "bg-red-100 text-red-700",
  },

  "loan.returned": {
    title: "Tool returned",
    icon: "✓",
    color: "bg-emerald-100 text-emerald-700",
  },

  "loan.overdue": {
    title: "Overdue reminder",
    icon: "!",
    color: "bg-amber-100 text-amber-700",
  },
};

// ==================================================
// Relative notification timestamp
// ==================================================

function formatTime(timestamp: number, now: number | null): string {
  if (now === null) return new Date(timestamp).toLocaleDateString();
  const seconds = Math.max(
    0,
    Math.floor((now - timestamp) / 1000)
  );

  if (seconds < 60) {
    return "Just now";
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

  return new Date(timestamp).toLocaleDateString();
}

// ==================================================
// Notification bell
// ==================================================

export default function NotificationBell({
  onNavigate,
}: NotificationBellProps) {
  const notifications = useQuery(
    api.notifications.listMine
  );

  const unreadCount = useQuery(
    api.notifications.unreadCount
  );

  const markAsRead = useMutation(
    api.notifications.markAsRead
  );

  const markAllAsRead = useMutation(
    api.notifications.markAllAsRead
  );

  const [isOpen, setIsOpen] = useState(false);

  const [isMarkingAll, setIsMarkingAll] =
    useState(false);

  const [error, setError] = useState<
    string | null
  >(null);

  const containerRef =
    useRef<HTMLDivElement>(null);

  const buttonRef =
    useRef<HTMLButtonElement>(null);

  // Refresh relative timestamps every minute.
  const [clock, setClock] = useState<number | null>(null);

  useEffect(() => {
    setClock(Date.now());
    const timer = window.setInterval(() => {
      setClock(Date.now());
    }, 60_000);

    return () => window.clearInterval(timer);
  }, []);

  // ================================================
  // Close dropdown when clicking outside
  // ================================================

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(
      event: MouseEvent
    ) {
      if (
        containerRef.current &&
        !containerRef.current.contains(
          event.target as Node
        )
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen]);

  // ================================================
  // Open individual notification
  // ================================================

  async function handleNotificationClick(
    notificationId: Id<"notifications">,
    type: NotificationType,
    isRead: boolean
  ) {
    try {
      setError(null);

      if (!isRead) {
        await markAsRead({
          notificationId,
        });
      }

      if (onNavigate) {
        onNavigate(
          type === "loan.requested"
            ? "incoming"
            : "requests"
        );

        setIsOpen(false);
      }
    } catch {
      setError(
        "Unable to update notification. Please try again."
      );
    }
  }

  // ================================================
  // Mark all notifications as read
  // ================================================

  async function handleMarkAllAsRead() {
    if (isMarkingAll) return;

    setIsMarkingAll(true);
    setError(null);

    try {
      let hasMore = true;

      // Process bounded batches to avoid oversized
      // database transactions.
      for (
        let batch = 0;
        batch < 20 && hasMore;
        batch++
      ) {
        const result = await markAllAsRead();

        hasMore = result.hasMore;
      }
      if (hasMore) setError("More unread notifications remain. Select Mark all as read again.");
    } catch {
      setError(
        "Unable to mark all notifications as read."
      );
    } finally {
      setIsMarkingAll(false);
    }
  }

  const count = unreadCount ?? 0;

  return (
    <div
      ref={containerRef}
      className="relative"
    >
      {/* Notification bell button */}

      <button
        ref={buttonRef}
        type="button"
        aria-label={`Notifications, ${
          count >= 100 ? "99+" : count
        } unread`}
        aria-expanded={isOpen}
        aria-controls="lendloop-notification-panel"
        onClick={() => {
          setError(null);
          setIsOpen((value) => !value);
        }}
        className="
          relative flex h-10 w-10
          items-center justify-center
          rounded-full border border-[#E8E5DC]
          bg-white text-gray-600
          transition hover:bg-gray-100
          focus-visible:outline-2
          focus-visible:outline-[#D6A300]
        "
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {count > 0 && (
          <span
            className="
              absolute -right-1 -top-1
              flex min-h-5 min-w-5
              items-center justify-center
              rounded-full bg-[#171717]
              px-1 text-[10px]
              font-bold text-white
              ring-2 ring-white
            "
            aria-hidden="true"
          >
            {count >= 100 ? "99+" : count}
          </span>
        )}
      </button>

      {/* Notification dropdown */}

      {isOpen && (
        <section
          id="lendloop-notification-panel"
          aria-label="Notifications"
          className="
            fixed left-3 right-3 top-[76px] z-50 sm:absolute sm:left-auto sm:right-0 sm:top-full
            mt-3 sm:w-[400px]
            sm:max-w-[calc(100vw_-_24px)]
            overflow-hidden rounded-[24px]
            border border-[#E8E5DC]
            bg-white shadow-xl
          "
        >
          {/* Header */}

          <div
            className="
              flex items-center justify-between
              border-b border-[#F0EDE5] p-4
            "
          >
            <div>
              <h2
                className="
                  text-base font-semibold
                  text-gray-900
                "
              >
                Notifications
              </h2>

              <p className="text-xs text-gray-500">
                {count === 0
                  ? "You're all caught up"
                  : `${
                      count >= 100 ? "99+" : count
                    } unread`}
              </p>
            </div>

            {count > 0 && (
              <button
                type="button"
                disabled={isMarkingAll}
                onClick={handleMarkAllAsRead}
                className="
                  text-xs font-medium
                  text-neutral-900
                  hover:text-amber-800
                  disabled:opacity-50
                "
              >
                {isMarkingAll
                  ? "Updating..."
                  : "Mark all as read"}
              </button>
            )}
          </div>

          {/* Error message */}

          {error && (
            <div
              role="alert"
              className="
                mx-3 mt-3 rounded-lg
                bg-red-50 p-3 text-xs
                text-red-700
              "
            >
              {error}
            </div>
          )}

          {/* Notification list */}

          <div
            className="
              max-h-[min(420px,55dvh)] overflow-y-auto overscroll-contain
            "
          >
            {notifications === undefined ? (
              <div
                className="
                  p-8 text-center text-sm
                  text-gray-500
                "
              >
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div
                className="
                  px-6 py-10 text-center
                "
              >
                <div className="text-3xl text-neutral-500">
                  ♡
                </div>

                <p
                  className="
                    mt-3 text-sm font-medium
                    text-gray-800
                  "
                >
                  No notifications yet
                </p>

                <p
                  className="
                    mt-1 text-xs
                    text-gray-500
                  "
                >
                  Borrowing updates will appear here.
                </p>
              </div>
            ) : (
              notifications.map((notification) => {
                const style =
                  notificationStyles[
                    notification.type
                  ];

                return (
                  <button
                    key={notification._id}
                    type="button"
                    onClick={() =>
                      handleNotificationClick(
                        notification._id,
                        notification.type,
                        notification.isRead
                      )
                    }
                    className={`
                      flex w-full items-start gap-3
                      border-b border-[#F0EDE5]
                      px-4 py-4 text-left
                      transition hover:bg-[#FAF9F6]
                      ${
                        notification.isRead
                          ? "bg-white"
                          : "bg-[#FFF9E8]"
                      }
                    `}
                  >
                    {/* Notification icon */}

                    <span
                      className={`
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-full text-xl
                        font-semibold
                        ${style.color}
                      `}
                      aria-hidden="true"
                    >
                      {style.icon}
                    </span>

                    {/* Notification text */}

                    <div className="min-w-0 flex-1">
                      <p
                        className="
                          text-sm font-semibold
                          text-gray-900
                        "
                      >
                        {style.title}
                      </p>

                      <p
                        className="
                          mt-1 break-words text-xs
                          leading-relaxed text-gray-600
                        "
                      >
                        {notification.message}
                      </p>

                      <p
                        className="
                          mt-2 text-[11px]
                          text-neutral-500
                        "
                      >
                        {formatTime(
                          notification.sentAt ??
                            notification.createdAt, clock
                        )}
                      </p>
                    </div>

                    {/* Unread indicator */}

                    {!notification.isRead && (
                      <span
                        aria-label="Unread"
                        className="
                          mt-2 h-2 w-2 shrink-0
                          rounded-full bg-[#D6A300]
                        "
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}

          <div
            className="
              border-t border-[#F0EDE5]
              bg-[#FAF9F6] px-4 py-3
              text-center text-[11px]
              text-gray-500
            "
          >
            Showing up to 50 recent notifications
          </div>
        </section>
      )}
    </div>
  );
}
