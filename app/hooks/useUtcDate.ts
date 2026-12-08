"use client";

import { useEffect, useState } from "react";

function getUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function useUtcDate(): string {
  const [utcDate, setUtcDate] = useState(getUtcDate);

  useEffect(() => {
    function refreshDate() {
      const currentDate = getUtcDate();

      setUtcDate((previousDate) =>
        previousDate === currentDate
          ? previousDate
          : currentDate
      );
    }

    // Check for date changes every 30 seconds.
    const interval = window.setInterval(
      refreshDate,
      30_000
    );

    // Refresh when the user returns to the application.
    window.addEventListener("focus", refreshDate);

    document.addEventListener(
      "visibilitychange",
      refreshDate
    );

    refreshDate();

    // Clean up when the component is unmounted.
    return () => {
      window.clearInterval(interval);

      window.removeEventListener(
        "focus",
        refreshDate
      );

      document.removeEventListener(
        "visibilitychange",
        refreshDate
      );
    };
  }, []);

  return utcDate;
}