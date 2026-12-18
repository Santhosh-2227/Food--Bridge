/**
 * ============================================================================
 * FoodBridge Discounted Food Marketplace Logic
 * ============================================================================
 */

document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("marketplaceGrid");
  const modal = document.getElementById("mktOrderModal");
  const summary = document.getElementById("mktOrderSummary");

  document.getElementById("closeMktOrderModal")?.addEventListener("click", () => modal.classList.remove("open"));

  async function renderMarketplace() {
    const search = document.getElementById("mktSearchInput")?.value.trim() || "";
    const category = document.getElementById("mktCategoryFilter")?.value || "";
    try {
      const listings = await window.FoodBridgeAPI.getMarketplaceListings({ search, category });
      if (!listings.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>No safe discounted surplus listings right now</h3>
            <p style="margin-top:6px;">Listings appear automatically when unaccepted safe food is rescued before its pickup deadline.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = listings.map((item) => {
        const img = window.FoodBridgeImages.resolve(item.foodName, item.category, item.foodImage);
        return `
          <div class="food-card">
            <img class="food-card-img" src="${img}" alt="${window.FoodBridgeUI.escapeHtml(item.foodName)}" />
            <div class="food-card-top">
              <span class="badge badge-completed">${window.FoodBridgeUI.escapeHtml(item.category)}</span>
              <span style="font-size:0.78rem;font-weight:700;color:var(--ink-500);">${item.id}</span>
            </div>
            <h3>${window.FoodBridgeUI.escapeHtml(item.foodName)}</h3>
            <p style="font-size:0.86rem;color:var(--ink-500);">${window.FoodBridgeUI.escapeHtml(item.description)}</p>
            <div style="display:flex;align-items:baseline;gap:10px;">
              <strong style="font-size:1.3rem;color:var(--green-700);">₹${item.discountedPrice.toFixed(2)}</strong>
              <span style="text-decoration:line-through;color:var(--ink-400);font-size:0.9rem;">₹${item.originalPrice.toFixed(2)}</span>
            </div>
            <div class="food-meta-list">
              <div class="food-meta-item"><strong>Available:</strong> ${item.quantityAvailable} portions</div>
              <div class="food-meta-item"><strong>Pickup:</strong> ${window.FoodBridgeUI.escapeHtml(item.pickupLocation)}</div>
              <div class="food-meta-item"><strong>Safe Deadline:</strong> ${window.FoodBridgeUI.escapeHtml(item.safePickupDeadline)}</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-reserve-id="${item.id}" style="margin-top:auto;">Reserve for Pickup</button>
          </div>
        `;
      }).join("");

      grid.querySelectorAll("[data-reserve-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = listings.find((l) => l.id === btn.dataset.reserveId);
          if (!item) return;
          document.getElementById("moListingCode").value = item.id;
          document.getElementById("moQty").max = item.quantityAvailable;
          summary.innerHTML = `
            <div style="background:var(--cream-100);padding:12px;border-radius:10px;font-size:0.9rem;">
              <strong>${window.FoodBridgeUI.escapeHtml(item.foodName)}</strong><br />
              Price: ₹${item.discountedPrice.toFixed(2)} / portion &bull; Max: ${item.quantityAvailable}
            </div>
          `;
          modal.classList.add("open");
        });
      });
    } catch {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">Unable to load marketplace listings.</div>`;
    }
  }

  document.getElementById("mktOrderForm")?.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!window.FoodBridgeUI.validateForm(this)) return;
    try {
      const res = await window.FoodBridgeAPI.reserveMarketplaceOrder(
        document.getElementById("moListingCode").value,
        {
          buyerName: document.getElementById("moBuyerName").value.trim(),
          buyerContact: document.getElementById("moBuyerContact").value.trim(),
          quantity: Number(document.getElementById("moQty").value)
        }
      );
      modal.classList.remove("open");
      this.reset();
      window.FoodBridgeUI.celebrate("Pickup Reserved!", res.message);
      renderMarketplace();
    } catch (err) {
      window.FoodBridgeUI.showToast(err.message, true);
    }
  });

  document.getElementById("mktSearchInput")?.addEventListener("input", renderMarketplace);
  document.getElementById("mktCategoryFilter")?.addEventListener("change", renderMarketplace);

  await renderMarketplace();
});
