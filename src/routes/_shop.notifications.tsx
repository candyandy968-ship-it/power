import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  Bell,
  BellRing,
  CheckCheck,
  Gift,
  Megaphone,
  Star,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/shared/Primitives";
import { fetchNotifications, markAllNotificationsRead } from "@/lib/api";
import { useAuth } from "@/store/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_shop/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — PINDI CRUST" },
      {
        name: "description",
        content:
          "Stay up to date with order status, exclusive offers and news from PINDI CRUST.",
      },
      { property: "og:title", content: "Notifications — PINDI CRUST" },
      {
        property: "og:description",
        content: "Your latest PINDI CRUST alerts and updates.",
      },
    ],
  }),
  component: NotificationsPage,
});

const iconMap = { order: Truck, promo: Gift, review: Star, news: Megaphone };

function NotificationsPage() {
  const { userId, isLoading: authLoading, profileUnavailable } = useAuth();
  const {
    data: items = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: fetchNotifications,
    enabled: !!userId && !authLoading,
  });

  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      if (useAuth.getState().userId !== userId) return;
      const result = await refetch();
      if (result.isError && useAuth.getState().userId === userId) {
        toast.error(
          "Couldn’t confirm read status. Refresh your notifications to try again.",
        );
      }
    },
    onError: () => {
      if (useAuth.getState().userId === userId)
        toast.error("Couldn’t mark notifications as read. Try again.");
    },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader
        title="Notifications"
        subtitle="Order updates, offers and news, all in one place."
        action={
          !!userId &&
          !isError &&
          items.some((n) => n.unread) && (
            <Button
              size="sm"
              variant="soft"
              disabled={markAll.isPending}
              onClick={() => markAll.mutate()}
            >
              <CheckCheck className="size-4" /> Mark all read
            </Button>
          )
        }
      />

      {authLoading || isLoading ? (
        <p
          className="mt-10 text-center text-sm text-muted-foreground"
          role="status"
        >
          Loading notifications…
        </p>
      ) : profileUnavailable || isError ? (
        <div className="mt-10">
          <EmptyState
            icon={<Bell className="size-7" />}
            title="Notifications unavailable"
            description="Your notifications could not be loaded."
            action={
              <Button
                variant="outline"
                onClick={() =>
                  profileUnavailable ? window.location.reload() : refetch()
                }
              >
                Retry
              </Button>
            }
          />
        </div>
      ) : !userId ? (
        <div className="mt-10">
          <EmptyState
            icon={<Bell className="size-7" />}
            title="Sign in for notifications"
            description="Create an account or sign in to get order updates, offers and news."
            action={
              <Button asChild variant="hero">
                <Link to="/login">Sign in</Link>
              </Button>
            }
          />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<Bell className="size-7" />}
            title="You're all caught up"
            description="New notifications will appear here."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {items.map((n, i) => {
            const Icon = iconMap[n.type] ?? BellRing;
            return (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-soft",
                  n.unread && "border-primary/30",
                )}
              >
                <span className="bg-primary-soft grid size-10 shrink-0 place-items-center rounded-xl text-primary">
                  <Icon className="size-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-bold">{n.title}</p>
                    {n.unread && (
                      <span
                        className="mt-1 size-2 shrink-0 rounded-full bg-primary"
                        aria-label="Unread"
                      />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-pretty text-muted-foreground">
                    {n.body}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {n.time}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
