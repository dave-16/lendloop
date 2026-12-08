"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

type Toast = {
  id: string;
  title: string;
  message: string;
  icon: string;
  color: string;
};

const TOAST_DURATION = 6000;

const notificationStyles = {
  "loan.requested": {
    title: "New borrowing request",
    icon: "↗",
    color: "bg-blue-600",
  },
  "loan.approved": {
    title: "Request approved",
    icon: "✓",
    color: "bg-green-600",
  },
  "loan.declined": {
    title: "Request declined",
    icon: "×",
    color: "bg-red-600",
  },
  "loan.returned": {
    title: "Tool returned",
    icon: "✓",
    color: "bg-emerald-600",
  },
  "loan.overdue": {
    title: "Overdue reminder",
    icon: "!",
    color: "bg-amber-600",
  },
};

export default function NotificationToasts() {
  const notifications = useQuery(
    api.notifications.listMine
  );

  const [toasts, setToasts] = useState<Toast[]>([]);

  const initialized = useRef(false);

  const seenNotifications = useRef(
    new Set<string>()
  );

  const timers = useRef(
    new Map<string, ReturnType<typeof setTimeout>>()
  );

  // Detect newly delivered notifications.
  useEffect(() => {
    if (notifications === undefined) {
      return;
    }

    // Do not display old notifications when
    // the user first opens the dashboard.
    if (!initialized.current) {
      for (const notification of notifications) {
        seenNotifications.current.add(
          notification._id
        );
      }

      initialized.current = true;
      return;
    }

    const newToasts: Toast[] = [];

    for (const notification of notifications) {
      if (
        seenNotifications.current.has(
          notification._id
        )
      ) {
        continue;
      }

      seenNotifications.current.add(
        notification._id
      );

      if (notification.isRead) {
        continue;
      }

      const style =
        notificationStyles[notification.type];

      newToasts.push({
        id: notification._id,
        title: style.title,
        message: notification.message,
        icon: style.icon,
        color: style.color,
      });
    }

    if (newToasts.length === 0) {
      return;
    }

    setToasts((current) =>
      [...newToasts, ...current].slice(0, 5)
    );

    // Automatically dismiss popup notifications.
    for (const toast of newToasts) {
      const timer = setTimeout(() => {
        setToasts((current) =>
          current.filter(
            (item) => item.id !== toast.id
          )
        );

        timers.current.delete(toast.id);
      }, TOAST_DURATION);

      timers.current.set(toast.id, timer);
    }
  }, [notifications]);

  // Clean up timers when the component unmounts.
  useEffect(() => {
    const activeTimers = timers.current;

    return () => {
      for (const timer of activeTimers.values()) {
        clearTimeout(timer);
      }

      activeTimers.clear();
    };
  }, []);

  function dismissToast(id: string) {
    const timer = timers.current.get(id);

    if (timer !== undefined) {
      clearTimeout(timer);
      timers.current.delete(id);
    }

    setToasts((current) =>
      current.filter((toast) => toast.id !== id)
    );
  }

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="
        pointer-events-none fixed
        bottom-5 right-5 z-[100]
        flex w-[380px]
        max-w-[calc(100vw-40px)]
        flex-col gap-3
      "
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="
            pointer-events-auto
            relative flex items-start gap-3
            rounded-xl border border-gray-200
            bg-white p-4 shadow-xl
          "
        >
          {/* Event icon */}

          <div
            className={`
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-full text-xl
              font-bold text-white
              ${toast.color}
            `}
            aria-hidden="true"
          >
            {toast.icon}
          </div>

          {/* Notification message */}

          <div className="min-w-0 flex-1">
            <h3
              className="
                text-sm font-semibold
                text-gray-900
              "
            >
              {toast.title}
            </h3>

            <p
              className="
                mt-1 break-words text-sm
                leading-relaxed text-gray-600
              "
            >
              {toast.message}
            </p>

            <p className="mt-2 text-xs text-gray-400">
              Just now
            </p>
          </div>

          {/* Dismiss button */}

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(toast.id)}
            className="
              rounded-md px-2 py-1
              text-lg leading-none text-gray-400
              transition hover:bg-gray-100
              hover:text-gray-800
            "
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}