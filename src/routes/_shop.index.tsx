import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowRight,
  Boxes,
  Beef,
  Croissant,
  CupSoda,
  IceCreamCone,
  MapPin,
  Phone,
  Pizza,
  Quote,
  Search,
  SlidersHorizontal,
  Star,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/shared/Primitives";
import { ProductCard } from "@/components/customer/ProductCard";
import { images } from "@/lib/images";
import { stores, storeInfo } from "@/lib/store-config";
import {
  fetchApprovedReviews,
  fetchCategories,
  fetchOffers,
  fetchProducts,
} from "@/lib/api";
import { useThemeStore } from "@/store/theme";

export const Route = createFileRoute("/_shop/")({
  head: () => ({
    meta: [
      { title: "PINDI CRUST — Artisanal Wood-Fired Pizza in Rawalpindi" },
      {
        name: "description",
        content:
          "Slow-fermented dough, wood-fired at 480°C. Order signature pizzas, burgers and dolci from Pindi Crust with live delivery tracking.",
      },
      {
        property: "og:title",
        content: "PINDI CRUST — Artisanal Crust, Pure Happiness",
      },
      {
        property: "og:description",
        content:
          "Premium wood-fired pizza delivered hot across Rawalpindi & Islamabad.",
      },
    ],
  }),
  component: HomePage,
});

const iconMap = { Pizza, Beef, Croissant, IceCreamCone, CupSoda, Boxes };

