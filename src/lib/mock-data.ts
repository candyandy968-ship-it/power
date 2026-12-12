import truffle from "@/assets/pizza-truffle.jpg";
import pepperoni from "@/assets/pizza-pepperoni.jpg";
import margherita from "@/assets/pizza-margherita.jpg";
import burger from "@/assets/burger.jpg";
import knots from "@/assets/sides-knots.jpg";
import lava from "@/assets/dessert-lava.jpg";
import drinks from "@/assets/drinks.jpg";
import heroOven from "@/assets/hero-oven.jpg";

export const images = { truffle, pepperoni, margherita, burger, knots, lava, drinks, heroOven };

export type Badge = "bestseller" | "new" | "spicy" | "vegetarian" | "premium";

export type AddOn = { id: string; name: string; price: number; group: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewCount: number;
  image: string;
  gallery: string[];
  short: string;
  description: string;
  ingredients: string[];
  nutrition: { label: string; value: string }[];
  badges: Badge[];
  popular?: boolean;
  recommended?: boolean;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon: string;
  count: number;
  image: string;
};

export const categories: Category[] = [
  { id: "c1", name: "Signature Pizzas", slug: "pizza", icon: "Pizza", count: 18, image: margherita },
  { id: "c2", name: "Burgers", slug: "burgers", icon: "Beef", count: 9, image: burger },
  { id: "c3", name: "Hearth Starters", slug: "starters", icon: "Croissant", count: 12, image: knots },
  { id: "c4", name: "Dolci", slug: "desserts", icon: "IceCreamCone", count: 7, image: lava },
  { id: "c5", name: "Craft Drinks", slug: "drinks", icon: "CupSoda", count: 14, image: drinks },
  { id: "c6", name: "Family Bundles", slug: "bundles", icon: "Boxes", count: 6, image: pepperoni },
];

const nutrition = [
  { label: "Calories", value: "780 kcal" },
  { label: "Protein", value: "32 g" },
  { label: "Carbs", value: "68 g" },
  { label: "Fat", value: "34 g" },
];

function make(p: Partial<Product> & Pick<Product, "id" | "name" | "category" | "price" | "image">): Product {
  return {
    slug: p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    oldPrice: undefined,
    rating: 4.7,
    reviewCount: 128,
    gallery: [p.image],
    short: "Hearth-baked with slow-fermented dough.",
    description:
      "Slow-fermented 72-hour dough, stone-baked at 480°C in our wood-fired hearth, finished with cold-pressed olive oil and hand-torn herbs.",
    ingredients: ["00 Flour", "San Marzano Tomato", "Fior di Latte", "Basil", "Olive Oil"],
    nutrition,
    badges: [],
    ...p,
  } as Product;
}

