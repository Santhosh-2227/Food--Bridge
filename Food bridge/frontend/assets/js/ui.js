/**
 * ============================================================================
 * FoodBridge Shared UI Utilities: Navbar, Toasts, Validation & Animations
 * ============================================================================
 */

window.FoodBridgeUI = {
  initCommon() {
    this.initNavbar();
    this.initRevealAnimations();
    this.updateAuthNav();
  },

  initNavbar() {
    const mobileBtn = document.querySelector(".mobile-menu-btn");
    const navbar = document.querySelector(".navbar");
    if (mobileBtn && navbar) {
      mobileBtn.addEventListener("click", () => {
        navbar.classList.toggle("mobile-open");
      });
    }

    document.querySelectorAll(".nav-dropdown").forEach((dd) => {
      const trigger = dd.querySelector("[data-dropdown-toggle]");
      if (trigger) {
        trigger.addEventListener("click", (e) => {
          e.stopPropagation();
          dd.classList.toggle("open");
        });
      }
    });

    document.addEventListener("click", () => {
      document.querySelectorAll(".nav-dropdown.open").forEach((dd) => {
        dd.classList.remove("open");
      });
    });
  },

  updateAuthNav() {
    const user = window.FoodBridgeAPI ? window.FoodBridgeAPI.getSession() : null;
    const authSlot = document.querySelector("[data-auth-nav]");
    if (!authSlot) return;

    const basePrefix = authSlot.getAttribute("data-base-prefix") || "";
    if (user) {
      const dashUrl = `${basePrefix}${window.FoodBridgeAuth.getDashboardPath(user.role)}`;
      const profileUrl = `${basePrefix}profile.html`;
      authSlot.innerHTML = `
        <a href="${dashUrl}" class="btn btn-secondary btn-sm">Dashboard</a>
        <a href="${profileUrl}" class="btn btn-primary btn-sm">${this.escapeHtml(user.name.split(" ")[0])}</a>
      `;
    }
  },

  initRevealAnimations() {
    const els = document.querySelectorAll(".reveal");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => observer.observe(el));
  },

  showToast(message, isError = false) {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " toast-error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(20px)";
      toast.style.transition = "all 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3400);
  },

  statusBadge(status) {
    const map = {
      "Pending": "badge-pending",
      "Accepted": "badge-accepted",
      "Ready for Pickup": "badge-ready",
      "Collected": "badge-collected",
      "Completed": "badge-completed",
      "Expired": "badge-danger",
      "Cancelled": "badge-danger",
      "Rejected": "badge-danger"
    };
    const cls = map[status] || "badge-pending";
    const label = window.FoodBridgeI18n ? window.FoodBridgeI18n.t(`status.${status}`, status) : status;
    return `<span class="badge ${cls}">${this.escapeHtml(label)}</span>`;
  },

  validateForm(form) {
    let valid = true;
    const reqMsg = window.FoodBridgeI18n ? window.FoodBridgeI18n.t("msg.required") : "This field is required.";
    const emailMsg = window.FoodBridgeI18n ? window.FoodBridgeI18n.t("msg.invalidEmail") : "Please enter a valid email address.";
    const fields = form.querySelectorAll("[data-validate]");
    fields.forEach((field) => {
      const errEl = field.parentElement.querySelector(".form-error");
      const val = field.value.trim();
      let msg = "";

      if (field.hasAttribute("required") && !val) {
        msg = reqMsg;
      } else if (field.type === "email" && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        msg = emailMsg;
      } else if (field.dataset.minlen && val.length < Number(field.dataset.minlen)) {
        msg = `Must be at least ${field.dataset.minlen} characters.`;
      } else if (field.type === "number" && val && Number(val) <= 0) {
        msg = "Please enter a value greater than 0.";
      }

      if (msg) {
        field.classList.add("is-invalid");
        if (errEl) errEl.textContent = msg;
        valid = false;
      } else {
        field.classList.remove("is-invalid");
        if (errEl) errEl.textContent = "";
      }
    });
    return valid;
  },

  escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  celebrate(title, message) {
    let modal = document.getElementById("fbCelebrationModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "fbCelebrationModal";
      modal.className = "modal-backdrop";
      modal.innerHTML = `
        <div class="modal-card" style="text-align:center;max-width:440px;position:relative;overflow:hidden;">
          <div style="font-size:2.6rem;margin-bottom:8px;animation:gentleFloat 2.4s ease-in-out infinite;">&#128154; &#127807;</div>
          <h2 id="fbCelebTitle" style="font-family:var(--font-display);color:var(--green-900);"></h2>
          <p id="fbCelebMsg" style="color:var(--ink-500);margin:10px 0 22px;font-size:0.95rem;"></p>
          <button type="button" id="fbCelebClose" class="btn btn-primary">Continue</button>
        </div>
      `;
      document.body.appendChild(modal);
      document.getElementById("fbCelebClose").addEventListener("click", () => modal.classList.remove("open"));
    }
    document.getElementById("fbCelebTitle").textContent = title;
    document.getElementById("fbCelebMsg").textContent = message;
    modal.classList.add("open");
  },

  async refreshNotificationBell(onViewAll) {
    const bellBtn = document.getElementById("notifBellBtn");
    const badge = document.getElementById("notifUnreadBadge");
    const dropdown = document.getElementById("notifDropdownList");
    if (!bellBtn || !badge || !dropdown) return;

    try {
      const { notifications, unreadCount } = await window.FoodBridgeAPI.getNotifications();
      badge.textContent = unreadCount;
      badge.style.display = unreadCount > 0 ? "inline-grid" : "none";

      if (!notifications.length) {
        dropdown.innerHTML = `<div style="padding:14px;font-size:0.84rem;color:var(--ink-500);">No notifications yet.</div>`;
      } else {
        dropdown.innerHTML = notifications.slice(0, 5).map((n) => `
          <div style="padding:10px 12px;border-bottom:1px solid var(--border);background:${n.isRead ? "transparent" : "var(--green-50)"};cursor:pointer;" data-notif-item="${n.id}">
            <strong style="display:block;font-size:0.84rem;">${this.escapeHtml(n.title)}</strong>
            <span style="font-size:0.78rem;color:var(--ink-500);">${this.escapeHtml(n.message)}</span>
          </div>
        `).join("") + `<button type="button" id="notifViewAllBtn" class="btn btn-secondary btn-sm" style="width:100%;margin-top:8px;">View All Notifications</button>`;

        dropdown.querySelectorAll("[data-notif-item]").forEach((el) => {
          el.addEventListener("click", async () => {
            await window.FoodBridgeAPI.markNotificationRead(el.dataset.notifItem);
            this.refreshNotificationBell(onViewAll);
          });
        });
        document.getElementById("notifViewAllBtn")?.addEventListener("click", () => {
          document.getElementById("notifBellDropdown")?.classList.remove("open");
          if (onViewAll) onViewAll();
        });
      }
      return notifications;
    } catch {
      return [];
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  window.FoodBridgeUI.initCommon();
});
