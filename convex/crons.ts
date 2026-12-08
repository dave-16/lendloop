import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Process pending automation events and recover
// interrupted deliveries every minute.
crons.interval(
  "deliver pending automation events",
  { minutes: 1 },
  internal.automationWorker.deliverPendingEvents,
  {}
);

export default crons;