export const products: Product[] = [
  make({
    id: "p1",
    name: "Truffle Forest",
    category: "pizza",
    price: 2450,
    oldPrice: 2900,
    rating: 4.9,
    reviewCount: 412,
    image: truffle,
    gallery: [truffle, margherita, heroOven],
    short: "Wild mushrooms, black truffle cream, aged mozzarella.",
    ingredients: ["Truffle Cream", "Wild Mushrooms", "Aged Mozzarella", "Thyme", "Cracked Pepper"],
    badges: ["bestseller", "premium", "vegetarian"],
    popular: true,
    recommended: true,
  }),
  make({
    id: "p2",
    name: "Nduja Heat",
    category: "pizza",
    price: 2200,
    rating: 4.7,
    reviewCount: 268,
    image: pepperoni,
    gallery: [pepperoni, heroOven],
    short: "Spicy Calabrian nduja, whipped burrata, hot honey.",
    ingredients: ["Calabrian Nduja", "Burrata", "Hot Honey", "Chilli Flakes"],
    badges: ["spicy", "bestseller"],
    popular: true,
  }),
  make({
    id: "p3",
    name: "Margherita Reale",
    category: "pizza",
    price: 1650,
    rating: 4.8,
    reviewCount: 530,
    image: margherita,
    gallery: [margherita, heroOven],
    short: "Buffalo mozzarella, San Marzano, torn basil.",
    badges: ["vegetarian", "bestseller"],
    popular: true,
    recommended: true,
  }),
  make({
    id: "p4",
    name: "Firehouse Beast",
    category: "burgers",
    price: 1800,
    rating: 4.6,
    reviewCount: 190,
    image: burger,
    short: "Double wagyu beef, jalapeños, smoked provolone.",
    ingredients: ["Wagyu Patty", "Smoked Provolone", "Jalapeño", "Spicy Aioli", "Brioche"],
    badges: ["spicy", "new"],
    recommended: true,
  }),
  make({
    id: "p5",
    name: "Garlic Hearth Knots",
    category: "starters",
    price: 900,
    rating: 4.5,
    reviewCount: 142,
    image: knots,
    short: "Garlic butter knots with house marinara.",
    ingredients: ["Dough Knots", "Garlic Butter", "Parsley", "Marinara"],
    badges: ["vegetarian"],
    popular: true,
  }),
  make({
    id: "p6",
    name: "Volcano Noir",
    category: "desserts",
    price: 1400,
    rating: 5,
    reviewCount: 98,
    image: lava,
    short: "70% Valrhona dark chocolate lava cake.",
    ingredients: ["Valrhona Chocolate", "Raspberry", "Butter", "Cocoa"],
    badges: ["premium", "new"],
    recommended: true,
  }),
  make({
    id: "p7",
    name: "Pindi Sparkling",
    category: "drinks",
    price: 450,
    rating: 4.4,
    reviewCount: 76,
    image: drinks,
    short: "Craft citrus soda, chilled.",
    ingredients: ["Sparkling Water", "Citrus", "Cane Sugar"],
    badges: ["vegetarian"],
  }),
  make({
    id: "p8",
    name: "Weekend Family Feast",
    category: "bundles",
    price: 5299,
    oldPrice: 6800,
    rating: 4.8,
    reviewCount: 221,
    image: pepperoni,
    short: "2 Large pizzas, 2 sides & 1.5L drink.",
    ingredients: ["2 Large Pizzas", "Garlic Knots", "Wings", "1.5L Drink"],
    badges: ["bestseller", "premium"],
    popular: true,
  }),
  make({
    id: "p9",
    name: "Hickory Smoke",
    category: "pizza",
    price: 1720,
    rating: 4.7,
    reviewCount: 154,
    image: pepperoni,
    short: "Slow-smoked chicken, red onion, hickory BBQ.",
    badges: ["bestseller"],
  }),
  make({
    id: "p10",
    name: "Heritage Greens",
    category: "starters",
    price: 1180,
    rating: 4.8,
    reviewCount: 88,
    image: knots,
    short: "Heirloom tomatoes, prosciutto, arugula.",
    badges: ["new"],
  }),
  make({
    id: "p11",
    name: "Diavola Honey",
    category: "pizza",
    price: 1900,
    rating: 4.6,
    reviewCount: 133,
    image: pepperoni,
    short: "Spicy salami with a wildflower honey drizzle.",
    badges: ["spicy"],
    recommended: true,
  }),
  make({
    id: "p12",
    name: "Polenta Crunch",
    category: "starters",
    price: 1200,
    rating: 4.6,
    reviewCount: 61,
    image: knots,
    short: "Parmesan-crusted polenta spears, rosemary salt.",
    badges: ["vegetarian"],
  }),
];

export const addOns: AddOn[] = [
  { id: "a1", name: "Extra Mozzarella", price: 250, group: "Cheese" },
  { id: "a2", name: "Truffle Shavings", price: 600, group: "Premium" },
  { id: "a3", name: "Calabrian Chilli", price: 150, group: "Heat" },
  { id: "a4", name: "Stuffed Crust", price: 400, group: "Crust" },
  { id: "a5", name: "Ranch Dip", price: 120, group: "Dips" },
  { id: "a6", name: "Garlic Butter Dip", price: 120, group: "Dips" },
];

export type OrderStatus = "pending" | "preparing" | "baking" | "out_for_delivery" | "delivered" | "cancelled";

export type Order = {
  id: string;
  customer: string;
  phone: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  status: OrderStatus;
  source: "online" | "pos";
  payment: "cod" | "easypaisa" | "jazzcash";
  placedAt: string;
  address: string;
};