function HomePage() {
  const promotionsEnabled = useThemeStore((s) => s.promotionsEnabled);
  const {
    data: categories = [],
    isError: categoriesUnavailable,
    refetch: retryCategories,
  } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
  });
  const { data: offers = [] } = useQuery({
    queryKey: ["offers"],
    queryFn: fetchOffers,
  });
  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", "approved"],
    queryFn: fetchApprovedReviews,
  });
  const bestSellers = products.filter((p) => p.badges.includes("bestseller"));
  const recommended = products.filter((p) => p.recommended);
  const popular = products.filter((p) => p.popular);

  return (
    <div className="pb-4">
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src={images.heroOven}
          alt="Pizzaiolo drawing a wood-fired pizza from the brick oven"
          width={1600}
          height={1000}
          className="absolute inset-0 -z-10 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-charcoal/92 via-charcoal/70 to-charcoal/25" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl"
          >
            <Badge variant="gold" className="backdrop-blur-sm">
              <Star className="size-3 fill-current" /> Rated 4.9 by 3,200+
              crust-lovers
            </Badge>
            <h1 className="font-display mt-4 text-4xl leading-[1.05] font-bold text-cream text-balance sm:text-6xl">
              Artisanal Crust,
              <span className="block text-secondary">Pure Happiness</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-cream/80 text-pretty sm:text-base">
              Experience the alchemy of ancient flour, fiercely local
              ingredients and the roaring heat of our stone ovens — delivered in
              30 minutes.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="hero">
                <Link
                  to="/menu"
                  search={{ category: undefined, sort: "popularity" as const }}
                >
                  Order Now <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="glass">
                <Link to="/categories">View Categories</Link>
              </Button>
            </div>
            <dl className="mt-9 grid max-w-md grid-cols-3 gap-4">
              {[
                { k: "30 min", v: "Avg. delivery" },
                { k: "480°C", v: "Stone oven" },
                { k: "72 hr", v: "Fermented dough" },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="font-display text-xl font-bold text-secondary sm:text-2xl">
                    {s.k}
                  </dt>
                  <dd className="text-[11px] tracking-wide text-cream/65 uppercase">
                    {s.v}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </div>
      </section>

      {/* Search + filters */}
      <div className="relative z-10 mx-auto mt-6 max-w-5xl px-4 sm:px-6">
        <div className="glass-strong flex items-center gap-2 rounded-2xl p-2 shadow-lift">
          <Search className="ml-2 size-5 shrink-0 text-muted-foreground" />
          <input
            placeholder="Search for your favourite pizza, burger…"
            aria-label="Search the menu"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted-foreground"
          />
          <Button asChild size="sm" variant="hero" className="shrink-0">
            <Link to="/search" search={{ q: "", category: undefined }}>
              <SlidersHorizontal />{" "}
              <span className="hidden sm:inline">Filters</span>
            </Link>
          </Button>
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {[
            "Vegetarian",
            "Spicy",
            "Under Rs 1500",
            "Best Sellers",
            "New",
            "Bundles",
          ].map((f) => (
            <Link
              key={f}
              to="/menu"
              search={{ category: undefined, sort: "popularity" as const }}
              className="shrink-0 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              {f}
            </Link>
          ))}
        </div>
      </div>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <SectionHeading
          center
          eyebrow="Handpicked"
          title="Explore Our Categories"
          subtitle="Six ways to fall in love with the hearth."
        />
        {categoriesUnavailable && (
          <div
            className="mt-4 text-center text-sm text-muted-foreground"
            role="status"
          >
            Categories are unavailable.{" "}
            <button
              type="button"
              className="font-semibold text-primary underline"
              onClick={() => retryCategories()}
            >
              Retry categories
            </button>
          </div>
        )}
        <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((c, i) => {
            const Icon = iconMap[c.icon as keyof typeof iconMap] ?? Boxes;
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to="/menu"
                  search={{ category: c.slug, sort: "popularity" as const }}
                  className="group flex flex-col items-center gap-2 rounded-2xl border border-border/70 bg-card p-3 text-center shadow-soft transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift sm:p-5"
                >
                  <span className="bg-primary-soft grid size-11 place-items-center rounded-full text-primary transition-transform group-hover:scale-110 sm:size-14">
                    <Icon className="size-5 sm:size-6" strokeWidth={1.5} />
                  </span>
                  <span className="text-[11px] leading-tight font-semibold sm:text-sm">
                    {c.name}
                  </span>
                  <span className="hidden text-[11px] text-muted-foreground sm:block">
                    {c.count} items
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Offers */}
      {promotionsEnabled && (
        <section className="bg-surface-container py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="Exclusive Deals"
              title="Featured Offers"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link
                    to="/menu"
                    search={{
                      category: undefined,
                      sort: "popularity" as const,
                    }}
                  >
                    See all <ArrowRight />
                  </Link>
                </Button>
              }
            />
            <div className="mt-7 grid gap-4 md:grid-cols-3">
              {offers.map((o, i) => (
                <motion.article
                  key={o.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                  className="group relative isolate overflow-hidden rounded-3xl shadow-soft"
                >
                  <img
                    src={o.image || images.margherita}
                    alt={o.title}
                    loading="lazy"
                    width={900}
                    height={900}
                    className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-charcoal/92 via-charcoal/45 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <Badge variant="gold">{o.tag}</Badge>
                    <h3 className="font-display mt-2 text-xl font-bold text-cream">
                      {o.title}
                    </h3>
                    <p className="mt-1 text-xs text-cream/75">{o.subtitle}</p>
                    <Button asChild size="sm" variant="glass" className="mt-3">
                      <Link
                        to="/menu"
                        search={{
                          category: undefined,
                          sort: "popularity" as const,
                        }}
                      >
                        {o.cta}
                      </Link>
                    </Button>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best sellers */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <SectionHeading
          center
          eyebrow="Crowd Favourites"
          title="Our Best Sellers"
          subtitle="The slices our regulars order on repeat."
        />
        <div className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {bestSellers.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </section>

      {/* Recommended */}
      <section className="bg-surface-container py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="For You"
            title="Recommended Items"
            subtitle="Based on what crust-lovers near you are ordering."
          />
          <div className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {recommended.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Popular */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <SectionHeading eyebrow="Trending Now" title="Popular This Week" />
        <div className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {popular.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </section>

      {/* Promo strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="bg-ember-gradient grid gap-6 rounded-4xl p-8 text-primary-foreground sm:p-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <h2 className="font-display text-2xl leading-tight font-bold text-balance sm:text-4xl">
              Free delivery on your first order
            </h2>
            <p className="mt-2 max-w-lg text-sm text-primary-foreground/80 text-pretty">
              Use code <strong>FIRSTBITE</strong> at checkout for 15% off plus
              free delivery inside our {storeInfo.deliveryRadius} radius.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="glass">
              <Link
                to="/menu"
                search={{ category: undefined, sort: "popularity" as const }}
              >
                <Truck /> Start Ordering
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading
          center
          eyebrow="Kind Words"
          title="What Our Crust-Lovers Say"
        />
        <div className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-3">
          {reviews
            .filter((r) => r.status === "approved")
            .slice(0, 3)
            .map((r) => (
              <figure
                key={r.id}
                className="w-[86%] shrink-0 snap-center rounded-3xl border border-border/70 bg-card p-6 shadow-soft lg:w-auto"
              >
                <Quote className="size-7 text-primary/25" />
                <blockquote className="mt-3 text-sm leading-relaxed text-pretty">
                  {r.body}
                </blockquote>
                <figcaption className="mt-5 flex min-w-0 items-center gap-3">
                  <span className="bg-primary-soft grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold text-primary">
                    {r.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">
                      {r.author}
                    </span>
                    <span className="flex gap-0.5">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star
                          key={i}
                          className="size-3 fill-secondary text-secondary"
                        />
                      ))}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
        </div>
      </section>

      {/* Stores + map */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
          <div>
            <SectionHeading eyebrow="Find Us" title="Visit Our Stores" />
            <ul className="mt-6 space-y-4">
              {stores.map((s) => (
                <li
                  key={s.id}
                  className="flex min-w-0 gap-3 border-b border-border pb-4 last:border-0"
                >
                  <span className="bg-primary-soft grid size-10 shrink-0 place-items-center rounded-xl text-primary">
                    <MapPin className="size-5" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{s.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {s.address}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-primary">
                      {s.hours}
                    </p>
                  </div>
                </li>
              ))}
              <li className="flex items-center gap-3">
                <span className="bg-primary-soft grid size-10 shrink-0 place-items-center rounded-xl text-primary">
                  <Phone className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-sm font-bold">Call for Delivery</p>
                  <p className="text-xs text-primary">{storeInfo.phone}</p>
                </div>
              </li>
            </ul>
          </div>
          <div className="overflow-hidden rounded-3xl border border-border shadow-soft">
            <iframe
              title="Pindi Crust store locations map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=72.98%2C33.52%2C73.16%2C33.66&layer=mapnik"
              className="h-80 w-full lg:h-[26rem]"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
