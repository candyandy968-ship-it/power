import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminPage } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { storefrontSettingsKey } from "@/hooks/use-storefront-settings";
import { errorMessage } from "@/lib/api";
import {
  fetchStoreSettings,
  publishStoreSettings,
  type StoreSettings,
} from "@/lib/settings-api";
import { useAuth } from "@/store/auth";

export const Route = createFileRoute("/admin/store")({
  head: () => ({
    meta: [
      { title: "Store Settings — PINDI CRUST Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StorePage,
});

const paymentMethods = [
  { id: "cod", label: "Cash" },
  { id: "easypaisa", label: "EasyPaisa" },
  { id: "jazzcash", label: "JazzCash" },
] as const;

function StorePage() {
  const userId = useAuth((state) => state.userId);
  const role = useAuth((state) => state.role);
  const queryKey = ["store-settings", userId, role] as const;
  const queryClient = useQueryClient();
  const [published, setPublished] = useState(false);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: fetchStoreSettings,
    refetchOnWindowFocus: false,
  });

  const publish = useMutation({
    mutationFn: publishStoreSettings,
    onSuccess: (saved) => {
      const current = useAuth.getState();
      if (current.userId !== userId || current.role !== role) return;
      queryClient.setQueryData(queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: storefrontSettingsKey });
      setPublished(true);
    },
  });

  return (
    <AdminPage
      title="Store Settings"
      subtitle="Control ordering availability, payment options and online charges."
    >
      {isLoading ? (
        <p role="status">Loading store settings…</p>
      ) : !data ? (
        <div>
          <p role="alert">Store settings are unavailable.</p>
          <Button className="mt-3" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          {published && (
            <p className="mb-4 text-sm text-success" role="status">
              Store settings published.
            </p>
          )}
          {isError && (
            <p className="mb-4 text-sm text-destructive" role="alert">
              The current revision couldn’t be refreshed.
            </p>
          )}
          <StoreSettingsForm
            key={data.revision}
            initial={data}
            saving={publish.isPending}
            error={
              publish.isError
                ? errorMessage(
                    publish.error,
                    "Store settings couldn’t be published.",
                  )
                : null
            }
            onPublish={(draft) => {
              setPublished(false);
              publish.mutate(draft);
            }}
            reload={() => {
              publish.reset();
              setPublished(false);
              void refetch();
            }}
          />
        </>
      )}
    </AdminPage>
  );
}

function StoreSettingsForm({
  initial,
  saving,
  error,
  onPublish,
  reload,
}: {
  initial: StoreSettings;
  saving: boolean;
  error: string | null;
  onPublish: (settings: StoreSettings) => void;
  reload: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [fee, setFee] = useState(String(initial.delivery_fee));
  const [tax, setTax] = useState(
    String(Number((initial.tax_rate * 100).toFixed(4))),
  );
  const [validationError, setValidationError] = useState("");

  function changeMethod(
    channel: "online_methods" | "pos_methods",
    id: StoreSettings["online_methods"][number],
    enabled: boolean,
  ) {
    setDraft((current) => ({
      ...current,
      [channel]: enabled
        ? [...current[channel], id]
        : current[channel].filter((method) => method !== id),
    }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const deliveryFee = Number(fee);
    const taxPercent = Number(tax);
    const hours = draft.hours_label.trim();
    if (
      !fee.trim() ||
      !Number.isFinite(deliveryFee) ||
      deliveryFee < 0 ||
      deliveryFee > 100000
    ) {
      setValidationError("Enter a delivery fee from PKR 0 to 100,000.");
      return;
    }
    if (
      !tax.trim() ||
      !Number.isFinite(taxPercent) ||
      taxPercent < 0 ||
      taxPercent > 100 ||
      !hours
    ) {
      setValidationError(
        "Enter business hours and a tax percentage between 0 and 100.",
      );
      return;
    }
    setValidationError("");
    onPublish({
      ...draft,
      hours_label: hours,
      delivery_fee: deliveryFee,
      tax_rate: taxPercent / 100,
    });
  }

  return (
    <form className="max-w-3xl space-y-4" onSubmit={submit}>
      <Card>
        <CardHeader>
          <CardTitle className="font-display">Ordering and payments</CardTitle>
        </CardHeader>
        <CardContent>
          <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
            {(
              [
                {
                  key: "online_open",
                  methods: "online_methods",
                  label: "Online orders",
                },
                {
                  key: "pos_open",
                  methods: "pos_methods",
                  label: "Point of sale",
                },
              ] as const
            ).map((channel) => (
              <div
                key={channel.key}
                className="rounded-xl border border-border p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={channel.key}>{channel.label}</Label>
                  <Switch
                    id={channel.key}
                    checked={draft[channel.key]}
                    disabled={saving}
                    onCheckedChange={(open) =>
                      setDraft({ ...draft, [channel.key]: open })
                    }
                  />
                </div>
                <fieldset className="mt-4 space-y-3">
                  <legend className="mb-2 text-xs text-muted-foreground">
                    {channel.label} payment methods
                  </legend>
                  {paymentMethods.map((method) => (
                    <Label
                      key={method.id}
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <Checkbox
                        checked={draft[channel.methods].includes(method.id)}
                        disabled={saving}
                        onCheckedChange={(checked) =>
                          changeMethod(
                            channel.methods,
                            method.id,
                            checked === true,
                          )
                        }
                      />
                      {method.label}
                    </Label>
                  ))}
                </fieldset>
              </div>
            ))}
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display">
            Online charges and display hours
          </CardTitle>
        </CardHeader>
        <CardContent>
          <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="delivery-fee">Delivery fee (PKR)</Label>
              <Input
                id="delivery-fee"
                type="number"
                min="0"
                max="100000"
                step="0.01"
                required
                value={fee}
                onChange={(event) => setFee(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="tax-rate">Tax rate (%)</Label>
              <Input
                id="tax-rate"
                type="number"
                min="0"
                max="100"
                step="0.0001"
                required
                value={tax}
                onChange={(event) => setTax(event.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="hours-label">Storefront hours</Label>
              <Input
                id="hours-label"
                required
                maxLength={160}
                value={draft.hours_label}
                onChange={(event) =>
                  setDraft({ ...draft, hours_label: event.target.value })
                }
              />
            </div>
          </fieldset>
        </CardContent>
      </Card>

      {(validationError || error) && (
        <p className="text-sm text-destructive" role="alert">
          {validationError || error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="hero" disabled={saving}>
          {saving ? "Publishing…" : "Publish settings"}
        </Button>
        {error && (
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={reload}
          >
            Reload latest settings
          </Button>
        )}
      </div>
    </form>
  );
}
