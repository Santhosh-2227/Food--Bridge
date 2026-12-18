/**
 * ============================================================================
 * FoodBridge REST API Client (Connected to Python Flask + MySQL)
 * ============================================================================
 */

(function () {
  const SESSION_CACHE_KEY = "foodbridge_user_cache";
  const API_BASE_URL = "/api";

  const STATUS_FLOW = [
    "Pending",
    "Accepted",
    "Ready for Pickup",
    "Collected",
    "Completed"
  ];

  async function request(endpoint, options = {}) {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.message || `Request failed (${res.status})`);
    }
    return data;
  }

  window.FoodBridgeAPI = {
    STATUS_FLOW,

    getSession() {
      const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    },

    setSession(user) {
      if (!user) {
        sessionStorage.removeItem(SESSION_CACHE_KEY);
      } else {
        sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(user));
      }
    },

    async fetchCurrentUser() {
      try {
        const data = await request("/auth/me");
        this.setSession(data.user);
        return data.user;
      } catch {
        this.setSession(null);
        return null;
      }
    },

    async login(email, password, expectedRole) {
      const data = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, role: expectedRole })
      });
      this.setSession(data.user);
      return data.user;
    },

    async register(payload) {
      const data = await request("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      this.setSession(data.user);
      return data.user;
    },

    async updateProfile(updates) {
      const data = await request("/auth/profile", {
        method: "PUT",
        body: JSON.stringify(updates)
      });
      this.setSession(data.user);
      return data.user;
    },

    async logout() {
      try {
        await request("/auth/logout", { method: "POST" });
      } finally {
        this.setSession(null);
      }
    },

    // --- Donations ---
    async getDonations(filters = {}) {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.category) params.set("category", filters.category);
      if (filters.availableOnly) params.set("availableOnly", "true");
      const qs = params.toString();
      const data = await request(`/donations${qs ? `?${qs}` : ""}`);
      return data.donations;
    },

    async trackDonation(id) {
      return request(`/donations/${encodeURIComponent(id)}/track`);
    },

    async getRecentTrackingIds() {
      const data = await request("/donations/recent-ids");
      return data.items;
    },

    async getPublicActivity() {
      return request("/donations/public/activity");
    },

    async createDonation(payload) {
      const data = await request("/donations", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      return data.donation;
    },

    async editDonation(trackingCode, payload) {
      const data = await request(`/donations/${encodeURIComponent(trackingCode)}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      return data.donation;
    },

    async cancelDonation(trackingCode) {
      const data = await request(`/donations/${encodeURIComponent(trackingCode)}/cancel`, {
        method: "PATCH"
      });
      return data.donation;
    },

    async updateDonationStatus(donationId, nextStatus) {
      const data = await request(`/donations/${encodeURIComponent(donationId)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus })
      });
      return data.donation;
    },

    // --- NGO Requests ---
    async getRequests() {
      const data = await request("/requests");
      return data.requests;
    },

    async createRequest(donationId, notes) {
      const data = await request("/requests", {
        method: "POST",
        body: JSON.stringify({ donationId, notes })
      });
      return data.request;
    },

    // --- Admin ---
    async getAllUsers() {
      const data = await request("/admin/users");
      return data.users;
    },

    async reviewRequest(requestCode, action) {
      return request(`/admin/requests/${encodeURIComponent(requestCode)}`, {
        method: "PATCH",
        body: JSON.stringify({ action })
      });
    },

    async getAdminStats() {
      return request("/admin/stats");
    },

    // --- Notifications ---
    async getNotifications() {
      return request("/notifications");
    },

    async markNotificationRead(id) {
      return request(`/notifications/${id}/read`, { method: "PATCH" });
    },

    async markAllNotificationsRead() {
      return request("/notifications/read-all", { method: "PATCH" });
    },

    // --- NGO Food Requirements ---
    async getRequirements() {
      const data = await request("/requirements");
      return data.requirements;
    },

    async createRequirement(payload) {
      return request("/requirements", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async respondRequirement(reqCode, message) {
      return request(`/requirements/${encodeURIComponent(reqCode)}/respond`, {
        method: "POST",
        body: JSON.stringify({ message })
      });
    },

    // --- Food Rescue Halfway System ---
    async getRescueAlerts() {
      const data = await request("/rescue/alerts");
      return data.alerts;
    },

    async triggerRescueCheck() {
      return request("/rescue/check", { method: "POST" });
    },

    // --- Discounted Food Marketplace ---
    async getMarketplaceListings(filters = {}) {
      const params = new URLSearchParams();
      if (filters.category) params.set("category", filters.category);
      if (filters.search) params.set("search", filters.search);
      const qs = params.toString();
      const data = await request(`/marketplace${qs ? `?${qs}` : ""}`);
      return data.listings;
    },

    async listFromDonation(payload) {
      return request("/marketplace/list-from-donation", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async reserveMarketplaceOrder(listingCode, payload) {
      return request(`/marketplace/${encodeURIComponent(listingCode)}/order`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },

    async getAdminMarketplace() {
      return request("/marketplace/admin/all");
    },

    async toggleMarketplaceListing(listingCode) {
      return request(`/marketplace/${encodeURIComponent(listingCode)}/toggle`, { method: "PATCH" });
    }
  };
})();
