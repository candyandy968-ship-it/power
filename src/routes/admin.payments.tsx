import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/admin/AdminShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/admin/payments")({
  head: () => ({
    meta: [
      { title: "Payment Settings — PINDI CRUST Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PaymentsPage,
});

function PaymentsPage() {
  return (
    <AdminPage
      title="Payment Settings"
      subtitle="Payment methods shown in checkout and POS."
    >
      <Alert>
        <AlertTitle>Shared payment settings are unavailable</AlertTitle>
        <AlertDescription>
          Editing payment options, merchant details and checkout instructions
          requires a connected settings service.
        </AlertDescription>
      </Alert>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-display">Cash</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Customers can select cash on delivery. Staff can record cash in POS.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-display">
              EasyPaisa and JazzCash
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Checkout collects manual transaction references. Staff confirm
            wallet transfers separately and can record the payment method in
            POS.
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  );
}
