import { createFileRoute } from "@tanstack/react-router";
import { Clock3, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/Primitives";
import { storeInfo, stores } from "@/lib/store-config";

export const Route = createFileRoute("/_shop/contact")({
  head: () => ({
    meta: [
      { title: "Contact Us — PINDI CRUST" },
      {
        name: "description",
        content:
          "Get in touch with PINDI CRUST — call, WhatsApp, email or visit one of our branches.",
      },
      { property: "og:title", content: "Contact Us — PINDI CRUST" },
      {
        property: "og:description",
        content: "Reach the PINDI CRUST team any time.",
      },
    ],
  }),
  component: ContactPage,
});

const channels = [
  {
    icon: Phone,
    label: "Call the store",
    value: storeInfo.phone,
    href: `tel:${storeInfo.phone}`,
  },
  {
    icon: MessageCircle,
    label: "Open WhatsApp",
    value: `+${storeInfo.whatsapp}`,
    href: `https://wa.me/${storeInfo.whatsapp}`,
  },
  {
    icon: Mail,
    label: "Open email app",
    value: storeInfo.email,
    href: `mailto:${storeInfo.email}`,
  },
] as const;

function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader
        title="Contact Us"
        subtitle="We'd love to hear from you — questions, feedback or catering requests."
      />

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {channels.map(({ icon: Icon, label, value, href }) => (
          <Button
            key={href}
            asChild
            variant="outline"
            className="h-auto min-w-0 justify-start gap-3 whitespace-normal rounded-2xl bg-card p-4 text-left shadow-soft"
          >
            <a href={href}>
              <Icon
                className="size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs wrap-anywhere text-muted-foreground">
                  {value}
                </span>
              </span>
            </a>
          </Button>
        ))}
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
          <Clock3 className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">Hours</p>
            <p className="text-xs text-muted-foreground">{storeInfo.hours}</p>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-xl font-bold">Our Branches</h2>
          <ul className="mt-4 space-y-3">
            {stores.map((s) => (
              <li
                key={s.id}
                className="flex gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-soft"
              >
                <span className="bg-primary-soft grid size-10 shrink-0 place-items-center rounded-xl text-primary">
                  <MapPin className="size-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{s.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {s.address}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 overflow-hidden rounded-3xl border border-border shadow-soft">
            <iframe
              title="Map of the Rawalpindi area"
              src="https://www.openstreetmap.org/export/embed.html?bbox=72.98%2C33.52%2C73.16%2C33.66&layer=mapnik"
              className="h-64 w-full"
              loading="lazy"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-bold">
            Contact the store directly
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Web messaging is unavailable. Use phone, WhatsApp or email for order
            questions, feedback or catering requests.
          </p>
        </div>
      </div>
    </div>
  );
}
