import { Link } from "@tanstack/react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { storeInfo } from "@/lib/store-config";

const explore = [
  { to: "/menu", label: "Menu" },
  { to: "/categories", label: "Categories" },
  { to: "/favorites", label: "Favorites" },
  { to: "/track", label: "Track Order" },
] as const;

const support = [
  { to: "/contact", label: "Contact Us" },
  { to: "/about", label: "About Us" },
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms & Conditions" },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-surface-container">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground text-pretty">
            Artisanal excellence in every slice. We believe in the magic of
            slow-fermented dough and fiercely local ingredients.
          </p>
        </div>

        <FooterCol title="Explore" links={explore} />
        <FooterCol title="Support" links={support} />

        <div>
          <h3 className="font-display text-base font-bold">Contact</h3>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />{" "}
              {storeInfo.address}
            </li>
            <li className="flex items-center gap-2">
              <Phone
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <a href={`tel:${storeInfo.phone}`} className="hover:text-primary">
                {storeInfo.phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <a
                href={`mailto:${storeInfo.email}`}
                className="min-w-0 wrap-anywhere hover:text-primary"
              >
                {storeInfo.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>© 2026 PINDI CRUST · Artisanal Excellence</p>
          <p>{storeInfo.hours}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: readonly { to: string; label: string }[];
}) {
  return (
    <div>
      <h3 className="text-[11px] font-bold tracking-[0.18em] text-primary uppercase">
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.to}>
            <Link
              to={l.to}
              className="text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
