// Display-only details for menu items (photo, description, tab). Keyed by menu item id.
import biryani from "@/assets/food/biryani.jpg.asset.json";
import burger from "@/assets/food/burger.jpg.asset.json";
import pizza from "@/assets/food/pizza.jpg.asset.json";
import karahi from "@/assets/food/karahi.jpg.asset.json";
import fries from "@/assets/food/fries.jpg.asset.json";
import naan from "@/assets/food/naan.jpg.asset.json";
import drink from "@/assets/food/drink.jpg.asset.json";
import chai from "@/assets/food/chai.jpg.asset.json";

export const CATEGORIES = ["All", "Mains", "Sides", "Drinks"] as const;
export type Category = (typeof CATEGORIES)[number];
export type MenuDisplay = { category: Category; description: string; image: string };

const FALLBACK: MenuDisplay = { category: "Mains", description: "", image: biryani.url };

const DISPLAY: Record<string, MenuDisplay> = {
  m1: {
    category: "Mains",
    description: "Fragrant basmati rice with spiced chicken.",
    image: biryani.url,
  },
  m2: {
    category: "Mains",
    description: "Grilled beef patty, cheese, lettuce and tomato.",
    image: burger.url,
  },
  m3: { category: "Mains", description: "Tomato, mozzarella and fresh basil.", image: pizza.url },
  m4: {
    category: "Mains",
    description: "Chicken cooked in tomato, ginger and chillies.",
    image: karahi.url,
  },
  m5: { category: "Sides", description: "Crispy golden fries, lightly salted.", image: fries.url },
  m6: { category: "Sides", description: "Soft naan with garlic and herbs.", image: naan.url },
  m7: { category: "Drinks", description: "Chilled and served with ice.", image: drink.url },
  m8: { category: "Drinks", description: "Hot milk tea, freshly brewed.", image: chai.url },
};

export const menuDisplay = (id: string): MenuDisplay => DISPLAY[id] ?? FALLBACK;
