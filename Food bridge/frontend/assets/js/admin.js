/**
 * ============================================================================
 * FoodBridge Admin Portal Logic (All 12 Tabs, Dynamic MySQL Analytics)
 * ============================================================================
 */

document.addEventListener("DOMContentLoaded", async () => {
  const user = await window.FoodBridgeAuth.ensureAuth("admin", "login.html");
  if (!user) return;

  document.getElementById("adminUserName").textContent = user.name;

  const links = document.querySelectorAll(".sidebar-link[data-panel]");
  const panels = document.querySelectorAll(".portal-panel");
  function switchPanel(panelId) {
    links.forEach((l) => l.classList.toggle("active", l.dataset.panel === panelId));
    panels.forEach((p) => p.classList.toggle("active", p.id === panelId));
  }
  links.forEach((l) => l.addEventListener("click", () => switchPanel(l.dataset.panel)));

  const doLogout = () => window.FoodBridgeAuth.logoutAndRedirect("login.html");
  document.getElementById("topLogoutBtn")?.addEventListener("click", doLogout);
  document.getElementById("sidebarLogoutBtn")?.addEventListener("click", doLogout);

  document.getElementById("runRescueNowBtn")?.addEventListener("click", async () => {
    try {
      const res = await window.FoodBridgeAPI.triggerRescueCheck();
      window.FoodBridgeUI.showToast(`Rescue check complete: ${res.triggered} alerts sent, ${res.expired} expired.`);
      renderAdmin();
    } catch (err) {
      window.FoodBridgeUI.showToast(err.message, true);
    }
  });

  async function renderAdmin() {
    const [donations, requests, users, stats, rescueAlerts, mktData] = await Promise.all([
      window.FoodBridgeAPI.getDonations(),
      window.FoodBridgeAPI.getRequests(),
      window.FoodBridgeAPI.getAllUsers(),
      window.FoodBridgeAPI.getAdminStats(),
      window.FoodBridgeAPI.getRescueAlerts().catch(() => []),
      window.FoodBridgeAPI.getAdminMarketplace().catch(() => ({ listings: [], orders: [] }))
    ]);

    const donors = users.filter((u) => u.role === "donor");
    const ngos = users.filter((u) => u.role === "ngo");

    document.getElementById("kpiAdminUsers").textContent = stats.summary.totalUsers ?? users.length;
    document.getElementById("kpiAdminDonors").textContent = stats.summary.totalDonors ?? donors.length;
    document.getElementById("kpiAdminNgos").textContent = stats.summary.totalNgos ?? ngos.length;
    document.getElementById("kpiAdminDonations").textContent = stats.summary.totalDonations;
    document.getElementById("kpiAdminPending").textContent = stats.summary.pending;
    document.getElementById("kpiAdminAccepted").textContent = stats.summary.accepted ?? 0;
    document.getElementById("kpiAdminCompleted").textContent = stats.summary.completed;
    document.getElementById("kpiAdminExpired").textContent = stats.summary.expired ?? 0;

    // Bar Chart
    const monthly = stats.monthly.length ? stats.monthly : [{ month: "Now", meals: 0 }];
    const maxMeals = Math.max(...monthly.map((m) => m.meals), 1);
    document.getElementById("monthlyBarChart").innerHTML = monthly.map((m) => {
      const pct = Math.round((m.meals / maxMeals) * 100);
      return `
        <div class="bar-col">
          <span class="bar-val">${m.meals}</span>
          <div class="bar-fill" style="height:${Math.max(pct, 12)}%;"></div>
          <span class="bar-lbl">${window.FoodBridgeUI.escapeHtml(m.month)}</span>
        </div>
      `;
    }).join("");

    // Category Donut
    const palette = ["#1f6844", "#2fa368", "#74c69d", "#d8b454"];
    const entries = stats.categories;
    const totalCat = entries.reduce((s, c) => s + c.count, 0) || 1;
    let offset = 0;
    const radius = 54;
    const circ = 2 * Math.PI * radius;
    const segments = entries.map((c, idx) => {
      const dash = (c.count / totalCat) * circ;
      const seg = `<circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="${palette[idx % palette.length]}" stroke-width="22" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-offset}" transform="rotate(-90 70 70)"></circle>`;
      offset += dash;
      return seg;
    }).join("");

    document.getElementById("categoryDonutChart").innerHTML = `
      <svg width="140" height="140" viewBox="0 0 140 140" aria-label="Donations by category">
        ${segments}
        <text x="70" y="68" text-anchor="middle" font-size="20" font-weight="800" fill="#14201a">${stats.summary.totalDonations}</text>
        <text x="70" y="85" text-anchor="middle" font-size="11" fill="#5b6e63">Donations</text>
      </svg>
      <div class="donut-legend">
        ${entries.map((c, idx) => `
          <div class="legend-row">
            <span><span class="legend-dot" style="background:${palette[idx % palette.length]}"></span>${window.FoodBridgeUI.escapeHtml(c.category)}</span>
            <strong>${c.count}</strong>
          </div>
        `).join("")}
      </div>
    `;

    // Donors & NGOs Tables
    document.getElementById("adminDonorsTable").innerHTML = donors.map((u) => `
      <tr><td><strong>${u.id}</strong></td><td>${window.FoodBridgeUI.escapeHtml(u.organization)}</td><td>${window.FoodBridgeUI.escapeHtml(u.name)}</td><td>${window.FoodBridgeUI.escapeHtml(u.donorType || "Donor")}</td><td>${window.FoodBridgeUI.escapeHtml(u.email)}</td><td><span class="badge badge-completed">Verified</span></td></tr>
    `).join("") || `<tr><td colspan="6" style="text-align:center;padding:24px;">No donors registered.</td></tr>`;

    document.getElementById("adminNgosTable").innerHTML = ngos.map((u) => `
      <tr><td><strong>${u.id}</strong></td><td>${window.FoodBridgeUI.escapeHtml(u.organization)}</td><td>${window.FoodBridgeUI.escapeHtml(u.name)}</td><td>${window.FoodBridgeUI.escapeHtml(u.registrationNo || "Registered")}</td><td>${window.FoodBridgeUI.escapeHtml(u.email)}</td><td><span class="badge badge-completed">Verified</span></td></tr>
    `).join("") || `<tr><td colspan="6" style="text-align:center;padding:24px;">No NGOs registered.</td></tr>`;

    // Donations Table
    document.getElementById("adminDonationsTable").innerHTML = donations.map((d) => `
      <tr>
        <td><strong>${d.id}</strong></td>
        <td><strong>${window.FoodBridgeUI.escapeHtml(d.foodName)}</strong><div style="font-size:0.78rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(d.category)}</div></td>
        <td>${window.FoodBridgeUI.escapeHtml(d.donorName)}</td>
        <td>${window.FoodBridgeUI.escapeHtml(d.assignedNgoName || "Unassigned")}</td>
        <td>${window.FoodBridgeUI.statusBadge(d.status)}</td>
        <td>
          <select class="form-control" style="padding:6px 10px;font-size:0.84rem;" data-admin-status="${d.id}">
            ${[...window.FoodBridgeAPI.STATUS_FLOW, "Expired", "Cancelled"].map((st) => `<option value="${st}" ${d.status === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </td>
      </tr>
    `).join("") || `<tr><td colspan="6" style="text-align:center;padding:24px;">No donations yet.</td></tr>`;

    document.querySelectorAll("[data-admin-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        await window.FoodBridgeAPI.updateDonationStatus(sel.dataset.adminStatus, sel.value);
        window.FoodBridgeUI.showToast(`Donation ${sel.dataset.adminStatus} updated to ${sel.value}`);
        renderAdmin();
      });
    });

    // Requests Table
    document.getElementById("adminRequestsTable").innerHTML = requests.map((r) => {
      const isPending = r.requestStatus === "Pending";
      const actions = isPending
        ? `<div style="display:flex;gap:6px;"><button class="btn btn-primary btn-sm" data-req-action="accept" data-req-id="${r.id}">Accept</button><button class="btn btn-danger btn-sm" data-req-action="reject" data-req-id="${r.id}">Reject</button></div>`
        : `<span style="font-size:0.82rem;color:var(--ink-500);">Reviewed</span>`;
      return `<tr><td><strong>${r.id}</strong></td><td>${r.donationId}</td><td>${window.FoodBridgeUI.escapeHtml(r.ngoName)}</td><td>${window.FoodBridgeUI.escapeHtml(r.foodName)}</td><td>${window.FoodBridgeUI.escapeHtml(r.notes)}</td><td><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">${window.FoodBridgeUI.statusBadge(r.requestStatus)}${actions}</div></td></tr>`;
    }).join("") || `<tr><td colspan="6" style="text-align:center;padding:24px;">No NGO requests yet.</td></tr>`;

    document.querySelectorAll("[data-req-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await window.FoodBridgeAPI.reviewRequest(btn.dataset.reqId, btn.dataset.reqAction);
        window.FoodBridgeUI.showToast(`Request ${btn.dataset.reqId} ${btn.dataset.reqAction}ed.`);
        renderAdmin();
      });
    });

    // Deliveries Table
    const deliveries = donations.filter((d) => ["Accepted", "Ready for Pickup", "Collected", "Completed"].includes(d.status));
    document.getElementById("adminDeliveriesTable").innerHTML = deliveries.map((d) => `
      <tr><td><strong>${d.id}</strong></td><td>${window.FoodBridgeUI.escapeHtml(d.foodName)}</td><td>${window.FoodBridgeUI.escapeHtml(d.donorName)}</td><td>${window.FoodBridgeUI.escapeHtml(d.assignedNgoName || "—")}</td><td>${window.FoodBridgeUI.statusBadge(d.status)}</td><td><a href="../track.html?id=${encodeURIComponent(d.id)}" class="btn btn-secondary btn-sm">Track</a></td></tr>
    `).join("") || `<tr><td colspan="6" style="text-align:center;padding:24px;">No active or completed deliveries yet.</td></tr>`;

    // Rescue Monitoring Table
    document.getElementById("adminRescueTable").innerHTML = rescueAlerts.map((a) => `
      <tr><td><strong>${a.donationId}</strong></td><td>${window.FoodBridgeUI.escapeHtml(a.foodName)}</td><td>${a.halfwayAt}</td><td>${a.safePickupDeadline || a.expiryTime}</td><td>${a.alertSent ? '<span class="badge badge-pending">Alert Sent</span>' : '<span class="badge badge-accepted">Monitoring</span>'}</td><td>${a.rescueAction}</td><td>${window.FoodBridgeUI.statusBadge(a.status)}</td></tr>
    `).join("") || `<tr><td colspan="7" style="text-align:center;padding:24px;">No rescue records yet.</td></tr>`;

    // Marketplace Tables
    document.getElementById("adminMktListingsTable").innerHTML = mktData.listings.map((m) => `
      <tr><td><strong>${m.id}</strong></td><td>${window.FoodBridgeUI.escapeHtml(m.foodName)}</td><td>₹${m.discountedPrice.toFixed(2)}</td><td>${m.quantityAvailable}</td><td>${m.safePickupDeadline}</td><td>${m.isActive ? '<span class="badge badge-completed">Active</span>' : '<span class="badge badge-danger">Inactive</span>'}</td><td><button class="btn btn-secondary btn-sm" data-toggle-mkt="${m.id}">Toggle</button></td></tr>
    `).join("") || `<tr><td colspan="7" style="text-align:center;padding:24px;">No marketplace listings yet.</td></tr>`;

    document.querySelectorAll("[data-toggle-mkt]").forEach((b) => {
      b.addEventListener("click", async () => {
        await window.FoodBridgeAPI.toggleMarketplaceListing(b.dataset.toggleMkt);
        renderAdmin();
      });
    });

    document.getElementById("adminMktOrdersTable").innerHTML = mktData.orders.map((o) => `
      <tr><td><strong>${o.orderCode}</strong></td><td>${window.FoodBridgeUI.escapeHtml(o.foodName)}</td><td>${window.FoodBridgeUI.escapeHtml(o.buyerName)}</td><td>${window.FoodBridgeUI.escapeHtml(o.buyerContact)}</td><td>${o.quantity}</td><td>₹${o.totalAmount.toFixed(2)}</td><td><span class="badge badge-accepted">${o.status}</span></td></tr>
    `).join("") || `<tr><td colspan="7" style="text-align:center;padding:24px;">No pickup reservation orders yet.</td></tr>`;

    // Analytics Summary
    document.getElementById("adminAnalyticsSummary").innerHTML = `
      <h3>Platform Performance Report</h3>
      <p style="color:var(--ink-500);margin:8px 0 16px;">Live summary computed from MySQL tables.</p>
      <div style="display:grid;gap:8px;font-size:0.95rem;">
        <div><strong>Total Meals Rescued:</strong> ${stats.summary.totalMeals}</div>
        <div><strong>Completion Rate:</strong> ${stats.summary.totalDonations ? Math.round((stats.summary.completed / stats.summary.totalDonations) * 100) : 0}%</div>
        <div><strong>Active Marketplace Listings:</strong> ${mktData.listings.filter((l) => l.isActive).length}</div>
        <div><strong>Rescue Alerts Triggered:</strong> ${rescueAlerts.filter((a) => a.alertSent).length}</div>
      </div>
    `;

    // Notifications
    const notifs = await window.FoodBridgeUI.refreshNotificationBell(() => switchPanel("panel-notifications"));
    document.getElementById("adminNotificationsList").innerHTML = notifs && notifs.length
      ? notifs.map((n) => `<div style="padding:14px 18px;border-bottom:1px solid var(--border);"><strong>${window.FoodBridgeUI.escapeHtml(n.title)}</strong><p style="font-size:0.86rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(n.message)}</p></div>`).join("")
      : `<div class="empty-state">No notifications yet.</div>`;
  }

  await renderAdmin();
});
