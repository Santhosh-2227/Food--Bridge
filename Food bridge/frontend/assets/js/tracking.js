/**
 * ============================================================================
 * FoodBridge 5-Stage Tracking Module (Connected to MySQL Status History)
 * ============================================================================
 */

window.FoodBridgeTracking = {
  STAGES: [
    { key: "Pending", label: "1. Donation Submitted", desc: "Food listed & waiting for NGOs" },
    { key: "Request Sent", label: "2. Request Sent to NGOs", desc: "Notified nearby verified NGOs" },
    { key: "Accepted", label: "3. Accepted by NGO", desc: "Approved & assigned to NGO" },
    { key: "Collected", label: "4. Picked Up", desc: "Collected by NGO volunteer team" },
    { key: "Completed", label: "5. Delivered", desc: "Delivered safely to people in need" }
  ],

  renderStepper(currentStatus) {
    if (currentStatus === "Cancelled" || currentStatus === "Expired") {
      return `
        <div class="empty-state" style="margin:20px 0;border-color:#f5c2c0;background:var(--danger-bg);color:var(--danger-fg);">
          <strong>Donation Status: ${window.FoodBridgeUI ? window.FoodBridgeUI.escapeHtml(currentStatus) : currentStatus}</strong>
        </div>
      `;
    }

    const statusToStageIdx = {
      "Pending": 1,
      "Accepted": 2,
      "Ready for Pickup": 2,
      "Collected": 3,
      "Completed": 4
    };
    const activeIdx = statusToStageIdx[currentStatus] ?? 0;

    return `
      <div class="tracking-stepper">
        ${this.STAGES.map((stage, idx) => {
          const isDone = idx < activeIdx || (idx === activeIdx && currentStatus === "Completed");
          const isCurrent = idx === activeIdx && currentStatus !== "Completed";
          const cls = isDone ? "done" : isCurrent ? "current" : "";
          const icon = isDone ? "&#10003;" : idx + 1;
          return `
            <div class="track-step ${cls}">
              <div class="track-step-icon">${icon}</div>
              <h4>${stage.label}</h4>
              <p>${stage.desc}</p>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }
};

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("trackSearchForm");
  const resultBox = document.getElementById("trackResultBox");
  const recentList = document.getElementById("recentTrackIds");
  if (!form || !resultBox) return;

  async function showTracking(donationId) {
    try {
      const { donation, history } = await window.FoodBridgeAPI.trackDonation(donationId);
      const historyHtml = history && history.length
        ? `
          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
            <h4 style="margin-bottom:10px;font-size:0.95rem;">Status History</h4>
            <ul style="list-style:none;display:grid;gap:8px;font-size:0.86rem;color:var(--ink-700);">
              ${history.map((h) => `
                <li>
                  <strong>${window.FoodBridgeUI.escapeHtml(h.status)}</strong>
                  &mdash; ${window.FoodBridgeUI.escapeHtml(h.note)}
                  <span style="color:var(--ink-400);">(${window.FoodBridgeUI.escapeHtml(h.changedAt)})</span>
                </li>
              `).join("")}
            </ul>
          </div>
        `
        : "";

      const foodImg = window.FoodBridgeImages
        ? window.FoodBridgeImages.resolve(donation.foodName, donation.category, donation.foodImage)
        : "";

      resultBox.innerHTML = `
        <div class="card">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;margin-bottom:16px;">
            <div style="display:flex;align-items:center;gap:16px;">
              ${foodImg ? `<img src="${foodImg}" alt="${window.FoodBridgeUI.escapeHtml(donation.foodName)}" style="width:72px;height:72px;border-radius:14px;object-fit:cover;" />` : ""}
              <div>
                <span style="font-size:0.82rem;font-weight:700;color:var(--green-700);">TRACKING ID: ${window.FoodBridgeUI.escapeHtml(donation.id)}</span>
                <h2 style="margin-top:4px;">${window.FoodBridgeUI.escapeHtml(donation.foodName)}</h2>
              </div>
            </div>
            ${window.FoodBridgeUI.statusBadge(donation.status)}
          </div>
          ${window.FoodBridgeTracking.renderStepper(donation.status)}
          <div class="form-row" style="margin-top:18px;padding-top:18px;border-top:1px solid var(--border);">
            <div>
              <div style="font-size:0.82rem;color:var(--ink-500);">Donor</div>
              <strong>${window.FoodBridgeUI.escapeHtml(donation.donorName)}</strong>
            </div>
            <div>
              <div style="font-size:0.82rem;color:var(--ink-500);">Assigned NGO</div>
              <strong>${window.FoodBridgeUI.escapeHtml(donation.assignedNgoName || "Awaiting NGO Assignment")}</strong>
            </div>
            <div>
              <div style="font-size:0.82rem;color:var(--ink-500);">Quantity & Category</div>
              <strong>${window.FoodBridgeUI.escapeHtml(donation.quantity)} (${window.FoodBridgeUI.escapeHtml(donation.category)})</strong>
            </div>
            <div>
              <div style="font-size:0.82rem;color:var(--ink-500);">Pickup Location</div>
              <strong>${window.FoodBridgeUI.escapeHtml(donation.pickupLocation)}</strong>
            </div>
          </div>
          ${historyHtml}
        </div>
      `;
    } catch {
      resultBox.innerHTML = `
        <div class="empty-state">
          <h3>No donation found for "${window.FoodBridgeUI.escapeHtml(donationId)}"</h3>
          <p style="margin-top:8px;">Check the Donation ID and try again.</p>
        </div>
      `;
    }
  }

  try {
    const items = await window.FoodBridgeAPI.getRecentTrackingIds();
    if (recentList && items.length) {
      recentList.innerHTML = items
        .map((d) => `<button type="button" class="btn btn-secondary btn-sm" data-track-chip="${d.id}">${d.id} (${d.status})</button>`)
        .join("");
      recentList.querySelectorAll("[data-track-chip]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-track-chip");
          document.getElementById("trackIdInput").value = id;
          showTracking(id);
        });
      });
    }
    const params = new URLSearchParams(window.location.search);
    const initialId = params.get("id") || (items[0] ? items[0].id : "");
    if (initialId) {
      document.getElementById("trackIdInput").value = initialId;
      showTracking(initialId);
    } else {
      resultBox.innerHTML = `<div class="empty-state">Enter a Donation Tracking ID above to view live status.</div>`;
    }
  } catch (err) {
    resultBox.innerHTML = `<div class="empty-state">Unable to load tracking data: ${window.FoodBridgeUI.escapeHtml(err.message)}</div>`;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = document.getElementById("trackIdInput").value.trim();
    if (!val) {
      window.FoodBridgeUI.showToast("Please enter a Donation ID.", true);
      return;
    }
    showTracking(val);
  });
});
