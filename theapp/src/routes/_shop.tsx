import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SiteHeader } from "@/components/customer/SiteHeader";
import { SiteFooter } from "@/components/customer/SiteFooter";
import { WhatsAppFab } from "@/components/customer/WhatsAppFab";
import { InstallPrompt } from "@/components/customer/InstallPrompt";
import { MobileTabBar } from "@/components/customer/MobileTabBar";

export const Route = createFileRoute("/_shop")({
  component: ShopLayout,
});

function ShopLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1 pb-20 sm:pb-0">
        <Outlet />
      </main>
      <SiteFooter />
      <WhatsAppFab />
      <InstallPrompt />
      <MobileTabBar />
    </div>
  );
}
