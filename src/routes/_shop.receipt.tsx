import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/Primitives";
import { Receipt, type ReceiptProps } from "@/components/shared/Receipt";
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
  const { userId, role, isLoading, profileUnavailable } = useAuth();

  if (isLoading) {
    return (
      <p className="p-6 text-center" role="status">
        Loading receipt…
      </p>
    );
  }
  if (profileUnavailable) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          icon={<ReceiptText className="size-7" />}
          title="Receipt service unavailable"
          description="Your account profile could not be loaded."
          action={
            <Button variant="outline" onClick={() => window.location.reload()}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ReceiptLookup
      key={`${userId ?? "guest"}:${role}:${orderId ?? ""}`}
      userId={userId}
      role={role}
      orderId={orderId}
    />
  );
}

function ReceiptLookup({
  userId,
  role,
  orderId,
}: {
  userId: string | null;
  role: string;
  orderId: string | undefined;
}) {
  const [phone, setPhone] = useState("");
  const [guestProof, setGuestProof] = useState<{
    phone: string;
    attempt: string;
  }>();
  const {
    data: receipt,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["receipt", userId, role, orderId, guestProof?.attempt],
    queryFn: async (): Promise<ReceiptProps["order"] | null> => {
      if (!orderId) return null;
      const order = await trackOrder(
        orderId,
        userId ? undefined : guestProof?.phone,
      );
      if (!order) return null;
      return {
        id: order.id,
        items: order.items.map(({ name, qty, price }) => ({
          name,
          qty,
          price,
        })),
        total: order.total,
        payment: order.payment,
        placedAt: new Date(order.placedAtIso).toLocaleString("en-PK", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Karachi",
        }),
        type: order.source === "pos" ? "pickup" : "delivery",
        ...(order.subtotal === undefined ? {} : { subtotal: order.subtotal }),
        ...(order.discount === undefined ? {} : { discount: order.discount }),
        ...(order.deliveryFee === undefined
          ? {}
          : { deliveryFee: order.deliveryFee }),
        ...(order.tax === undefined ? {} : { tax: order.tax }),
        ...(userId
          ? {
              customer: order.customer,
              phone: order.phone,
              address: order.address,
            }
          : {
              customer: "",
              phone: "",
              address: "",
            }),
      };
    },
    enabled: !!orderId && (!!userId || !!guestProof),
    gcTime: userId ? 300_000 : 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  if (isLoading)
    return (
      <p className="p-6 text-center" role="status">
        Loading receipt…
      </p>
    );

  if (receipt && !isError)
    return <Receipt order={receipt} showCustomer={!!userId} />;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <EmptyState
        icon={<ReceiptText className="size-7" />}
        title={
          isError
            ? "Receipt service unavailable"
            : !userId && orderId
              ? "Look up your receipt"
              : "Receipt not available"
        }
        description={
          isError
            ? "We couldn’t load your receipt. Try again."
            : !userId && orderId
              ? guestProof
                ? "We couldn’t find a receipt for those details. Check the phone number and order number."
                : `Enter the phone number used for order ${orderId}.`
              : "Track an order or sign in to view receipts from your account."
        }
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {userId && isError ? (
              <Button variant="outline" onClick={() => refetch()}>
                Retry
              </Button>
            ) : userId ? (
              <Button asChild variant="hero">
                <Link to="/orders">My orders</Link>
              </Button>
            ) : !orderId ? (
              <Button asChild variant="hero">
                <Link to="/login">Sign in</Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link to="/track" search={orderId ? { orderId } : {}}>
                Track order
              </Link>
            </Button>
          </div>
        }
      />

      {!userId && orderId && (
        <form
          method="post"
          className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!phone.trim()) return;
            setGuestProof({
              phone: phone.trim(),
              attempt: crypto.randomUUID(),
            });
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="receipt-phone">Phone number</Label>
            <Input
              id="receipt-phone"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
          <Button variant="hero" type="submit">
            View receipt
          </Button>
        </form>
      )}
    </div>
  );
}
