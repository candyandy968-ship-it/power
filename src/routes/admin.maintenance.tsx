import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/admin/AdminShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const Route = createFileRoute("/admin/maintenance")({
  head: () => ({
    meta: [
      { title: "Maintenance — PINDI CRUST Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MaintenancePage,
});

function MaintenancePage() {
  return (
    <AdminPage title="Maintenance">
      <Alert>
        <AlertTitle>Maintenance controls are unavailable</AlertTitle>
        <AlertDescription>
          Storefront availability requires a shared settings service.
        </AlertDescription>
      </Alert>
    </AdminPage>
  );
}
