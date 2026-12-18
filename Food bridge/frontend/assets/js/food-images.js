/**
 * ============================================================================
 * FoodBridge Food Image Matcher
 * Matches food names & categories to accurate food photography.
 * ============================================================================
 */

window.FoodBridgeImages = {
  KEYWORD_MAP: [
    { keys: ["cucumber", "kheera", "southekayi"], url: "https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&fit=crop&w=600&q=80" },
    { keys: ["tomato", "tomatoes", "tamatar"], url: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80" },
    { keys: ["rice", "pulao", "biryani", "khichdi", "anna"], url: "https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=600&q=80" },
    { keys: ["bread", "croissant", "bun", "loaf", "bakery", "roti", "chapati", "pav"], url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80" },
    { keys: ["fruit", "fruits", "apple", "banana", "mango", "orange", "berry"], url: "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80" },
    { keys: ["vegetable", "vegetables", "veggie", "spinach", "salad", "greens", "carrot", "potato"], url: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80" },
    { keys: ["milk", "dairy", "curd", "yogurt", "paneer", "cheese"], url: "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80" },
    { keys: ["dal", "lentil", "curry", "sambar", "idli", "dosa", "meal", "thali", "lunch", "dinner", "breakfast"], url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80" },
    { keys: ["dry", "grain", "wheat", "flour", "oil", "kit", "packaged", "biscuit"], url: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80" }
  ],

  CATEGORY_DEFAULTS: {
    "Cooked Meals": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80",
    "Bakery & Snacks": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80",
    "Fresh Produce": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
    "Packaged & Dry Goods": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80"
  },

  resolve(foodName, category, customImage) {
    if (customImage && customImage.trim()) return customImage.trim();
    const lower = String(foodName || "").toLowerCase();
    for (const entry of this.KEYWORD_MAP) {
      if (entry.keys.some((k) => lower.includes(k))) {
        return entry.url;
      }
    }
    return this.CATEGORY_DEFAULTS[category] || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80";
  }
};
