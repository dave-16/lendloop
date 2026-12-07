import {
  SignInButton,
  Show,
  UserButton,
} from "@clerk/nextjs";

import { Suspense } from "react";
import PublicToolList from "./PublicToolList";
import AuthenticatedDashboard from "./AuthenticatedDashboard";

export default function Home() {
  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold">
        LendLoop
      </h1>

      <p>Borrow what you need. Lend what you don't.</p>

      <Suspense>
        <Show when="signed-out">
          <SignInButton>
            <button className="mt-4 rounded bg-white px-4 py-2 text-black">
              Sign in to lend or borrow
            </button>
          </SignInButton>

          <h2 className="mt-8 text-xl font-semibold">
            Available tools
          </h2>

          <PublicToolList />
        </Show>

        <Show when="signed-in">
          <div className="mt-4">
            <UserButton />
          </div>

          <AuthenticatedDashboard />
        </Show>
      </Suspense>
    </main>
  );
}