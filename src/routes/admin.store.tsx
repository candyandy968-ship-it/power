import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/admin/AdminShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { storeInfo } from "@/lib/store-config";

export const Route = createFileRoute("/admin/store")({
  head: () => ({
    meta: [
      { title: "Store Settings — PINDI CRUST Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StorePage,
});

function StorePage() {
  return (
    <AdminPage
      title="Store Settings"
      subtitle="Storefront information and fulfillment settings."
    >
      <Alert>
        <AlertTitle>Shared store settings are unavailable</AlertTitle>
        <AlertDescription>
          Branch hours, fulfillment rules and delivery fees can only be edited
          once shared settings are connected.
        </AlertDescription>
      </Alert>

      <Card className="mt-4 max-w-2xl">
        <CardHeader>
          <CardTitle className="font-display">Storefront defaults</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Address</dt>
              <dd className="mt-1 font-semibold">{storeInfo.address}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Hours</dt>
              <dd className="mt-1 font-semibold">{storeInfo.hours}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">
                Displayed delivery radius
              </dt>
              <dd className="mt-1 font-semibold">{storeInfo.deliveryRadius}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </AdminPage>
  );
}