export const orders: Order[] = [
  {
    id: "PC-9821",
    customer: "Ayesha Khan",
    phone: "+92 300 1234567",
    items: [
      { name: "Truffle Forest", qty: 1, price: 2450 },
      { name: "Pindi Sparkling", qty: 2, price: 450 },
    ],
    total: 3350,
    status: "baking",
    source: "online",
    payment: "easypaisa",
    placedAt: "2 min ago",
    address: "House #42, Street 15, F-7/3, Islamabad",
  },
  {
    id: "PC-9820",
    customer: "Bilal Ahmed",
    phone: "+92 321 7654321",
    items: [{ name: "Nduja Heat", qty: 2, price: 2200 }],
    total: 4400,
    status: "out_for_delivery",
    source: "online",
    payment: "cod",
    placedAt: "12 min ago",
    address: "Level 4, Evacuee Trust Complex, F-5, Islamabad",
  },
  {
    id: "PC-9819",
    customer: "Walk-in · Terminal 04",
    phone: "—",
    items: [{ name: "Margherita Reale", qty: 3, price: 1650 }],
    total: 4950,
    status: "delivered",
    source: "pos",
    payment: "cod",
    placedAt: "26 min ago",
    address: "Dine-in · Table 7",
  },
  {
    id: "PC-9818",
    customer: "Sana Malik",
    phone: "+92 333 4455667",
    items: [{ name: "Weekend Family Feast", qty: 1, price: 5299 }],
    total: 5299,
    status: "preparing",
    source: "online",
    payment: "jazzcash",
    placedAt: "31 min ago",
    address: "Plot 9, Bahria Town Phase 4, Rawalpindi",
  },
  {
    id: "PC-9817",
    customer: "Walk-in · Terminal 02",
    phone: "—",
    items: [{ name: "Volcano Noir", qty: 2, price: 1400 }],
    total: 2800,
    status: "delivered",
    source: "pos",
    payment: "cod",
    placedAt: "48 min ago",
    address: "Takeaway",
  },
  {
    id: "PC-9816",
    customer: "Hamza Tariq",
    phone: "+92 345 9988776",
    items: [{ name: "Firehouse Beast", qty: 2, price: 1800 }],
    total: 3600,
    status: "cancelled",
    source: "online",
    payment: "cod",
    placedAt: "1 hr ago",
    address: "Street 6, Satellite Town, Rawalpindi",
  },
];

export const promoCodes = [
  { code: "PINDI20", type: "Percentage", value: "20%", uses: 412, limit: 1000, status: "Active", expires: "31 Dec 2026" },
  { code: "FLAT500", type: "Fixed", value: "Rs 500", uses: 188, limit: 500, status: "Active", expires: "30 Sep 2026" },
  { code: "HAPPYHOUR", type: "Happy Hour", value: "30%", uses: 96, limit: 300, status: "Scheduled", expires: "Daily 10PM–1AM" },
  { code: "FIRSTBITE", type: "Percentage", value: "15%", uses: 720, limit: 2000, status: "Active", expires: "No expiry" },
  { code: "EIDFEAST", type: "Fixed", value: "Rs 1,000", uses: 64, limit: 200, status: "Expired", expires: "12 Apr 2026" },
];

export const customersList = [
  { id: "u1", name: "Ayesha Khan", email: "ayesha@example.com", phone: "+92 300 1234567", orders: 42, spent: 128400, tier: "Gold", joined: "Jan 2025" },
  { id: "u2", name: "Bilal Ahmed", email: "bilal@example.com", phone: "+92 321 7654321", orders: 28, spent: 76200, tier: "Silver", joined: "Mar 2025" },
  { id: "u3", name: "Sana Malik", email: "sana@example.com", phone: "+92 333 4455667", orders: 61, spent: 214900, tier: "Platinum", joined: "Nov 2024" },
  { id: "u4", name: "Hamza Tariq", email: "hamza@example.com", phone: "+92 345 9988776", orders: 9, spent: 22100, tier: "Bronze", joined: "Jun 2026" },
  { id: "u5", name: "Zainab Raza", email: "zainab@example.com", phone: "+92 302 5566778", orders: 35, spent: 98700, tier: "Gold", joined: "Feb 2025" },
];

export const revenueSeries = [
  { day: "Mon", revenue: 182000, orders: 121 },
  { day: "Tue", revenue: 164000, orders: 108 },
  { day: "Wed", revenue: 211000, orders: 143 },
  { day: "Thu", revenue: 248000, orders: 168 },
  { day: "Fri", revenue: 396000, orders: 264 },
  { day: "Sat", revenue: 452000, orders: 301 },
  { day: "Sun", revenue: 388000, orders: 259 },
];

