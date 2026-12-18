/**
 * ============================================================================
 * FoodBridge Authentication & Portal Guard Helpers
 * ============================================================================
 */

window.FoodBridgeAuth = {
  getCurrentUser() {
    return window.FoodBridgeAPI.getSession();
  },

  async ensureAuth(expectedRole, redirectUrl) {
    const user = await window.FoodBridgeAPI.fetchCurrentUser();
    if (!user || (expectedRole && user.role !== expectedRole)) {
      window.location.href = redirectUrl;
      return null;
    }
    return user;
  },

  async logoutAndRedirect(redirectUrl) {
    await window.FoodBridgeAPI.logout();
    window.location.href = redirectUrl;
  },

  getDashboardPath(role) {
    if (role === "donor") return "donor/dashboard.html";
    if (role === "ngo") return "ngo/dashboard.html";
    if (role === "admin") return "admin/dashboard.html";
    return "index.html";
  }
};
