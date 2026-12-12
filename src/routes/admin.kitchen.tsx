import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { UtensilsCrossed } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/shared/Primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { errorMessage, subscribeToOrders } from "@/lib/api";
import {
  advanceKitchenOrder,
  fetchKitchenQueue,
  type KitchenOrder,
} from "@/lib/operations-api";
import { useAuth } from "@/store/auth";

export const Route = createFileRoute("/admin/kitchen")({
  head: () => ({
    meta: [
      { title: "Kitchen — PINDI CRUST Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: KitchenPage,
});

const stages = [
  { status: "pending", title: "Pending", action: "Start preparing" },
  { status: "preparing", title: "Preparing", action: "Start baking" },
  { status: "baking", title: "Baking", action: "Finish baking" },
] as const;

const orderTime = new Intl.DateTimeFormat("en-PK", {
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

function KitchenPage() {
  const userId = useAuth((state) => state.userId);
  const role = useAuth((state) => state.role);
  const queryClient = useQueryClient();
  const queryKey = ["kitchen", userId, role] as const;
  const {
    data: queue = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: fetchKitchenQueue,
    refetchInterval: 15_000,
    retry: false,
  });

  useEffect(
    () =>
      subscribeToOrders(() => {
        void queryClient.invalidateQueries({
          queryKey: ["kitchen", userId, role],
        });
      }),
    [queryClient, userId, role],
  );

  const isCurrentSession = () => {
    const current = useAuth.getState();
    return current.userId === userId && current.role === role;
  };

  const advance = useMutation({
    mutationFn: (ticket: KitchenOrder) =>
      advanceKitchenOrder(ticket.order_number, ticket.status),
    onSuccess: (status, ticket) => {
      if (!isCurrentSession()) return;
      queryClient.setQueryData<KitchenOrder[]>(queryKey, (current) =>
        current?.flatMap((row) => {
          if (
            row.order_number !== ticket.order_number ||
            row.status !== ticket.status
          )
            return [row];
          return status === "preparing" || status === "baking"
            ? [{ ...row, status }]
            : [];
        }),
      );
      const updatedStage =
        stages.find((stage) => stage.status === status)?.title ??
        (status === "delivered" ? "Delivered" : "Out for delivery");
      toast.success(`${ticket.order_number} · ${updatedStage}`);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => {
      if (isCurrentSession())
        toast.error(
          errorMessage(error, "Couldn’t advance this order. Try again."),
        );
    },
    onSettled: () => {
      if (isCurrentSession()) void queryClient.invalidateQueries({ queryKey });
    },
  });

  return (
    <AdminPage
      title="Kitchen"
      subtitle="Prep and baking queue for online and point-of-sale orders."
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          Refresh queue
        </Button>
      }
    >
      {isLoading ? (
        <p className="text-sm text-muted-foreground" role="status">
          Loading kitchen queue…
        </p>
      ) : isError ? (
        <EmptyState
          icon={<UtensilsCrossed className="size-7" />}
          title="Kitchen queue unavailable"
          description="Orders could not be loaded. Try refreshing the queue."
          action={
            <Button variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          }
        />
      ) : queue.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed className="size-7" />}
          title="No orders in the kitchen"
          description="Newly placed orders appear here."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {stages.map((stage) => {
            const tickets = queue.filter(
              (ticket) => ticket.status === stage.status,
            );
            return (
              <section
                key={stage.status}
                aria-labelledby={`kitchen-${stage.status}`}
                className="min-w-0 rounded-2xl border border-border bg-muted/40 p-3 sm:p-4"
              >
                <h2
                  id={`kitchen-${stage.status}`}
                  className="font-display text-lg font-bold"
                >
                  {stage.title}{" "}
                  <span className="text-sm text-muted-foreground">
                    ({tickets.length})
                  </span>
                </h2>
                {tickets.length ? (
                  <ul className="mt-3 space-y-3">
                    {tickets.map((ticket) => {
                      const placedAt = new Date(ticket.placed_at);
                      const action =
                        stage.status === "baking" && ticket.source === "online"
                          ? "Send out for delivery"
                          : stage.action;
                      return (
                        <li
                          key={ticket.order_number}
                          className="rounded-xl border border-border bg-card p-3 shadow-soft"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold">
                              {ticket.order_number}
                            </p>
                            <Badge variant="outline">
                              {ticket.source === "online" ? "Online" : "POS"}
                            </Badge>
                          </div>
                          {!Number.isNaN(placedAt.valueOf()) && (
                            <time
                              dateTime={ticket.placed_at}
                              className="mt-1 block text-xs text-muted-foreground"
                            >
                              Ordered at {orderTime.format(placedAt)}
                            </time>
                          )}
                          <ul className="mt-3 space-y-2 text-sm">
                            {ticket.items.map((item, index) => (
                              <li key={index}>
                                <span className="font-semibold">
                                  {item.qty} × {item.name}
                                </span>
                                {item.add_ons.length > 0 && (
                                  <p className="text-xs text-muted-foreground">
                                    {item.add_ons.join(", ")}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                          <Button
                            className="mt-4 w-full"
                            size="sm"
                            disabled={advance.isPending}
                            aria-label={`${action} for ${ticket.order_number}`}
                            onClick={() => advance.mutate(ticket)}
                          >
                            {advance.isPending &&
                            advance.variables?.order_number ===
                              ticket.order_number
                              ? "Updating…"
                              : action}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No orders at this stage.
                  </p>
                )}
              </section>
            );
          })}
        </div>
      )}
    </AdminPage>
  );
}