export const peakHours = [
  { hour: "12p", orders: 24 },
  { hour: "2p", orders: 41 },
  { hour: "4p", orders: 33 },
  { hour: "6p", orders: 78 },
  { hour: "8p", orders: 132 },
  { hour: "10p", orders: 96 },
  { hour: "12a", orders: 44 },
];

export const paymentSplit = [
  { name: "Cash on Delivery", value: 52, fill: "var(--color-chart-1)" },
  { name: "EasyPaisa", value: 28, fill: "var(--color-chart-2)" },
  { name: "JazzCash", value: 20, fill: "var(--color-chart-3)" },
];

export const growthSeries = [
  { month: "Feb", newCustomers: 210, returning: 340 },
  { month: "Mar", newCustomers: 264, returning: 402 },
  { month: "Apr", newCustomers: 298, returning: 455 },
  { month: "May", newCustomers: 341, returning: 512 },
  { month: "Jun", newCustomers: 392, returning: 604 },
  { month: "Jul", newCustomers: 448, returning: 688 },
];

export const bestSellers = [
  { name: "Truffle Forest", sold: 842 },
  { name: "Margherita Reale", sold: 654 },
  { name: "Nduja Heat", sold: 412 },
  { name: "Weekend Family Feast", sold: 289 },
];

export const slowSellers = [
  { name: "Polenta Crunch", sold: 31 },
  { name: "Heritage Greens", sold: 44 },
  { name: "Pindi Sparkling", sold: 58 },
];

export const savedAddresses = [
  { id: "ad1", label: "Home", line: "House #42, Street 15, Sector F-7/3, Islamabad", isDefault: true },
  { id: "ad2", label: "Office", line: "Level 4, Evacuee Trust Complex, F-5, Islamabad", isDefault: false },
  { id: "ad3", label: "Parents", line: "Plot 9, Bahria Town Phase 4, Rawalpindi", isDefault: false },
];

export const notifications = [
  { id: "n1", title: "Your order is out for delivery", body: "PC-9820 will reach you in ~12 minutes.", time: "2 min ago", unread: true, type: "order" },
  { id: "n2", title: "20% off tonight only", body: "Use code PINDI20 at checkout before midnight.", time: "3 hrs ago", unread: true, type: "promo" },
  { id: "n3", title: "Review request", body: "How was your Truffle Forest? Leave a review.", time: "Yesterday", unread: false, type: "review" },
  { id: "n4", title: "New seasonal menu", body: "Pizza Festival items are now live.", time: "3 days ago", unread: false, type: "news" },
];

export const activityLogs = [
  { id: "l1", actor: "admin@pindicrust.pk", action: "Updated price of Truffle Forest", target: "Menu", time: "10:42 AM", level: "info" },
  { id: "l2", actor: "manager@pindicrust.pk", action: "Approved review #r3", target: "Reviews", time: "10:20 AM", level: "info" },
  { id: "l3", actor: "admin@pindicrust.pk", action: "Enabled Independence Day theme", target: "Themes", time: "09:58 AM", level: "warning" },
  { id: "l4", actor: "pos-terminal-04", action: "Applied protected discount (passkey)", target: "POS", time: "09:31 AM", level: "critical" },
  { id: "l5", actor: "manager@pindicrust.pk", action: "Attempted to delete admin account — blocked", target: "Users", time: "09:05 AM", level: "critical" },
];

export const staffUsers = [
  { id: "s1", name: "Usman Sheikh", email: "admin@pindicrust.pk", role: "Admin", status: "Active", lastActive: "Now" },
  { id: "s2", name: "Fatima Noor", email: "manager@pindicrust.pk", role: "Manager", status: "Active", lastActive: "8 min ago" },
  { id: "s3", name: "Ali Haider", email: "cashier1@pindicrust.pk", role: "Cashier", status: "Active", lastActive: "1 hr ago" },
  { id: "s4", name: "Rida Aslam", email: "cashier2@pindicrust.pk", role: "Cashier", status: "Suspended", lastActive: "3 days ago" },
];

export const formatPKR = (n: number) =>
  `Rs ${n.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
