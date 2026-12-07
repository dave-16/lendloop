"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import CreateToolForm from "./CreateToolForm";
import MyListings from "./MyListings";

export default function AuthenticatedDashboard() {
  const { isAuthenticated, isLoading } = useConvexAuth();

  const user = useQuery(
    api.users.current,
    isAuthenticated ? {} : "skip"
  );

  if (isLoading) {
    return <p className="mt-4">Checking authentication...</p>;
  }

  if (!isAuthenticated) {
    return null;
  }

  if (user === undefined) {
    return <p className="mt-4">Loading your account...</p>;
  }

  if (user === null) {
    return <p className="mt-4">Initializing your account...</p>;
  }

  return (
    <section className="mt-8">
      <h2 className="text-2xl font-semibold">
        Welcome, {user.name}
      </h2>

      <p className="mt-1 text-sm text-gray-400">
        Manage your tools and borrowing requests.
      </p>

      <CreateToolForm />

      <MyListings />
    </section>
  );
}