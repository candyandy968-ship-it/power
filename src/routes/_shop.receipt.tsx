import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/Primitives";
import { Receipt } from "@/components/shared/Receipt";
import { trackOrder } from "@/lib/api";
import { useAuth } from "@/store/auth";

type ReceiptSearch = { orderId?: string };

export const Route = createFileRoute("/_shop/receipt")({
  validateSearch: (search: Record<string, unknown>): ReceiptSearch =>
    typeof search["orderId"] === "string" && search["orderId"].trim()
      ? { orderId: search["orderId"].trim().toUpperCase() }
      : {},
  head: () => ({
    meta: [
      { title: "Receipt — PINDI CRUST" },
      { name: "description", content: "Your order receipt from PINDI CRUST." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReceiptPage,
});

function ReceiptPage() {
  const { orderId } = Route.useSearch();

  const userId = useAuth((state) => state.userId);
  const role = useAuth((state) => state.role);
  const authLoading = useAuth((state) => state.isLoading);
  const profileUnavailable = useAuth((state) => state.profileUnavailable);
  const {
    data: order,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["receipt", userId, role, orderId],
    queryFn: () => (orderId ? trackOrder(orderId) : null),
    enabled: !!userId && !!orderId && !authLoading,
    retry: false,
  });

  if (authLoading || isLoading) {
    return (
      <div
        className="mx-auto max-w-xs px-4 py-10"
        role="status"
        aria-label="Loading receipt"
      >
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (profileUnavailable || isError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          icon={<ReceiptText className="size-7" />}
          title="Receipt service unavailable"
          description="We couldn’t load your receipt. Try again."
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
    );
  }

  if (!orderId || !order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          icon={<ReceiptText className="size-7" />}
          title="Receipt not available"
          description={
            userId
              ? "This receipt could not be found for your account."
              : "Sign in to the account you ordered with to view this receipt. Guests can look up order status from tracking."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {userId ? (
                <Button asChild variant="hero">
                  <Link to="/orders">My orders</Link>
                </Button>
              ) : (
                <Button asChild variant="hero">
                  <Link to="/login">Sign in</Link>
                </Button>
              )}
              <Button asChild variant="outline">
                <Link to="/track" search={orderId ? { orderId } : {}}>
                  Track order
                </Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <Receipt
      order={{
        ...order,
        placedAt: new Date(order.placedAtIso).toLocaleString("en-PK", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Karachi",
        }),
        type: order.source === "pos" ? "pickup" : "delivery",
      }}
    />
  );
}
