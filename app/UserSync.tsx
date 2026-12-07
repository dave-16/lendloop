"use client";

import { useEffect, useState } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function UserSync() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const storeUser = useMutation(api.users.store);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    let active = true;

    storeUser()
      .then(() => {
        if (active) setError(false);
      })
      .catch((err) => {
        console.error("User synchronization failed", err);
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, isLoading, storeUser]);

  if (!isAuthenticated || !error) return null;

  return (
    <div role="alert" className="p-3 text-sm text-red-500">
      Unable to initialize your account. Please refresh and try again.
    </div>
  );
}