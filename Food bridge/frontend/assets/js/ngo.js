/**
 * ============================================================================
 * FoodBridge NGO Portal Logic (All 9 Tabs, Requirements, Notifications)
 * ============================================================================
 */

document.addEventListener("DOMContentLoaded", async () => {
  const user = await window.FoodBridgeAuth.ensureAuth("ngo", "login.html");
  if (!user) return;

  document.getElementById("ngoUserName").textContent = user.name;
  document.getElementById("ngoOrgName").textContent = user.organization || "Verified NGO";

  // Populate inline profile & requirement defaults
  document.getElementById("npName").value = user.name || "";
  document.getElementById("npOrg").value = user.organization || "";
  document.getElementById("npEmail").value = user.email || "";
  document.getElementById("npPhone").value = user.phone || "";
  document.getElementById("npAddress").value = user.address || "";
  document.getElementById("reqLocation").value = user.address || "";
  document.getElementById("reqDate").value = new Date().toISOString().slice(0, 10);

  const links = document.querySelectorAll(".sidebar-link[data-panel]");
  const panels = document.querySelectorAll(".portal-panel");
  function switchPanel(panelId) {
    links.forEach((l) => l.classList.toggle("active", l.dataset.panel === panelId));
    panels.forEach((p) => p.classList.toggle("active", p.id === panelId));
  }
  links.forEach((l) => l.addEventListener("click", () => switchPanel(l.dataset.panel)));
  document.getElementById("goBrowseBtn")?.addEventListener("click", () => switchPanel("panel-browse"));

  const doLogout = () => window.FoodBridgeAuth.logoutAndRedirect("login.html");
  document.getElementById("topLogoutBtn")?.addEventListener("click", doLogout);
  document.getElementById("sidebarLogoutBtn")?.addEventListener("click", doLogout);

  const modal = document.getElementById("foodDetailModal");
  const modalBody = document.getElementById("foodModalBody");
  let activeDonationId = null;
  document.getElementById("closeFoodModal")?.addEventListener("click", () => modal.classList.remove("open"));

  // Inline Profile Save
  document.getElementById("ngoProfileForm")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!window.FoodBridgeUI.validateForm(this)) return;
    try {
      const updated = await window.FoodBridgeAPI.updateProfile({
        name: document.getElementById("npName").value.trim(),
        organization: document.getElementById("npOrg").value.trim(),
        phone: document.getElementById("npPhone").value.trim(),
        address: document.getElementById("npAddress").value.trim()
      });
      document.getElementById("ngoUserName").textContent = updated.name;
      document.getElementById("ngoOrgName").textContent = updated.organization;
      window.FoodBridgeUI.showToast("NGO profile updated!");
    } catch (err) {
      window.FoodBridgeUI.showToast(err.message, true);
    }
  });

  // Post Requirement Form
  document.getElementById("postReqForm")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!window.FoodBridgeUI.validateForm(this)) return;
    try {
      const res = await window.FoodBridgeAPI.createRequirement({
        category: document.getElementById("reqCategory").value,
        foodItem: document.getElementById("reqFoodItem").value.trim(),
        requiredQuantity: document.getElementById("reqQty").value.trim(),
        peopleToServe: Number(document.getElementById("reqPeople").value),
        location: document.getElementById("reqLocation").value.trim(),
        requiredDate: document.getElementById("reqDate").value,
        description: document.getElementById("reqDesc").value.trim()
      });
      this.reset();
      document.getElementById("reqLocation").value = user.address || "";
      document.getElementById("reqDate").value = new Date().toISOString().slice(0, 10);
      window.FoodBridgeUI.celebrate("Requirement Published!", res.message);
      await renderPortal();
    } catch (err) {
      window.FoodBridgeUI.showToast(err.message, true);
    }
  });

  document.getElementById("ngoMarkAllReadBtn")?.addEventListener("click", async () => {
    await window.FoodBridgeAPI.markAllNotificationsRead();
    window.FoodBridgeUI.showToast("All notifications marked as read.");
    renderNotifications();
  });

  async function renderNotifications() {
    const notifs = await window.FoodBridgeUI.refreshNotificationBell(() => switchPanel("panel-notifications"));
    const fullList = document.getElementById("ngoNotificationsList");
    const miniList = document.getElementById("ngoOverviewNotifs");
    if (!notifs || !notifs.length) {
      fullList.innerHTML = `<div class="empty-state">No notifications yet.</div>`;
      miniList.innerHTML = `<p style="color:var(--ink-500);font-size:0.88rem;">No notifications yet.</p>`;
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

    miniList.innerHTML = notifs.slice(0, 4).map((n) => `
      <div style="padding:10px 12px;border-radius:10px;background:var(--cream-50);border:1px solid var(--border);">
        <strong style="font-size:0.86rem;">${window.FoodBridgeUI.escapeHtml(n.title)}</strong>
        <div style="font-size:0.78rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(n.message)}</div>
      </div>
    `).join("");
  }

  async function renderPortal() {
    const [available, myRequests, postedReqs] = await Promise.all([
      window.FoodBridgeAPI.getDonations({ availableOnly: true }),
      window.FoodBridgeAPI.getRequests(),
      window.FoodBridgeAPI.getRequirements().catch(() => [])
    ]);

    const search = (document.getElementById("ngoSearchInput")?.value || "").toLowerCase();
    const catFilter = document.getElementById("ngoCategoryFilter")?.value || "";
    const minServings = Number(document.getElementById("ngoMinServingsFilter")?.value || 0);
    const expiryDate = document.getElementById("ngoExpiryFilter")?.value || "";

    const filteredAvailable = available.filter((d) => {
      const matchCat = !catFilter || d.category === catFilter;
      const matchServings = !minServings || Number(d.servings) >= minServings;
      const matchExpiry = !expiryDate || (d.expiryTime && d.expiryTime.slice(0, 10) >= expiryDate);
      const matchSearch =
        !search ||
        d.foodName.toLowerCase().includes(search) ||
        d.pickupLocation.toLowerCase().includes(search) ||
        d.donorName.toLowerCase().includes(search);
      return matchCat && matchServings && matchExpiry && matchSearch;
    });

    const acceptedActive = myRequests.filter(
      (r) => r.requestStatus === "Accepted" && ["Accepted", "Ready for Pickup", "Collected"].includes(r.donationStatus)
    ).length;
    const completedList = myRequests.filter((r) => r.donationStatus === "Completed");

    document.getElementById("kpiAvailableCount").textContent = available.length;
    document.getElementById("kpiMyRequests").textContent = myRequests.length;
    document.getElementById("kpiInTransit").textContent = acceptedActive;
    document.getElementById("kpiCompletedNgo").textContent = completedList.length;
    document.getElementById("kpiNgoPeopleHelped").textContent = completedList.length * 40;

    // Overview Available Preview
    const overviewList = document.getElementById("ngoOverviewAvailableList");
    if (!available.length) {
      overviewList.innerHTML = `<p style="color:var(--ink-500);font-size:0.88rem;">No available donations right now.</p>`;
    } else {
      overviewList.innerHTML = available.slice(0, 3).map((d) => {
        const img = window.FoodBridgeImages.resolve(d.foodName, d.category, d.foodImage);
        return `
          <div style="display:flex;align-items:center;gap:12px;padding:10px;border:1px solid var(--border);border-radius:12px;">
            <img class="food-thumb-sm" src="${img}" alt="" />
            <div style="flex:1;">
              <strong style="font-size:0.92rem;">${window.FoodBridgeUI.escapeHtml(d.foodName)}</strong>
              <div style="font-size:0.78rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(d.quantity)} &bull; ${window.FoodBridgeUI.escapeHtml(d.pickupLocation)}</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-claim-id="${d.id}">Request</button>
          </div>
        `;
      }).join("");
      overviewList.querySelectorAll("[data-claim-id]").forEach((b) => b.addEventListener("click", () => openFoodModal(b.dataset.claimId)));
    }

    // Browse Grid
    const grid = document.getElementById("availableFoodGrid");
    if (!filteredAvailable.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>No available surplus food matching your filters</h3></div>`;
    } else {
      grid.innerHTML = filteredAvailable.map((d) => {
        const img = window.FoodBridgeImages.resolve(d.foodName, d.category, d.foodImage);
        return `
          <div class="food-card">
            <img class="food-card-img" src="${img}" alt="${window.FoodBridgeUI.escapeHtml(d.foodName)}" />
            <div class="food-card-top">
              <span class="badge badge-completed">${window.FoodBridgeUI.escapeHtml(d.category)}</span>
              <span style="font-size:0.78rem;font-weight:700;color:var(--ink-500);">${d.id}</span>
            </div>
            <h3>${window.FoodBridgeUI.escapeHtml(d.foodName)}</h3>
            <p style="font-size:0.86rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(d.description)}</p>
            <div class="food-meta-list">
              <div class="food-meta-item"><strong>Donor:</strong> ${window.FoodBridgeUI.escapeHtml(d.donorName)}</div>
              <div class="food-meta-item"><strong>Quantity:</strong> ${window.FoodBridgeUI.escapeHtml(d.quantity)}</div>
              <div class="food-meta-item"><strong>Pickup:</strong> ${window.FoodBridgeUI.escapeHtml(d.pickupLocation)}</div>
              <div class="food-meta-item"><strong>Expires:</strong> ${window.FoodBridgeUI.escapeHtml(d.expiryTime)}</div>
            </div>
            <div style="display:flex;gap:8px;margin-top:auto;padding-top:8px;">
              <button class="btn btn-secondary btn-sm" data-view-id="${d.id}" style="flex:1;">Details</button>
              <button class="btn btn-primary btn-sm" data-claim-id="${d.id}" style="flex:1;">Request Food</button>
            </div>
          </div>
        `;
      }).join("");
      grid.querySelectorAll("[data-view-id], [data-claim-id]").forEach((b) => {
        b.addEventListener("click", () => openFoodModal(b.dataset.viewId || b.dataset.claimId));
      });
    }

    // My Requests Table
    const reqBody = document.getElementById("ngoRequestsTable");
    if (!myRequests.length) {
      reqBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--ink-500);">You have not requested any food yet.</td></tr>`;
    } else {
      reqBody.innerHTML = myRequests.map((r) => {
        let nextAction = "";
        if (r.requestStatus === "Accepted" && (r.donationStatus === "Accepted" || r.donationStatus === "Ready for Pickup")) {
          nextAction = `<button class="btn btn-primary btn-sm" data-advance-id="${r.donationId}" data-next="Collected">Mark Picked Up</button>`;
        } else if (r.requestStatus === "Accepted" && r.donationStatus === "Collected") {
          nextAction = `<button class="btn btn-primary btn-sm" data-advance-id="${r.donationId}" data-next="Completed">Mark Delivered</button>`;
        }
        const badgeStatus = r.requestStatus === "Accepted" ? r.donationStatus : r.requestStatus;
        return `
          <tr>
            <td><strong>${window.FoodBridgeUI.escapeHtml(r.id)}</strong><div style="font-size:0.78rem;color:var(--ink-500);">${r.donationId}</div></td>
            <td><strong>${window.FoodBridgeUI.escapeHtml(r.foodName)}</strong><div style="font-size:0.8rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(r.donorName)}</div></td>
            <td>${window.FoodBridgeUI.escapeHtml(r.pickupLocation)}</td>
            <td>${window.FoodBridgeUI.escapeHtml(r.requestedAt)}</td>
            <td>${window.FoodBridgeUI.statusBadge(badgeStatus)}</td>
            <td>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <a href="../track.html?id=${encodeURIComponent(r.donationId)}" class="btn btn-secondary btn-sm">Track</a>
                ${nextAction}
              </div>
            </td>
          </tr>
        `;
      }).join("");
      reqBody.querySelectorAll("[data-advance-id]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.FoodBridgeAPI.updateDonationStatus(btn.dataset.advanceId, btn.dataset.next);
          if (btn.dataset.next === "Completed") {
            window.FoodBridgeUI.celebrate("Meal Delivered!", "Another meal delivered. Thank you for being part of this journey!");
          } else {
            window.FoodBridgeUI.showToast(`Donation updated to ${btn.dataset.next}!`);
          }
          await renderPortal();
        });
      });
    }

    // Received Food History Table
    const recBody = document.getElementById("ngoReceivedTable");
    if (!completedList.length) {
      recBody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:32px;color:var(--ink-500);">No completed deliveries yet.</td></tr>`;
    } else {
      recBody.innerHTML = completedList.map((r) => `
        <tr>
          <td><strong>${r.donationId}</strong></td>
          <td>${window.FoodBridgeUI.escapeHtml(r.foodName)}</td>
          <td>${window.FoodBridgeUI.escapeHtml(r.donorName)}</td>
          <td>${window.FoodBridgeUI.escapeHtml(r.pickupLocation)}</td>
          <td>${window.FoodBridgeUI.statusBadge("Completed")}</td>
        </tr>
      `).join("");
    }

    // Posted Requirements List
    const reqListEl = document.getElementById("ngoPostedReqsList");
    if (!postedReqs.length) {
      reqListEl.innerHTML = `<p style="color:var(--ink-500);font-size:0.88rem;">You have not posted any food requirements yet.</p>`;
    } else {
      reqListEl.innerHTML = postedReqs.map((r) => `
        <div style="padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--cream-50);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${window.FoodBridgeUI.escapeHtml(r.foodItem)} (${window.FoodBridgeUI.escapeHtml(r.requiredQuantity)})</strong>
            <span class="badge badge-accepted">${r.status}</span>
          </div>
          <div style="font-size:0.8rem;color:var(--ink-500);margin-top:4px;">For ${r.peopleToServe} people &bull; By ${r.requiredDate}</div>
          ${r.responses && r.responses.length ? `
            <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);font-size:0.8rem;">
              <strong>Donor Responses (${r.responses.length}):</strong>
              ${r.responses.map((resp) => `<div>&bull; <strong>${window.FoodBridgeUI.escapeHtml(resp.donorName)}:</strong> ${window.FoodBridgeUI.escapeHtml(resp.message)}</div>`).join("")}
            </div>
          ` : `<div style="font-size:0.78rem;color:var(--ink-400);margin-top:6px;">Waiting for donor responses...</div>`}
        </div>
      `).join("");
    }

    // My Impact Panel
    document.getElementById("ngoImpactPanel").innerHTML = `
      <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);">
        <div class="kpi-card"><div><div class="kpi-label">Food Batches Received</div><div class="kpi-value">${completedList.length}</div></div><div class="kpi-icon">&#127834;</div></div>
        <div class="kpi-card"><div><div class="kpi-label">Active Requests</div><div class="kpi-value">${myRequests.length}</div></div><div class="kpi-icon">&#128203;</div></div>
        <div class="kpi-card"><div><div class="kpi-label">Estimated People Helped</div><div class="kpi-value">${completedList.length * 40}</div></div><div class="kpi-icon">&#128154;</div></div>
      </div>
    `;

    await renderNotifications();
  }

  async function openFoodModal(donationId) {
    activeDonationId = donationId;
    const { donation: d } = await window.FoodBridgeAPI.trackDonation(activeDonationId);
    const img = window.FoodBridgeImages.resolve(d.foodName, d.category, d.foodImage);
    modalBody.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <img src="${img}" alt="" style="width:100%;height:180px;object-fit:cover;border-radius:12px;" />
        <div>
          <span class="badge badge-completed">${window.FoodBridgeUI.escapeHtml(d.category)}</span>
          <h3 style="margin-top:8px;">${window.FoodBridgeUI.escapeHtml(d.foodName)}</h3>
          <p style="font-size:0.9rem;color:var(--ink-500);margin-top:4px;">${window.FoodBridgeUI.escapeHtml(d.description)}</p>
        </div>
        <div style="background:var(--cream-100);padding:14px;border-radius:10px;font-size:0.9rem;display:grid;gap:6px;">
          <div><strong>Donation ID:</strong> ${window.FoodBridgeUI.escapeHtml(d.id)}</div>
          <div><strong>Donor:</strong> ${window.FoodBridgeUI.escapeHtml(d.donorName)}</div>
          <div><strong>Quantity:</strong> ${window.FoodBridgeUI.escapeHtml(d.quantity)}</div>
          <div><strong>Expiry Time:</strong> ${window.FoodBridgeUI.escapeHtml(d.expiryTime)}</div>
          ${d.safePickupDeadline ? `<div><strong>Safe Pickup Deadline:</strong> ${window.FoodBridgeUI.escapeHtml(d.safePickupDeadline)}</div>` : ""}
          <div><strong>Pickup Address:</strong> ${window.FoodBridgeUI.escapeHtml(d.pickupLocation)}</div>
        </div>
        <div class="form-group" style="margin-bottom:4px;">
          <label class="form-label" for="pickupNotesInput">Pickup / Volunteer Note</label>
          <input id="pickupNotesInput" class="form-control" value="Volunteer team ready for scheduled pickup." />
        </div>
        <button id="confirmRequestBtn" class="btn btn-primary">Submit Food Request</button>
      </div>
    `;
    modal.classList.add("open");

    document.getElementById("confirmRequestBtn").addEventListener("click", async () => {
      try {
        const notes = document.getElementById("pickupNotesInput").value.trim();
        await window.FoodBridgeAPI.createRequest(activeDonationId, notes);
        modal.classList.remove("open");
        window.FoodBridgeUI.showToast("Request submitted! Pending admin approval.");
        await renderPortal();
        switchPanel("panel-requests");
      } catch (err) {
        window.FoodBridgeUI.showToast(err.message, true);
      }
    });
  }

  document.getElementById("ngoSearchInput")?.addEventListener("input", renderPortal);
  document.getElementById("ngoCategoryFilter")?.addEventListener("change", renderPortal);
  document.getElementById("ngoMinServingsFilter")?.addEventListener("input", renderPortal);
  document.getElementById("ngoExpiryFilter")?.addEventListener("change", renderPortal);

  await renderPortal();
});
