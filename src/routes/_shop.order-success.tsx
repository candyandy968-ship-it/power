import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Truck, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PlacedOrder } from "@/lib/api";
import { formatPKR } from "@/lib/format";
import { useAuth } from "@/store/auth";

type OrderSuccessSearch = { orderId?: string };

export const Route = createFileRoute("/_shop/order-success")({
  validateSearch: (search: Record<string, unknown>): OrderSuccessSearch =>
    typeof search["orderId"] === "string" ? { orderId: search["orderId"] } : {},
  head: () => ({
    meta: [
      { title: "Order Confirmation — PINDI CRUST" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderSuccessPage,
});

function OrderSuccessPage() {
  const { orderId } = Route.useSearch();
  const queryClient = useQueryClient();
  const userId = useAuth((state) => state.userId);
  const authLoading = useAuth((state) => state.isLoading);
  const placement = queryClient.getQueryData<PlacedOrder>([
    "order-placement",
    userId,
  ]);

  if (authLoading)
    return (
      <p className="p-6 text-center" role="status">
        Loading confirmation…
      </p>
    );

  const confirmed = placement && placement.orderNumber === orderId;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:py-24">
      {confirmed ? (
        <>
          <div className="bg-primary-soft grid size-24 place-items-center rounded-full text-primary">
            <CheckCircle2
              className="size-12"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </div>
          <h1 className="font-display mt-6 text-3xl leading-tight font-bold text-balance sm:text-4xl">
            Order Placed Successfully!
          </h1>
          <dl className="mt-8 w-full space-y-2 rounded-2xl border border-border/70 bg-card p-5 text-left text-sm shadow-soft">
            <div className="flex flex-wrap justify-between gap-2 font-semibold">
              <dt>Order number</dt>
              <dd>{placement.orderNumber}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Subtotal</dt>
              <dd>{formatPKR(placement.subtotal)}</dd>
            </div>
            {placement.discount > 0 && (
              <div className="flex justify-between gap-2">
                <dt>Discount</dt>
                <dd>−{formatPKR(placement.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <dt>Delivery fee</dt>
              <dd>{formatPKR(placement.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Tax</dt>
              <dd>{formatPKR(placement.tax)}</dd>
            </div>
            <div className="flex justify-between gap-2 border-t border-border pt-2 font-bold">
              <dt>Order total</dt>
              <dd>{formatPKR(placement.total)}</dd>
            </div>
          </dl>
        </>
      ) : (
        <>
          <h1 className="font-display text-2xl font-bold">
            Order confirmation unavailable
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            If you already placed an order, use your order number to check its
            status.
          </p>
        </>
      )}

      <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
        <Button asChild size="lg" variant="hero">
          <Link to="/track" search={orderId ? { orderId } : {}}>
            <Truck /> Track Order
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/menu" search={{ category: undefined, sort: "popularity" }}>
            <UtensilsCrossed /> Back to Menu
          </Link>
        </Button>
      </div>
    </div>
  );
}
