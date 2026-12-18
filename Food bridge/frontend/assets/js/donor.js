/**
 * ============================================================================
 * FoodBridge Donor Portal Logic (All 8 Tabs, Rescue Alerts, Requirements, Bell)
 * ============================================================================
 */

document.addEventListener("DOMContentLoaded", async () => {
  const user = await window.FoodBridgeAuth.ensureAuth("donor", "login.html");
  if (!user) return;

  document.getElementById("donorUserName").textContent = user.name;
  document.getElementById("donorOrgName").textContent = user.organization || "Verified Donor";

  // Populate inline profile
  document.getElementById("dpName").value = user.name || "";
  document.getElementById("dpOrg").value = user.organization || "";
  document.getElementById("dpEmail").value = user.email || "";
  document.getElementById("dpPhone").value = user.phone || "";
  document.getElementById("dpAddress").value = user.address || "";
  document.getElementById("pickupLocation").value = user.address || "";

  const prepInput = document.getElementById("prepDate");
  const expInput = document.getElementById("expiryTime");
  const deadlineInput = document.getElementById("safePickupDeadline");
  if (prepInput) prepInput.value = new Date().toISOString().slice(0, 10);
  if (expInput) {
    const later = new Date(Date.now() + 6 * 3600 * 1000);
    expInput.value = `${later.toISOString().slice(0, 10)}T${later.toTimeString().slice(0, 5)}`;
  }
  if (deadlineInput) {
    const dl = new Date(Date.now() + 4 * 3600 * 1000);
    deadlineInput.value = `${dl.toISOString().slice(0, 10)}T${dl.toTimeString().slice(0, 5)}`;
  }

  // Live food image matcher & custom upload
  let uploadedImageData = "";
  const foodNameEl = document.getElementById("foodName");
  const foodCatEl = document.getElementById("foodCategory");
  const previewEl = document.getElementById("foodImagePreview");
  const uploadEl = document.getElementById("foodImageUpload");

  function updatePreviewImage() {
    if (!previewEl) return;
    previewEl.src = window.FoodBridgeImages.resolve(
      foodNameEl?.value || "",
      foodCatEl?.value || "",
      uploadedImageData
    );
  }
  foodNameEl?.addEventListener("input", () => { if (!uploadedImageData) updatePreviewImage(); });
  foodCatEl?.addEventListener("change", () => { if (!uploadedImageData) updatePreviewImage(); });
  uploadEl?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      uploadedImageData = String(reader.result || "");
      updatePreviewImage();
      window.FoodBridgeUI.showToast("Custom food photo attached.");
    };
    reader.readAsDataURL(file);
  });

  // Sidebar navigation
  const links = document.querySelectorAll(".sidebar-link[data-panel]");
  const panels = document.querySelectorAll(".portal-panel");
  function switchPanel(panelId) {
    links.forEach((l) => l.classList.toggle("active", l.dataset.panel === panelId));
    panels.forEach((p) => p.classList.toggle("active", p.id === panelId));
  }
  links.forEach((l) => l.addEventListener("click", () => switchPanel(l.dataset.panel)));
  document.getElementById("quickAddBtn")?.addEventListener("click", () => switchPanel("panel-add"));

  const doLogout = () => window.FoodBridgeAuth.logoutAndRedirect("login.html");
  document.getElementById("topLogoutBtn")?.addEventListener("click", doLogout);
  document.getElementById("sidebarLogoutBtn")?.addEventListener("click", doLogout);

  // Rescue Marketplace Modal
  const rmModal = document.getElementById("rescueMarketplaceModal");
  document.getElementById("closeRescueMktModal")?.addEventListener("click", () => rmModal.classList.remove("open"));
  document.getElementById("rescueMarketplaceForm")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!window.FoodBridgeUI.validateForm(this)) return;
    try {
      const res = await window.FoodBridgeAPI.listFromDonation({
        donationId: document.getElementById("rmDonationId").value,
        originalPrice: Number(document.getElementById("rmOrigPrice").value),
        discountedPrice: Number(document.getElementById("rmDiscPrice").value),
        quantityAvailable: Number(document.getElementById("rmQty").value)
      });
      rmModal.classList.remove("open");
      window.FoodBridgeUI.celebrate("Listed on Marketplace!", `${res.message} (${res.listingCode})`);
      renderDashboard();
    } catch (err) {
      window.FoodBridgeUI.showToast(err.message, true);
    }
  });

  // Inline Profile Save
  document.getElementById("donorProfileForm")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!window.FoodBridgeUI.validateForm(this)) return;
    try {
      const updated = await window.FoodBridgeAPI.updateProfile({
        name: document.getElementById("dpName").value.trim(),
        organization: document.getElementById("dpOrg").value.trim(),
        phone: document.getElementById("dpPhone").value.trim(),
        address: document.getElementById("dpAddress").value.trim()
      });
      document.getElementById("donorUserName").textContent = updated.name;
      document.getElementById("donorOrgName").textContent = updated.organization;
      window.FoodBridgeUI.showToast("Profile updated successfully!");
    } catch (err) {
      window.FoodBridgeUI.showToast(err.message, true);
    }
  });

  document.getElementById("markAllNotifsReadBtn")?.addEventListener("click", async () => {
    await window.FoodBridgeAPI.markAllNotificationsRead();
    window.FoodBridgeUI.showToast("All notifications marked as read.");
    renderNotifications();
  });

  async function renderNotifications() {
    const notifs = await window.FoodBridgeUI.refreshNotificationBell(() => switchPanel("panel-notifications"));
    const fullList = document.getElementById("donorNotificationsList");
    const miniList = document.getElementById("overviewRecentNotifs");
    if (!notifs || !notifs.length) {
      fullList.innerHTML = `<div class="empty-state">No notifications yet.</div>`;
      miniList.innerHTML = `<div style="color:var(--ink-500);">No notifications yet.</div>`;
      return;
    }
    fullList.innerHTML = notifs.map((n) => `
      <div style="padding:14px 18px;border-bottom:1px solid var(--border);background:${n.isRead ? "var(--white)" : "var(--green-50)"};display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <strong>${window.FoodBridgeUI.escapeHtml(n.title)}</strong>
          <p style="font-size:0.88rem;color:var(--ink-500);margin-top:2px;">${window.FoodBridgeUI.escapeHtml(n.message)}</p>
          <span style="font-size:0.76rem;color:var(--ink-400);">${window.FoodBridgeUI.escapeHtml(n.createdAt)}</span>
        </div>
        ${!n.isRead ? `<button type="button" class="btn btn-secondary btn-sm" data-read-notif="${n.id}">Mark Read</button>` : `<span style="font-size:0.78rem;color:var(--ink-400);">Read</span>`}
      </div>
    `).join("");
    fullList.querySelectorAll("[data-read-notif]").forEach((b) => {
      b.addEventListener("click", async () => {
        await window.FoodBridgeAPI.markNotificationRead(b.dataset.readNotif);
        renderNotifications();
      });
    });

    miniList.innerHTML = `<strong>Recent Notifications</strong>` + notifs.slice(0, 3).map((n) => `
      <div style="padding:8px 10px;border-radius:8px;background:var(--cream-50);border:1px solid var(--border);">
        <strong>${window.FoodBridgeUI.escapeHtml(n.title)}</strong>
        <div style="font-size:0.78rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(n.message)}</div>
      </div>
    `).join("");
  }

  async function renderDashboard() {
    const [donations, rescueAlerts, requirements] = await Promise.all([
      window.FoodBridgeAPI.getDonations(),
      window.FoodBridgeAPI.getRescueAlerts().catch(() => []),
      window.FoodBridgeAPI.getRequirements().catch(() => [])
    ]);

    const statusFilter = document.getElementById("donorStatusFilter")?.value || "";
    const filtered = statusFilter ? donations.filter((d) => d.status === statusFilter) : donations;

    const totalMeals = donations.filter((d) => !["Cancelled", "Expired"].includes(d.status)).reduce((s, d) => s + (Number(d.servings) || 0), 0);
    const activeCount = donations.filter((d) => ["Accepted", "Ready for Pickup", "Collected"].includes(d.status)).length;
    const pendingCount = donations.filter((d) => d.status === "Pending").length;
    const completedCount = donations.filter((d) => d.status === "Completed").length;

    document.getElementById("kpiTotalDonations").textContent = donations.length;
    document.getElementById("kpiTotalMeals").textContent = totalMeals;
    document.getElementById("kpiActiveDonations").textContent = activeCount;
    document.getElementById("kpiPendingDonations").textContent = pendingCount;
    document.getElementById("kpiCompletedDonations").textContent = completedCount;

    // Food Rescue Halfway Alerts Banner
    const triggeredAlerts = rescueAlerts.filter((a) => a.alertSent && a.status === "Pending" && a.rescueAction !== "Listed_Marketplace");
    const rescueBanner = document.getElementById("rescueAlertsBanner");
    if (triggeredAlerts.length) {
      rescueBanner.innerHTML = triggeredAlerts.map((a) => `
        <div class="card" style="background:var(--warning-bg);border-color:#f3c68f;margin-bottom:10px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
          <div>
            <strong style="color:var(--warning-fg);">Food Rescue Alert: ${window.FoodBridgeUI.escapeHtml(a.foodName)} (${a.donationId})</strong>
            <div style="font-size:0.86rem;color:var(--ink-700);">Halfway point (${a.halfwayAt}) reached with no NGO claim. List in Discounted Marketplace before ${a.safePickupDeadline || a.expiryTime}?</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-open-mkt="${a.donationId}">List in Marketplace</button>
        </div>
      `).join("");
      rescueBanner.querySelectorAll("[data-open-mkt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          document.getElementById("rmDonationId").value = btn.dataset.openMkt;
          rmModal.classList.add("open");
        });
      });
    } else {
      rescueBanner.innerHTML = "";
    }

    // Latest donation card
    const highlight = document.getElementById("latestDonationHighlight");
    if (donations.length) {
      const latest = donations[0];
      const img = window.FoodBridgeImages.resolve(latest.foodName, latest.category, latest.foodImage);
      highlight.innerHTML = `
        <div class="featured-donation-card">
          <img src="${img}" alt="${window.FoodBridgeUI.escapeHtml(latest.foodName)}" />
          <div>
            <span style="font-size:0.78rem;text-transform:uppercase;letter-spacing:0.06em;color:#a8f0c6;font-weight:700;">Your Latest Donation &bull; ${latest.id}</span>
            <h2 style="font-size:1.35rem;margin:4px 0;">${window.FoodBridgeUI.escapeHtml(latest.foodName)}</h2>
            <p style="font-size:0.88rem;color:#d6eadf;margin-bottom:12px;">${window.FoodBridgeUI.escapeHtml(latest.quantity)} &bull; Expires: ${window.FoodBridgeUI.escapeHtml(latest.expiryTime)}</p>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              ${window.FoodBridgeUI.statusBadge(latest.status)}
              <button type="button" class="btn btn-sm" style="background:var(--white);color:#0b2e1f;" data-track-id="${latest.id}">Track Order &rarr;</button>
            </div>
          </div>
        </div>
      `;
      highlight.querySelector("[data-track-id]")?.addEventListener("click", () => openTrack(latest.id));
    } else {
      highlight.innerHTML = `<div class="empty-state">No donations submitted yet. Click "+ Donate Food" to make your first impact!</div>`;
    }

    // NGO Food Requirements feed
    const reqListEl = document.getElementById("donorNgoRequirementsList");
    const openReqs = requirements.filter((r) => r.status === "Open");
    if (!openReqs.length) {
      reqListEl.innerHTML = `<p style="color:var(--ink-500);font-size:0.88rem;">No open NGO food requirements at the moment.</p>`;
    } else {
      reqListEl.innerHTML = openReqs.slice(0, 4).map((r) => `
        <div style="padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--cream-50);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong>${window.FoodBridgeUI.escapeHtml(r.ngoName)} needs ${window.FoodBridgeUI.escapeHtml(r.foodItem)}</strong>
            <span class="badge badge-pending">${window.FoodBridgeUI.escapeHtml(r.requiredQuantity)}</span>
          </div>
          <div style="font-size:0.82rem;color:var(--ink-500);margin:4px 0 8px;">For ${r.peopleToServe} people &bull; ${window.FoodBridgeUI.escapeHtml(r.location)} &bull; By ${r.requiredDate}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-resp-req="${r.id}">I Can Fulfil This</button>
        </div>
      `).join("");
      reqListEl.querySelectorAll("[data-resp-req]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            await window.FoodBridgeAPI.respondRequirement(
              btn.dataset.respReq,
              `We can help fulfil this requirement. Contact ${user.phone}.`
            );
            window.FoodBridgeUI.showToast("Response sent to the NGO!");
          } catch (err) {
            window.FoodBridgeUI.showToast(err.message, true);
          }
        });
      });
    }

    // My Donations Table
    const tbody = document.getElementById("donorDonationsTable");
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--ink-500);">No donations match this filter.</td></tr>`;
    } else {
      tbody.innerHTML = filtered.map((d) => {
        const img = window.FoodBridgeImages.resolve(d.foodName, d.category, d.foodImage);
        const canMarkReady = d.status === "Accepted";
        const canCancel = d.status === "Pending" || d.status === "Accepted";
        return `
          <tr>
            <td><strong>${window.FoodBridgeUI.escapeHtml(d.id)}</strong></td>
            <td>
              <div style="display:flex;align-items:center;gap:12px;">
                <img class="food-thumb-sm" src="${img}" alt="${window.FoodBridgeUI.escapeHtml(d.foodName)}" />
                <div><strong>${window.FoodBridgeUI.escapeHtml(d.foodName)}</strong><div style="font-size:0.78rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(d.category)}</div></div>
              </div>
            </td>
            <td>${window.FoodBridgeUI.escapeHtml(d.quantity)}</td>
            <td><div>${window.FoodBridgeUI.escapeHtml(d.expiryTime)}</div>${d.safePickupDeadline ? `<div style="font-size:0.76rem;color:var(--ink-500);">Pickup by: ${d.safePickupDeadline}</div>` : ""}</td>
            <td>${window.FoodBridgeUI.escapeHtml(d.assignedNgoName || "—")}</td>
            <td>${window.FoodBridgeUI.statusBadge(d.status)}</td>
            <td>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn btn-secondary btn-sm" data-track-id="${d.id}">Track</button>
                ${canMarkReady ? `<button class="btn btn-primary btn-sm" data-ready-id="${d.id}">Mark Ready</button>` : ""}
                ${canCancel ? `<button class="btn btn-danger btn-sm" data-cancel-id="${d.id}">Cancel</button>` : ""}
              </div>
            </td>
          </tr>
        `;
      }).join("");
    }

    // My Impact Panel
    const ngosHelped = new Set(donations.filter((d) => d.assignedNgoName).map((d) => d.assignedNgoName)).size;
    document.getElementById("donorImpactPanel").innerHTML = `
      <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);">
        <div class="kpi-card"><div><div class="kpi-label">Meals Donated</div><div class="kpi-value">${totalMeals}</div></div><div class="kpi-icon">&#127858;</div></div>
        <div class="kpi-card"><div><div class="kpi-label">Successful Deliveries</div><div class="kpi-value">${completedCount}</div></div><div class="kpi-icon">&#10004;</div></div>
        <div class="kpi-card"><div><div class="kpi-label">NGOs Helped</div><div class="kpi-value">${ngosHelped}</div></div><div class="kpi-icon">&#127968;</div></div>
      </div>
    `;

    tbody.querySelectorAll("[data-track-id]").forEach((btn) => {
      btn.addEventListener("click", () => openTrack(btn.dataset.trackId));
    });
    tbody.querySelectorAll("[data-ready-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await window.FoodBridgeAPI.updateDonationStatus(btn.dataset.readyId, "Ready for Pickup");
        window.FoodBridgeUI.showToast("Status updated to Ready for Pickup!");
        renderDashboard();
      });
    });
    tbody.querySelectorAll("[data-cancel-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await window.FoodBridgeAPI.cancelDonation(btn.dataset.cancelId);
        window.FoodBridgeUI.showToast("Donation cancelled.");
        renderDashboard();
      });
    });

    await renderNotifications();
  }

  async function openTrack(id) {
    const { donation, history } = await window.FoodBridgeAPI.trackDonation(id);
    const img = window.FoodBridgeImages.resolve(donation.foodName, donation.category, donation.foodImage);
    document.getElementById("donorTrackContainer").innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
          <div style="display:flex;align-items:center;gap:14px;">
            <img class="food-thumb-sm" src="${img}" alt="" style="width:60px;height:60px;" />
            <div><span style="font-size:0.8rem;font-weight:700;color:var(--green-700);">${donation.id}</span><h3>${window.FoodBridgeUI.escapeHtml(donation.foodName)}</h3></div>
          </div>
          ${window.FoodBridgeUI.statusBadge(donation.status)}
        </div>
        ${window.FoodBridgeTracking.renderStepper(donation.status)}
        ${history && history.length ? `
          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);font-size:0.85rem;">
            <strong>Timeline Log:</strong>
            <ul style="list-style:none;margin-top:8px;display:grid;gap:6px;">
              ${history.map((h) => `<li><strong>${window.FoodBridgeUI.escapeHtml(h.status)}</strong> &mdash; ${window.FoodBridgeUI.escapeHtml(h.note)} <span style="color:var(--ink-400);">(${h.changedAt})</span></li>`).join("")}
            </ul>
          </div>
        ` : ""}
      </div>
    `;
    switchPanel("panel-track");
  }

  document.getElementById("inlineTrackForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = document.getElementById("inlineTrackInput").value.trim();
    if (val) openTrack(val).catch((err) => window.FoodBridgeUI.showToast(err.message, true));
  });

  document.getElementById("donorStatusFilter")?.addEventListener("change", renderDashboard);

  document.getElementById("addDonationForm")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!window.FoodBridgeUI.validateForm(this)) {
      window.FoodBridgeUI.showToast("Please complete all required fields.", true);
      return;
    }

    const servingsVal = Number(document.getElementById("servingsCount").value);
    const foodNameVal = document.getElementById("foodName").value.trim();
    const catVal = document.getElementById("foodCategory").value;
    const resolvedImg = window.FoodBridgeImages.resolve(foodNameVal, catVal, uploadedImageData);

    try {
      const created = await window.FoodBridgeAPI.createDonation({
        foodName: foodNameVal,
        category: catVal,
        quantity: `${servingsVal} meals (${document.getElementById("foodWeight").value.trim()})`,
        servings: servingsVal,
        prepDate: document.getElementById("prepDate").value,
        expiryTime: document.getElementById("expiryTime").value,
        safePickupDeadline: document.getElementById("safePickupDeadline").value,
        pickupLocation: document.getElementById("pickupLocation").value.trim(),
        description: document.getElementById("foodDescription").value.trim(),
        instructions: document.getElementById("foodInstructions").value.trim(),
        foodImage: resolvedImg
      });
      this.reset();
      uploadedImageData = "";
      if (prepInput) prepInput.value = new Date().toISOString().slice(0, 10);
      updatePreviewImage();
      window.FoodBridgeUI.celebrate(
        "Thank You for Sharing Food!",
        `Donation ${created.id} has been submitted and shared with nearby NGOs.`
      );
      await renderDashboard();
      switchPanel("panel-donations");
    } catch (err) {
      window.FoodBridgeUI.showToast(err.message, true);
    }
  });

  await renderDashboard();
});
