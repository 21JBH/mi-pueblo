/* ==========================================================================
   LÓGICA DEL PANEL ADMINISTRADOR (DASHBOARD + POS + OMS + CATÁLOGO)
   ========================================================================== */
(function () {
  const cfg = window.TEMPLATE_CONFIG;
  const store = window.AppStore;
  if (!cfg || !store) return;

  let currentView = "dashboard";
  let posCategory = "all";
  let posSearch = "";
  let posCart = [];
  let posServiceType = "Salón";
  let posPayment = "Efectivo";
  let omsFilter = "all";
  let omsSearch = "";

  const formatMoney = (n) =>
    `${store.getBrand().currency || "$"} ${Math.round(Number(n) || 0).toLocaleString("es-CO")}`;
  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const timeAgo = (iso) => {
    const mins = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 60) return `Hace ${mins} min`;
    return `Hace ${Math.floor(mins / 60)} h`;
  };

  function showToast(msg) {
    const t = document.getElementById("admin-toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function hydrateBrand() {
    const brand = store.getBrand();
    document.title = `Panel Admin · POS & OMS — ${brand.name}`;
    document.querySelectorAll("[data-brand='name']").forEach((el) => {
      el.textContent = brand.name;
    });
    const iconBox = document.querySelector(".sidebar-brand-icon");
    if (iconBox) {
      if (brand.logoUrl) {
        iconBox.innerHTML = `<img src="${brand.logoUrl}" alt="${brand.name}" />`;
      } else {
        iconBox.textContent = brand.logoEmoji || "🍟";
      }
    }
  }

  /* --- NAVEGACIÓN ENTRE MÓDULOS --- */
  const viewTitles = {
    dashboard: "Dashboard General",
    pos: "Punto de Venta (POS)",
    oms: "Pedidos Delivery (OMS)",
    catalog: "Catálogo / Menú",
    settings: "Configuración del Negocio",
  };

  function switchView(viewName) {
    currentView = viewName;
    document.getElementById("topbar-title").textContent = viewTitles[viewName] || "Panel Admin";
    document.querySelectorAll(".nav-item-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === viewName);
    });
    document.querySelectorAll(".admin-view").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
    document.getElementById("admin-sidebar").classList.remove("open");
    renderAll();
  }

  document.querySelectorAll(".nav-item-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });
  document.getElementById("quick-go-pos").addEventListener("click", () => switchView("pos"));
  document.getElementById("dash-go-oms").addEventListener("click", () => switchView("oms"));
  document.getElementById("sidebar-mobile-toggle").addEventListener("click", () => {
    document.getElementById("admin-sidebar").classList.toggle("open");
  });

  /* --- 1. RENDER DASHBOARD --- */
  function renderDashboard() {
    const orders = store.getOrders();
    const validOrders = orders.filter((o) => o.status !== "cancelado");
    const totalSales = validOrders.reduce((acc, o) => acc + o.total, 0);
    const activeOrders = orders.filter((o) => ["nuevo", "preparando", "listo"].includes(o.status));
    const deliveredOrders = orders.filter((o) => o.status === "entregado");
    const avgTicket = validOrders.length ? totalSales / validOrders.length : 0;

    document.getElementById("dashboard-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Ventas de Hoy</div>
        <div class="kpi-value">${formatMoney(totalSales)}</div>
        <div class="kpi-sub">${validOrders.length} pedidos válidos</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pedidos en Curso</div>
        <div class="kpi-value">${activeOrders.length}</div>
        <div class="kpi-sub">${orders.filter((o) => o.status === "nuevo").length} por aceptar</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Ticket Promedio</div>
        <div class="kpi-value">${formatMoney(avgTicket)}</div>
        <div class="kpi-sub">POS + Carta Digital</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Entregados</div>
        <div class="kpi-value">${deliveredOrders.length}</div>
        <div class="kpi-sub">Órdenes completadas</div>
      </div>
    `;

    // Últimos pedidos
    document.getElementById("dash-recent-tbody").innerHTML = orders
      .slice(0, 6)
      .map(
        (o) => `
        <tr>
          <td><strong>${o.id}</strong><div style="font-size:0.7rem;color:#78716c">${timeAgo(o.createdAt)}</div></td>
          <td><strong>${esc(o.customerName)}</strong><div style="font-size:0.7rem;color:#78716c">${esc(o.source)} · ${esc(o.serviceType)}</div></td>
          <td><span class="status-pill status-${o.status}">${o.status}</span></td>
          <td><strong>${formatMoney(o.total)}</strong></td>
        </tr>
      `
      )
      .join("");

    // Ventas por canal
    const bySource = { "POS Caja": 0, "Carta Digital": 0 };
    validOrders.forEach((o) => {
      bySource[o.source] = (bySource[o.source] || 0) + o.total;
    });
    document.getElementById("dash-channels").innerHTML = Object.entries(bySource)
      .map(([name, val]) => {
        const pct = totalSales ? Math.round((val / totalSales) * 100) : 0;
        return `
          <div class="channel-bar-row">
            <div class="channel-bar-meta">
              <span>${name}</span>
              <span>${formatMoney(val)} (${pct}%)</span>
            </div>
            <div class="channel-bar-track">
              <div class="channel-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    // Top Platos
    const counts = {};
    validOrders.forEach((o) => {
      o.items.forEach((it) => {
        counts[it.name] = (counts[it.name] || 0) + it.qty;
      });
    });
    const top = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    document.getElementById("dash-top-dishes").innerHTML = top.length
      ? top
          .map(
            ([name, qty]) => `
            <div style="display:flex;justify-content:space-between;padding:0.45rem 0;border-bottom:1px solid #f5f5f4;font-size:0.82rem">
              <span>${name}</span>
              <strong>${qty} und.</strong>
            </div>
          `
          )
          .join("")
      : `<div style="font-size:0.8rem;color:#78716c">Sin ventas registradas aún.</div>`;
  }

  /* --- 2. RENDER POS --- */
  function renderPosCategories() {
    const cats = [{ id: "all", label: "Todos" }, ...cfg.categories];
    const wrap = document.getElementById("pos-cats");
    wrap.innerHTML = cats
      .map(
        (c) => `
        <button type="button" class="pos-cat-btn ${c.id === posCategory ? "active" : ""}" data-pos-cat="${c.id}">
          ${c.label}
        </button>
      `
      )
      .join("");

    wrap.querySelectorAll("[data-pos-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        posCategory = btn.dataset.posCat;
        renderPosCategories();
        renderPosGrid();
      });
    });
  }

  function renderPosGrid() {
    const q = posSearch.trim().toLowerCase();
    const list = store.getProducts().filter((p) => {
      const okCat = posCategory === "all" || p.category === posCategory;
      const okQ = !q || p.name.toLowerCase().includes(q);
      return q ? okQ : okCat;
    });

    const grid = document.getElementById("pos-grid");
    grid.innerHTML = list
      .map(
        (p) => `
        <article class="pos-card ${p.available === false ? "unavailable" : ""}" data-pos-add="${p.id}">
          <img class="pos-card-img" src="${p.image}" alt="${p.name}" />
          <div class="pos-card-name">${p.name}</div>
          <div class="pos-card-foot">
            <span class="pos-card-price">${formatMoney(p.price)}</span>
            <button type="button" class="pos-quick-add" aria-label="Agregar">+</button>
          </div>
        </article>
      `
      )
      .join("");

    grid.querySelectorAll("[data-pos-add]").forEach((card) => {
      card.addEventListener("click", () => {
        const prod = store.getProducts().find((p) => p.id === card.dataset.posAdd);
        if (!prod || prod.available === false) return;
        const existing = posCart.find((i) => i.productId === prod.id);
        if (existing) existing.qty++;
        else {
          posCart.push({
            productId: prod.id,
            name: prod.name,
            unitPrice: prod.price,
            qty: 1,
            creams: [],
            extras: [],
            notes: "",
          });
        }
        renderPosTicket();
      });
    });
  }

  function getPosTotal() {
    return posCart.reduce((acc, i) => acc + i.unitPrice * i.qty, 0);
  }

  function updateCashChange() {
    const total = getPosTotal();
    const received = Number(document.getElementById("pos-cash-received").value || 0);
    const change = Math.max(0, received - total);
    document.getElementById("pos-change-label").textContent = `Vuelto: ${formatMoney(change)}`;
  }

  function renderPosTicket() {
    const box = document.getElementById("pos-ticket-items");
    const total = getPosTotal();
    document.getElementById("pos-total-val").textContent = formatMoney(total);
    document.getElementById("pos-charge-btn").disabled = posCart.length === 0;
    updateCashChange();

    if (posCart.length === 0) {
      box.innerHTML = `<div style="text-align:center;color:#78716c;padding:2.5rem 1rem;font-size:0.82rem">Toca cualquier plato para agregarlo al ticket de caja.</div>`;
      return;
    }

    box.innerHTML = posCart
      .map(
        (item, idx) => `
        <div class="pos-line-item">
          <div>
            <div class="pos-line-name">${item.qty}x ${item.name}</div>
            <div class="pos-line-meta">${formatMoney(item.unitPrice)} c/u</div>
          </div>
          <div style="display:flex;align-items:center;gap:0.45rem">
            <strong style="font-size:0.82rem">${formatMoney(item.unitPrice * item.qty)}</strong>
            <button type="button" class="btn-secondary" style="height:26px;padding:0 0.45rem" data-pos-dec="${idx}">−</button>
            <button type="button" class="btn-secondary" style="height:26px;padding:0 0.45rem" data-pos-inc="${idx}">+</button>
          </div>
        </div>
      `
      )
      .join("");

    box.querySelectorAll("[data-pos-dec]").forEach((b) => {
      b.addEventListener("click", () => {
        const i = Number(b.dataset.posDec);
        if (posCart[i].qty > 1) posCart[i].qty--;
        else posCart.splice(i, 1);
        renderPosTicket();
      });
    });

    box.querySelectorAll("[data-pos-inc]").forEach((b) => {
      b.addEventListener("click", () => {
        posCart[Number(b.dataset.posInc)].qty++;
        renderPosTicket();
      });
    });
  }

  document.getElementById("pos-search").addEventListener("input", (e) => {
    posSearch = e.target.value;
    renderPosGrid();
  });

  document.querySelectorAll("#pos-service-tabs .service-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      posServiceType = btn.dataset.service;
      document.querySelectorAll("#pos-service-tabs .service-tab").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      const input = document.getElementById("pos-table-address");
      if (posServiceType === "Salón") {
        input.placeholder = "N° de Mesa";
        input.value = "Mesa 1";
      } else if (posServiceType === "Para llevar") {
        input.placeholder = "Recojo en barra";
        input.value = "Recojo en barra";
      } else {
        input.placeholder = "Dirección de entrega";
        input.value = "";
      }
    });
  });

  document.querySelectorAll("#pos-payment-pills .pay-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      posPayment = btn.dataset.pay;
      document.querySelectorAll("#pos-payment-pills .pay-pill").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      document.getElementById("pos-cash-row").style.display =
        posPayment === "Efectivo" ? "flex" : "none";
    });
  });

  document.getElementById("pos-cash-received").addEventListener("input", updateCashChange);

  document.getElementById("pos-charge-btn").addEventListener("click", () => {
    if (posCart.length === 0) return;
    const total = getPosTotal();
    const customerName = document.getElementById("pos-customer-name").value.trim() || "Cliente Caja";
    const tableOrAddress = document.getElementById("pos-table-address").value.trim() || "Barra";
    const cashReceived =
      posPayment === "Efectivo"
        ? Number(document.getElementById("pos-cash-received").value || total)
        : total;

    const order = store.createOrder({
      source: "POS Caja",
      serviceType: posServiceType,
      tableOrAddress,
      customerName,
      paymentMethod: posPayment,
      status: "preparando", // Ventas de caja entran directo a cocina
      items: JSON.parse(JSON.stringify(posCart)),
      total,
      cashReceived,
    });

    posCart = [];
    document.getElementById("pos-customer-name").value = "";
    document.getElementById("pos-cash-received").value = "";
    renderPosTicket();
    renderAll();
    openReceiptModal(order);
    showToast(`✅ Venta ${order.id} enviada a Cocina (OMS)`);
  });

  /* --- 3. RENDER OMS (KANBAN 3 COLUMNAS ACTIVAS + TABLA HISTORIAL ENTREGADOS) --- */
  const OMS_COLUMNS = [
    { key: "nuevo", label: "🔔 Nuevos", next: "preparando", nextLabel: "Aceptar → Cocina" },
    { key: "preparando", label: "🔥 En Cocina", next: "listo", nextLabel: "Marcar Listo ✓" },
    { key: "listo", label: "✅ Listos", next: "entregado", nextLabel: "Entregar Pedido" },
  ];

  function renderOms() {
    const deliveryOrders = store
      .getOrders()
      .filter((o) => o.serviceType === "Delivery" || o.source === "Carta Digital");
    const pendingCount = deliveryOrders.filter((o) => o.status === "nuevo").length;
    const badge = document.getElementById("oms-pending-badge");
    badge.textContent = String(pendingCount);
    badge.style.display = pendingCount > 0 ? "grid" : "none";

    const q = omsSearch.trim().toLowerCase();
    const filtered = deliveryOrders.filter((o) => {
      if (o.status === "cancelado") return false;
      const okFilter = omsFilter === "all" || o.source === omsFilter;
      const okQ =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.tableOrAddress.toLowerCase().includes(q);
      return okFilter && okQ;
    });

    const board = document.getElementById("oms-board");
    board.innerHTML = OMS_COLUMNS.map((col) => {
      const colOrders = filtered.filter((o) => o.status === col.key);
      return `
        <div class="oms-col">
          <div class="oms-col-head">
            <span class="oms-col-title">${col.label}</span>
            <span class="oms-col-count">${colOrders.length}</span>
          </div>
          <div class="oms-cards-list">
            ${
              colOrders.length
                ? colOrders
                    .map(
                      (o) => `
                  <article class="oms-card">
                    <div class="oms-card-top">
                      <span class="oms-order-id">${o.id}</span>
                      <span class="oms-time">${timeAgo(o.createdAt)}</span>
                    </div>
                    <div class="oms-badges">
                      <span class="oms-tag ${o.source === "Carta Digital" ? "web" : ""}">${o.source}</span>
                      <span class="oms-tag">${o.serviceType}</span>
                      <span class="oms-tag">${o.paymentMethod}</span>
                    </div>
                    <div class="oms-customer">${esc(o.customerName)}</div>
                    <div class="oms-address">📍 ${esc(o.tableOrAddress)}</div>
                    <div class="oms-items-preview">
                      ${o.items
                        .map(
                          (it) =>
                            `<div><strong>${it.qty}x</strong> ${esc(it.name)}${
                              it.notes ? ` <span style="color:#78716c">(${esc(it.notes)})</span>` : ""
                            }</div>`
                        )
                        .join("")}
                    </div>
                    <div class="oms-card-foot">
                      <span>Total</span>
                      <strong>${formatMoney(o.total)}</strong>
                    </div>
                    <div class="oms-actions">
                      ${
                        col.next
                          ? `<button type="button" class="oms-action-main" data-oms-advance="${o.id}" data-next="${col.next}">${col.nextLabel}</button>`
                          : `<span style="font-size:0.72rem;font-weight:700;color:#059669;flex:1;align-self:center">✓ Completado</span>`
                      }
                      <button type="button" class="oms-action-icon" title="Ver comanda" data-oms-receipt="${o.id}">🖨️</button>
                      ${
                        col.key !== "entregado"
                          ? `<button type="button" class="oms-action-icon" title="Cancelar" data-oms-cancel="${o.id}">✕</button>`
                          : ""
                      }
                    </div>
                  </article>
                `
                    )
                    .join("")
                : `<div style="text-align:center;color:#a8a29e;font-size:0.76rem;padding:1.5rem 0.5rem">Sin pedidos en esta etapa</div>`
            }
          </div>
        </div>
      `;
    }).join("");

    board.querySelectorAll("[data-oms-advance]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.updateOrderStatus(btn.dataset.omsAdvance, btn.dataset.next);
        renderAll();
        showToast(`Pedido ${btn.dataset.omsAdvance} movido a "${btn.dataset.next}"`);
      });
    });

    board.querySelectorAll("[data-oms-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.updateOrderStatus(btn.dataset.omsCancel, "cancelado");
        renderAll();
        showToast(`Pedido ${btn.dataset.omsCancel} cancelado`);
      });
    });

    board.querySelectorAll("[data-oms-receipt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = store.getOrders().find((o) => o.id === btn.dataset.omsReceipt);
        if (order) openReceiptModal(order);
      });
    });

    // Renderizar Tabla de Historial de Entregados abajo
    const delivered = filtered.filter((o) => o.status === "entregado");
    const delCountEl = document.getElementById("oms-delivered-count");
    if (delCountEl) delCountEl.textContent = String(delivered.length);

    const delTbody = document.getElementById("oms-delivered-tbody");
    if (delTbody) {
      delTbody.innerHTML = delivered.length
        ? delivered
            .map(
              (o) => `
              <tr>
                <td>
                  <strong>${o.id}</strong>
                  <div style="font-size:0.72rem;color:#78716c">${new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · ${timeAgo(o.createdAt)}</div>
                </td>
                <td>
                  <strong>${esc(o.customerName)}</strong>
                  <div style="font-size:0.72rem;color:#78716c">📍 ${esc(o.tableOrAddress)}</div>
                </td>
                <td>
                  <span class="oms-tag ${o.source === "Carta Digital" ? "web" : ""}">${esc(o.source)}</span>
                  <div style="font-size:0.72rem;color:#57534e;margin-top:0.2rem">${esc(o.paymentMethod)}</div>
                </td>
                <td style="font-size:0.76rem">
                  ${o.items.map((it) => `<div><strong>${it.qty}x</strong> ${esc(it.name)}</div>`).join("")}
                </td>
                <td><strong>${formatMoney(o.total)}</strong></td>
                <td>
                  <button type="button" class="btn-secondary" style="height:30px;padding:0 0.65rem;font-size:0.74rem" data-hist-receipt="${o.id}">🖨️ Ver</button>
                </td>
              </tr>
            `
            )
            .join("")
        : `<tr><td colspan="6" style="text-align:center;color:#a8a29e;padding:1.5rem">Aún no hay pedidos delivery entregados.</td></tr>`;

      delTbody.querySelectorAll("[data-hist-receipt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const order = store.getOrders().find((o) => o.id === btn.dataset.histReceipt);
          if (order) openReceiptModal(order);
        });
      });
    }
  }

  document.querySelectorAll("#oms-filter-pills .pos-cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      omsFilter = btn.dataset.filter;
      document.querySelectorAll("#oms-filter-pills .pos-cat-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      renderOms();
    });
  });

  document.getElementById("oms-search").addEventListener("input", (e) => {
    omsSearch = e.target.value;
    renderOms();
  });

  /* --- 4. CATÁLOGO MANAGER --- */
  function renderCatalogManager() {
    const tbody = document.getElementById("catalog-tbody");
    const catMap = Object.fromEntries(cfg.categories.map((c) => [c.id, c.label]));
    tbody.innerHTML = store
      .getProducts()
      .map(
        (p) => `
        <tr>
          <td>
            <div class="cat-prod-cell">
              <img src="${p.image}" alt="${p.name}" />
              <div>
                <strong>${p.name}</strong>
                <div style="font-size:0.72rem;color:#78716c">${p.description.slice(0, 56)}...</div>
              </div>
            </div>
          </td>
          <td>${catMap[p.category] || p.category}</td>
          <td><strong>${formatMoney(p.price)}</strong></td>
          <td>
            <button type="button" class="toggle-avail-btn ${p.available === false ? "off" : "on"}" data-toggle-prod="${p.id}">
              ${p.available === false ? "Agotado" : "Disponible"}
            </button>
          </td>
          <td>
            <div style="display:flex;gap:0.4rem;align-items:center;flex-wrap:wrap">
              <button type="button" class="btn-secondary" style="height:30px;padding:0 0.65rem;font-size:0.74rem" data-edit-prod="${p.id}">Editar</button>
              <button type="button" class="btn-secondary" style="height:30px;padding:0 0.65rem;font-size:0.74rem;color:#dc2626;border-color:#fecaca;background:#fef2f2" data-delete-prod="${p.id}">Eliminar</button>
            </div>
          </td>
        </tr>
      `
      )
      .join("");

    tbody.querySelectorAll("[data-toggle-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.toggleProductAvailability(btn.dataset.toggleProd);
        renderAll();
        showToast("Disponibilidad actualizada en POS y Carta Digital");
      });
    });

    tbody.querySelectorAll("[data-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = store.getProducts().find((p) => p.id === btn.dataset.editProd);
        if (prod) openProductFormModal(prod);
      });
    });

    tbody.querySelectorAll("[data-delete-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = store.getProducts().find((p) => p.id === btn.dataset.deleteProd);
        if (!prod) return;
        if (!window.confirm(`¿Seguro que deseas eliminar "${prod.name}" del catálogo?`)) return;
        store.deleteProduct(prod.id);
        renderAll();
        showToast(`🗑️ "${prod.name}" eliminado del catálogo`);
      });
    });
  }

  const prodFormModal = document.getElementById("product-form-modal");
  const pfCat = document.getElementById("pf-cat");
  pfCat.innerHTML = cfg.categories.map((c) => `<option value="${c.id}">${c.label}</option>`).join("");

  function openProductFormModal(prod = null) {
    document.getElementById("prod-modal-title").textContent = prod ? "Editar Plato" : "Nuevo Plato";
    document.getElementById("pf-id").value = prod ? prod.id : "";
    document.getElementById("pf-name").value = prod ? prod.name : "";
    document.getElementById("pf-cat").value = prod ? prod.category : cfg.categories[0].id;
    document.getElementById("pf-price").value = prod ? prod.price : 25;
    document.getElementById("pf-image").value = prod ? prod.image : "assets/images/dish-classic.jpg";
    document.getElementById("pf-desc").value = prod ? prod.description : "";
    prodFormModal.classList.add("open");
  }

  document.getElementById("btn-new-product").addEventListener("click", () => openProductFormModal());
  document.getElementById("btn-close-prod-modal").addEventListener("click", () => {
    prodFormModal.classList.remove("open");
  });

  document.getElementById("pf-image-preset")?.addEventListener("change", (e) => {
    if (e.target.value) {
      document.getElementById("pf-image").value = e.target.value;
    }
  });

  document.getElementById("pf-image-upload")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast("☁️ Subiendo imagen...");
      const url = await store.uploadMediaFile(file, "products");
      document.getElementById("pf-image").value = url;
      showToast("✅ Imagen subida correctamente");
    } catch {
      showToast("⚠️ Error al subir la imagen");
    }
  });

  document.getElementById("product-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("pf-id").value || `plato-${Date.now()}`;
    store.upsertProduct({
      id,
      name: document.getElementById("pf-name").value.trim(),
      category: document.getElementById("pf-cat").value,
      price: Number(document.getElementById("pf-price").value),
      image: document.getElementById("pf-image").value,
      description: document.getElementById("pf-desc").value.trim(),
      featured: true,
    });
    prodFormModal.classList.remove("open");
    renderAll();
    showToast("✅ Catálogo guardado y sincronizado");
  });

  /* --- 5. CONFIGURACIÓN COMPLETA (NEGOCIO, TEXTOS, FOTOS Y TEMA) --- */
  const PHOTO_SLOTS = [
    { key: "hero1", label: "Portada Hero — Plato 1" },
    { key: "hero2", label: "Portada Hero — Plato 2" },
    { key: "hero3", label: "Portada Hero — Plato 3" },
    { key: "about1", label: "Nosotros — Foto Collage 1" },
    { key: "about2", label: "Nosotros — Foto Collage 2" },
    { key: "about3", label: "Nosotros — Foto Collage 3" },
    { key: "diffPortrait", label: "Diferencial — Foto Central" },
    { key: "deliveryBg", label: "Delivery — Fondo Banner" },
  ];

  let draftPhotos = {};

  document.querySelectorAll("#settings-tabs [data-stab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.stab;
      document.querySelectorAll("#settings-tabs [data-stab]").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      document.querySelectorAll(".settings-panel").forEach((p) => {
        p.classList.toggle("active", p.id === `stab-${tab}`);
      });
    });
  });

  function renderPhotoSlots() {
    const grid = document.getElementById("photos-config-grid");
    if (!grid) return;
    grid.innerHTML = PHOTO_SLOTS.map(
      (slot) => `
      <div class="photo-slot-card">
        <img class="photo-slot-thumb" id="thumb-${slot.key}" src="${draftPhotos[slot.key] || ""}" alt="${slot.label}" />
        <div class="photo-slot-body">
          <div class="photo-slot-title">${slot.label}</div>
          <div class="photo-slot-controls">
            <input
              type="text"
              class="field-input"
              style="height:34px;font-size:0.75rem"
              data-photo-url="${slot.key}"
              value="${draftPhotos[slot.key] || ""}"
              placeholder="URL o ruta de imagen"
            />
            <label class="btn-secondary" style="height:34px;padding:0 0.7rem;font-size:0.74rem;cursor:pointer;white-space:nowrap">
              📁 Subir
              <input type="file" accept="image/*" data-photo-file="${slot.key}" style="display:none" />
            </label>
          </div>
        </div>
      </div>
    `
    ).join("");

    grid.querySelectorAll("[data-photo-url]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.photoUrl;
        draftPhotos[key] = inp.value.trim();
        const thumb = document.getElementById(`thumb-${key}`);
        if (thumb) thumb.src = draftPhotos[key];
      });
    });

    grid.querySelectorAll("[data-photo-file]").forEach((fileInp) => {
      fileInp.addEventListener("change", async () => {
        const file = fileInp.files?.[0];
        if (!file) return;
        const key = fileInp.dataset.photoFile;
        try {
          const uploadedUrl = await store.uploadMediaFile(file, "site");
          draftPhotos[key] = uploadedUrl;
          const thumb = document.getElementById(`thumb-${key}`);
          const urlInp = grid.querySelector(`[data-photo-url="${key}"]`);
          if (thumb) thumb.src = uploadedUrl;
          if (urlInp) urlInp.value = uploadedUrl;
          showToast("📸 Foto cargada. Pulsa «Guardar Todo» para publicar.");
        } catch {
          showToast("⚠️ No se pudo cargar la imagen.");
        }
      });
    });
  }

  function renderSettings() {
    const b = store.getBrand();
    const s = store.getSiteContent();

    document.getElementById("cfg-name").value = b.name || "";
    document.getElementById("cfg-subtitle").value = b.subtitle || "";
    document.getElementById("cfg-currency").value = b.currency || "S/";
    document.getElementById("cfg-phone").value = b.phoneDisplay || "";
    document.getElementById("cfg-wa").value = b.whatsappNumber || "";
    document.getElementById("cfg-nequi").value = b.nequiNumber || "";
    document.getElementById("cfg-key").value = b.transferKey || "";
    document.getElementById("cfg-email").value = b.email || "";
    document.getElementById("cfg-address").value = b.address || "";
    document.getElementById("cfg-hours").value = b.hours || "";
    document.getElementById("cfg-sla").value = b.deliverySla || "";
    document.getElementById("cfg-ig-handle").value = b.instagramHandle || "";
    document.getElementById("cfg-ig-url").value = b.instagramUrl || "";
    document.getElementById("cfg-tt-url").value = b.tiktokUrl || "";
    document.getElementById("cfg-fb-url").value = b.facebookUrl || "";
    document.getElementById("cfg-bot-name").value = b.assistantName || "";
    document.getElementById("cfg-bot-greet").value = b.assistantGreeting || "";
    document.getElementById("cfg-menu-sub").value = b.menuSubtitle || "";

    document.getElementById("txt-hero-title").value = s.texts.heroTitle || "";
    document.getElementById("txt-hero-tagline").value = s.texts.heroTagline || "";
    document.getElementById("txt-about-badge").value = s.texts.aboutBadge || "";
    document.getElementById("txt-about-title").value = s.texts.aboutTitle || "";
    document.getElementById("txt-about-p1").value = s.texts.aboutP1 || "";
    document.getElementById("txt-about-p2").value = s.texts.aboutP2 || "";
    document.getElementById("txt-banner-title").value = s.texts.transitionBannerTitle || "";
    document.getElementById("txt-delivery-title").value = s.texts.deliveryTitle || "";
    document.getElementById("txt-delivery-desc").value = s.texts.deliveryDesc || "";

    document.getElementById("cfg-logo-emoji").value = b.logoEmoji || "🍟";
    document.getElementById("cfg-logo-url").value = b.logoUrl || "";
    const logoPrev = document.getElementById("preview-logo-img");
    if (b.logoUrl) {
      logoPrev.src = b.logoUrl;
      logoPrev.style.display = "block";
    } else {
      logoPrev.style.display = "none";
    }

    document.getElementById("theme-purple").value = s.theme.purpleDeep || "#1c0827";
    document.getElementById("theme-gold").value = s.theme.gold || "#ffb800";
    document.getElementById("theme-cream").value = s.theme.creamBg || "#fbf6ee";

    draftPhotos = { ...s.photos };
    renderPhotoSlots();
    store.applyThemeColors();
  }

  document.getElementById("upload-logo-file")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploadedUrl = await store.uploadMediaFile(file, "brand");
      document.getElementById("cfg-logo-url").value = uploadedUrl;
      const prev = document.getElementById("preview-logo-img");
      prev.src = uploadedUrl;
      prev.style.display = "block";
      showToast("🖼️ Logo cargado. Pulsa «Guardar Todo» para aplicar.");
    } catch {
      showToast("⚠️ No se pudo cargar el logo.");
    }
  });

  document.getElementById("btn-save-settings").addEventListener("click", async () => {
    try {
      store.saveBrand({
        name: document.getElementById("cfg-name").value.trim() || "TU MARCA",
        subtitle: document.getElementById("cfg-subtitle").value.trim(),
        currency: document.getElementById("cfg-currency").value.trim() || "S/",
        phoneDisplay: document.getElementById("cfg-phone").value.trim(),
        whatsappNumber: document.getElementById("cfg-wa").value.trim(),
        nequiNumber: document.getElementById("cfg-nequi").value.trim(),
        transferKey: document.getElementById("cfg-key").value.trim(),
        email: document.getElementById("cfg-email").value.trim(),
        address: document.getElementById("cfg-address").value.trim(),
        hours: document.getElementById("cfg-hours").value.trim(),
        deliverySla: document.getElementById("cfg-sla").value.trim(),
        instagramHandle: document.getElementById("cfg-ig-handle").value.trim(),
        instagramUrl: document.getElementById("cfg-ig-url").value.trim(),
        tiktokUrl: document.getElementById("cfg-tt-url").value.trim(),
        facebookUrl: document.getElementById("cfg-fb-url").value.trim(),
        assistantName: document.getElementById("cfg-bot-name").value.trim(),
        assistantGreeting: document.getElementById("cfg-bot-greet").value.trim(),
        menuSubtitle: document.getElementById("cfg-menu-sub").value.trim(),
        logoEmoji: document.getElementById("cfg-logo-emoji").value.trim() || "🍟",
        logoUrl: document.getElementById("cfg-logo-url").value.trim(),
      });

      store.saveSiteContent({
        texts: {
          heroTitle: document.getElementById("txt-hero-title").value.trim(),
          heroTagline: document.getElementById("txt-hero-tagline").value.trim(),
          aboutBadge: document.getElementById("txt-about-badge").value.trim(),
          aboutTitle: document.getElementById("txt-about-title").value.trim(),
          aboutP1: document.getElementById("txt-about-p1").value.trim(),
          aboutP2: document.getElementById("txt-about-p2").value.trim(),
          transitionBannerTitle: document.getElementById("txt-banner-title").value.trim(),
          deliveryTitle: document.getElementById("txt-delivery-title").value.trim(),
          deliveryDesc: document.getElementById("txt-delivery-desc").value.trim(),
        },
        photos: { ...draftPhotos },
        theme: {
          purpleDeep: document.getElementById("theme-purple").value,
          gold: document.getElementById("theme-gold").value,
          creamBg: document.getElementById("theme-cream").value,
        },
      });

      store.applyThemeColors();
      hydrateBrand();
      renderAll();
      await store.saveSettingsToApi();
      showToast("✅ Toda la configuración se guardó y sincronizó en la web");
    } catch {
      showToast("⚠️ Alguna foto es muy pesada para almacenamiento local. Usa una imagen más ligera o URL.");
    }
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    store.resetAllDemoData();
    store.applyThemeColors();
    hydrateBrand();
    renderAll();
    showToast("🔄 Datos y fotos demo restaurados");
  });

  /* --- MODAL TICKET / COMANDA --- */
  const receiptModal = document.getElementById("receipt-modal");

  function openReceiptModal(order) {
    const brand = store.getBrand();
    const change = Math.max(0, (order.cashReceived || order.total) - order.total);
    document.getElementById("receipt-printable").innerHTML = `
      <div style="text-align:center">
        <strong style="font-size:1.1rem">${brand.name}</strong><br />
        <span>${brand.address}</span><br />
        <span>COMANDA / TICKET #${order.id}</span>
      </div>
      <div class="thermal-divider"></div>
      <div>Fecha: ${new Date(order.createdAt).toLocaleString()}</div>
      <div>Canal: ${esc(order.source)} (${esc(order.serviceType)})</div>
      <div>Cliente: ${esc(order.customerName)}</div>
      <div>Destino: ${esc(order.tableOrAddress)}</div>
      <div>Pago: ${esc(order.paymentMethod)}</div>
      <div class="thermal-divider"></div>
      ${order.items
        .map(
          (it) => `
          <div style="display:flex;justify-content:space-between">
            <span>${it.qty}x ${esc(it.name)}</span>
            <span>${formatMoney(it.unitPrice * it.qty)}</span>
          </div>
          ${it.extras?.length ? `<div style="font-size:0.74rem;padding-left:10px">+ ${it.extras.map((e) => esc(e.name)).join(", ")}</div>` : ""}
          ${it.notes ? `<div style="font-size:0.74rem;padding-left:10px">Nota: ${esc(it.notes)}</div>` : ""}
        `
        )
        .join("")}
      <div class="thermal-divider"></div>
      <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:0.95rem">
        <span>TOTAL</span>
        <span>${formatMoney(order.total)}</span>
      </div>
      ${
        order.paymentMethod === "Efectivo"
          ? `<div style="display:flex;justify-content:space-between"><span>Recibido</span><span>${formatMoney(order.cashReceived)}</span></div>
             <div style="display:flex;justify-content:space-between"><span>Vuelto</span><span>${formatMoney(change)}</span></div>`
          : ""
      }
      <div class="thermal-divider"></div>
      <div style="text-align:center;font-size:0.74rem">¡Gracias por tu preferencia!</div>
    `;
    receiptModal.classList.add("open");
  }

  document.getElementById("btn-close-receipt").addEventListener("click", () => {
    receiptModal.classList.remove("open");
  });
  document.getElementById("btn-print-receipt").addEventListener("click", () => window.print());

  /* --- SINCRONIZACIÓN EN VIVO ENTRE PESTAÑAS --- */
  window.addEventListener("storage", (e) => {
    if (e.key === store.KEYS.ORDERS) {
      renderAll();
      showToast("🔔 ¡Nuevo pedido recibido desde Carta Digital!");
    } else if (e.key === store.KEYS.PRODUCTS || e.key === store.KEYS.BRAND) {
      hydrateBrand();
      renderAll();
    }
  });

  function renderAll() {
    renderDashboard();
    renderPosCategories();
    renderPosGrid();
    renderPosTicket();
    renderOms();
    renderCatalogManager();
    renderSettings();
  }

  /* --- AUTH LOGIN (COOKIE HTTPONLY) & SSE CONNECTION --- */
  const loginGate = document.getElementById("admin-login-gate");
  const loginForm = document.getElementById("admin-login-form");
  const loginErr = document.getElementById("login-error-msg");
  const connPill = document.getElementById("connection-status-pill");
  let sseStream = null;

  function updateConnectionBadge(online) {
    if (!connPill) return;
    if (online) {
      connPill.innerHTML = `<span class="live-dot"></span>Sesión Segura Activa`;
      connPill.style.background = "#ecfdf5";
      connPill.style.color = "#047857";
    } else {
      connPill.innerHTML = `<span class="live-dot" style="background:#ef4444"></span>Sin conexión al servidor`;
      connPill.style.background = "#fee2e2";
      connPill.style.color = "#b91c1c";
    }
  }

  function playAlertBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch {
      /* noop */
    }
  }

  async function bootAuthenticatedPanel() {
    loginGate?.classList.add("hidden");
    const synced = await store.syncAdminFromApi();
    updateConnectionBadge(synced);
    if (!synced) {
      loginGate?.classList.remove("hidden");
      return;
    }
    hydrateBrand();
    renderAll();
    if (sseStream) sseStream.close();
    sseStream = store.subscribeOmsStream((eventName, order) => {
      renderAll();
      if (eventName === "order_created") {
        playAlertBeep();
        showToast(`🔔 Nuevo pedido recibido: ${order.id}`);
      } else if (eventName === "order_updated") {
        showToast(`🔄 Pedido actualizado: ${order.id}`);
      }
    });
  }

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const pass = document.getElementById("login-password").value;
    const btn = document.getElementById("login-submit-btn");
    btn.disabled = true;
    btn.textContent = "Verificando...";
    if (loginErr) loginErr.style.display = "none";

    const res = await store.login(email, pass);
    btn.disabled = false;
    btn.textContent = "🔐 Ingresar al Panel";

    if (!res.ok) {
      if (loginErr) {
        loginErr.textContent = res.error || "Error al iniciar sesión.";
        loginErr.style.display = "block";
      }
      return;
    }
    document.getElementById("login-password").value = "";
    await bootAuthenticatedPanel();
  });

  document.getElementById("btn-admin-logout")?.addEventListener("click", async () => {
    if (sseStream) sseStream.close();
    await store.logout();
    loginGate?.classList.remove("hidden");
  });

  hydrateBrand();
  store.checkSession().then((user) => {
    if (user) bootAuthenticatedPanel();
  });
})();
