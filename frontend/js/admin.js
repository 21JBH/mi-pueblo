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
    oms: "Pedidos (OMS)",
    mesas: "Gestión de Mesas y Cuentas Abiertas",
    cash: "Caja / Turnos y Arqueo",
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
  document.getElementById("oms-go-86")?.addEventListener("click", () => switchView("catalog"));
  document.getElementById("sidebar-mobile-toggle").addEventListener("click", () => {
    document.getElementById("admin-sidebar").classList.toggle("open");
  });

  /* --- 1. RENDER DASHBOARD + REPORTES (FILTRO DE FECHA, HORAS PICO, DÍAS, TOP) --- */
  let dashRange = "today"; // "today" | "week" | "month" | "all"

  document.querySelectorAll("#dash-range-pills [data-dash-range]").forEach((btn) => {
    btn.addEventListener("click", () => {
      dashRange = btn.dataset.dashRange;
      document.querySelectorAll("#dash-range-pills [data-dash-range]").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      renderDashboard();
    });
  });

  function filterOrdersByRange(orders, range) {
    if (range === "all") return orders;
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    if (range === "week") {
      const day = (now.getDay() + 6) % 7; // Lunes = 0
      start.setDate(start.getDate() - day);
    } else if (range === "month") {
      start.setDate(1);
    }
    const minTs = start.getTime();
    return orders.filter((o) => new Date(o.createdAt || 0).getTime() >= minTs);
  }

  function renderDashboard() {
    const allOrders = store.getOrders();
    const orders = filterOrdersByRange(allOrders, dashRange);
    const rangeLabels = {
      today: "Mostrando: Hoy",
      week: "Mostrando: Esta semana (Lun–Dom)",
      month: "Mostrando: Este mes",
      all: "Mostrando: Acumulado histórico",
    };
    const rangeLabelEl = document.getElementById("dash-range-label");
    if (rangeLabelEl) rangeLabelEl.textContent = rangeLabels[dashRange] || "";

    const validOrders = orders.filter((o) => o.status !== "cancelado");
    const totalSales = validOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const activeOrders = allOrders.filter((o) => ["nuevo", "preparando", "listo"].includes(o.status));
    const deliveredOrders = orders.filter((o) => o.status === "entregado");
    const avgTicket = validOrders.length ? totalSales / validOrders.length : 0;

    document.getElementById("dashboard-kpis").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">${dashRange === "today" ? "Ventas de Hoy" : "Ventas del Período"}</div>
        <div class="kpi-value">${formatMoney(totalSales)}</div>
        <div class="kpi-sub">${validOrders.length} pedidos válidos</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pedidos en Curso</div>
        <div class="kpi-value">${activeOrders.length}</div>
        <div class="kpi-sub">${allOrders.filter((o) => o.status === "nuevo").length} por aceptar</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Ticket Promedio</div>
        <div class="kpi-value">${formatMoney(avgTicket)}</div>
        <div class="kpi-sub">POS + Delivery + Mesas</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Entregados</div>
        <div class="kpi-value">${deliveredOrders.length}</div>
        <div class="kpi-sub">Órdenes completadas</div>
      </div>
    `;

    // Últimos pedidos
    document.getElementById("dash-recent-tbody").innerHTML = orders
      .slice(0, 8)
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
      .join("") || `<tr><td colspan="4" style="text-align:center;color:#78716c;padding:1.25rem">Sin pedidos en este rango.</td></tr>`;

    // Métodos de pago (Efectivo vs Nequi/Transferencia/Llave vs Cuenta Abierta)
    const payEl = document.getElementById("dash-payment-methods");
    if (payEl) {
      let cashSum = 0;
      let transferSum = 0;
      let openSum = 0;
      validOrders.forEach((o) => {
        const pm = String(o.paymentMethod || "").toLowerCase();
        if (o.paymentStatus === "abierta" || pm.includes("abierta")) openSum += Number(o.total || 0);
        else if (pm.includes("efectivo")) cashSum += Number(o.total || 0);
        else transferSum += Number(o.total || 0);
      });
      const payRows = [
        { label: "💵 Efectivo", val: cashSum, color: "#059669" },
        { label: "💜 Nequi / Transferencia / Llave", val: transferSum, color: "#3b00ff" },
      ];
      if (openSum > 0) payRows.push({ label: "🍽️ Cuentas Abiertas (Mesas)", val: openSum, color: "#d97706" });
      payEl.innerHTML = payRows
        .map((r) => {
          const pct = totalSales ? Math.round((r.val / totalSales) * 100) : 0;
          return `
            <div class="channel-bar-row">
              <div class="channel-bar-meta">
                <span>${r.label}</span>
                <span>${formatMoney(r.val)} (${pct}%)</span>
              </div>
              <div class="channel-bar-track">
                <div class="channel-bar-fill" style="width:${pct}%;background:${r.color}"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    // Ventas por canal
    const bySource = { "POS Caja": 0, "Carta Digital": 0, Mesas: 0 };
    validOrders.forEach((o) => {
      const key = o.source === "QR Mesa" ? "Mesas" : o.source;
      bySource[key] = (bySource[key] || 0) + Number(o.total || 0);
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

    // Top Productos (unidades + ingresos)
    const prodStats = {};
    validOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        if (!prodStats[it.name]) prodStats[it.name] = { qty: 0, rev: 0 };
        prodStats[it.name].qty += Number(it.qty || 1);
        prodStats[it.name].rev += Number(it.unitPrice || 0) * Number(it.qty || 1);
      });
    });
    const top = Object.entries(prodStats)
      .sort((a, b) => b[1].qty - a[1].qty)
      .slice(0, 8);
    document.getElementById("dash-top-dishes").innerHTML = top.length
      ? top
          .map(
            ([name, st], idx) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:0.42rem 0;border-bottom:1px solid #f5f5f4;font-size:0.8rem;gap:0.5rem">
              <span><strong>#${idx + 1}</strong> ${esc(name)}</span>
              <span style="white-space:nowrap"><strong>${st.qty} und.</strong> · <span style="color:#059669;font-weight:700">${formatMoney(st.rev)}</span></span>
            </div>
          `
          )
          .join("")
      : `<div style="font-size:0.8rem;color:#78716c">Sin ventas registradas en este rango.</div>`;

    // Horas Pico (franjas horarias con pedidos)
    const peakEl = document.getElementById("dash-peak-hours");
    if (peakEl) {
      const hourCounts = new Map();
      validOrders.forEach((o) => {
        const h = new Date(o.createdAt || Date.now()).getHours();
        const prev = hourCounts.get(h) || { count: 0, rev: 0 };
        prev.count += 1;
        prev.rev += Number(o.total || 0);
        hourCounts.set(h, prev);
      });
      const sortedHours = Array.from(hourCounts.entries()).sort((a, b) => b[1].count - a[1].count).slice(0, 8);
      const maxH = sortedHours.length ? sortedHours[0][1].count : 1;
      const fmtHour = (h) => {
        const h12 = h % 12 === 0 ? 12 : h % 12;
        const ampm = h < 12 ? "AM" : "PM";
        return `${h12}:00 ${ampm}`;
      };
      peakEl.innerHTML = sortedHours.length
        ? sortedHours
            .map(([h, st]) => {
              const pct = Math.round((st.count / maxH) * 100);
              return `
                <div class="channel-bar-row">
                  <div class="channel-bar-meta">
                    <span>🕒 ${fmtHour(h)} – ${fmtHour((h + 1) % 24)}</span>
                    <span><strong>${st.count} ped.</strong> · ${formatMoney(st.rev)}</span>
                  </div>
                  <div class="channel-bar-track">
                    <div class="channel-bar-fill" style="width:${pct}%;background:#3b00ff"></div>
                  </div>
                </div>
              `;
            })
            .join("")
        : `<div style="font-size:0.8rem;color:#78716c;padding:0.75rem 0">Sin datos de horas pico en este rango.</div>`;
    }

    // Días más fuertes (Lunes a Domingo)
    const weekEl = document.getElementById("dash-weekdays");
    if (weekEl) {
      const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
      const dayStats = dayNames.map((name) => ({ name, count: 0, rev: 0 }));
      validOrders.forEach((o) => {
        const d = new Date(o.createdAt || Date.now());
        const idx = (d.getDay() + 6) % 7; // Lunes = 0 ... Domingo = 6
        dayStats[idx].count += 1;
        dayStats[idx].rev += Number(o.total || 0);
      });
      const maxRev = Math.max(1, ...dayStats.map((d) => d.rev));
      weekEl.innerHTML = dayStats
        .map((d) => {
          const pct = d.rev > 0 ? Math.max(6, Math.round((d.rev / maxRev) * 100)) : 0;
          return `
            <div class="channel-bar-row">
              <div class="channel-bar-meta">
                <span>${d.name}</span>
                <span>${d.count} ped. · <strong>${formatMoney(d.rev)}</strong></span>
              </div>
              <div class="channel-bar-track">
                <div class="channel-bar-fill" style="width:${pct}%;background:#111111"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }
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
        openPosProductModal(prod);
      });
    });
  }

  /* --- Modal de Personalización en POS (Sabores Alitas, Adicionales, Observaciones) --- */
  const posCustomModal = document.getElementById("pos-product-modal");
  const posCustomImg = document.getElementById("pos-custom-img");
  const posCustomTitle = document.getElementById("pos-custom-title");
  const posCustomBasePrice = document.getElementById("pos-custom-base-price");
  const posCustomDesc = document.getElementById("pos-custom-desc");
  const posCustomFlavorsSec = document.getElementById("pos-custom-flavors-sec");
  const posCustomFlavorsGrid = document.getElementById("pos-custom-flavors-grid");
  const posCustomExtrasSec = document.getElementById("pos-custom-extras-sec");
  const posCustomExtrasGrid = document.getElementById("pos-custom-extras-grid");
  const posCustomNotes = document.getElementById("pos-custom-notes");
  const posCustomQtyVal = document.getElementById("pos-custom-qty-val");
  const posCustomSubmitLabel = document.getElementById("pos-custom-submit-label");
  const posCustomSubmitPrice = document.getElementById("pos-custom-submit-price");

  let posModalState = {
    product: null,
    editIdx: null,
    targetMesa: null,
    flavors: new Set(),
    extras: new Map(), // extraId -> qty (1..20)
    qty: 1,
  };

  function formatExtraLabel(ex) {
    const q = Number(ex?.qty || 1);
    return q > 1 ? `${q}x ${ex.name}` : ex.name;
  }

  function getPosModalUnitPrice() {
    if (!posModalState.product) return 0;
    let unit = Number(posModalState.product.price || 0);
    posModalState.extras.forEach((exQty, id) => {
      const ex = (cfg.extras || []).find((e) => e.id === id);
      if (ex && exQty > 0) unit += Number(ex.price || 0) * exQty;
    });
    return unit;
  }

  function updatePosModalFooter() {
    if (posCustomQtyVal) posCustomQtyVal.textContent = String(posModalState.qty);
    if (posCustomSubmitPrice) {
      posCustomSubmitPrice.textContent = formatMoney(getPosModalUnitPrice() * posModalState.qty);
    }
    if (posCustomSubmitLabel) {
      if (posModalState.targetMesa) {
        posCustomSubmitLabel.textContent = `AGREGAR A ${posModalState.targetMesa.toUpperCase()}`;
      } else {
        posCustomSubmitLabel.textContent =
          posModalState.editIdx !== null ? "GUARDAR CAMBIOS" : "AGREGAR AL PEDIDO";
      }
    }
  }

  function renderPosModalFlavors() {
    if (!posCustomFlavorsGrid) return;
    const list = Array.isArray(cfg.wingFlavors)
      ? cfg.wingFlavors
      : ["BBQ", "Miel Mostaza", "Picante", "Agridulce", "Agridulce Picante", "Natural"];
    posCustomFlavorsGrid.innerHTML = list
      .map((flv) => {
        const sel = posModalState.flavors.has(flv);
        return `
          <button type="button" class="pos-opt-chip ${sel ? "selected" : ""}" data-pos-flv="${esc(flv)}">
            <span class="pos-opt-name">${esc(flv)}</span>
            <span class="pos-opt-check">${sel ? "✓" : ""}</span>
          </button>
        `;
      })
      .join("");
    posCustomFlavorsGrid.querySelectorAll("[data-pos-flv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const flv = btn.dataset.posFlv;
        if (posModalState.flavors.has(flv)) posModalState.flavors.delete(flv);
        else posModalState.flavors.add(flv);
        renderPosModalFlavors();
      });
    });
  }

  function renderPosModalExtras() {
    if (!posCustomExtrasGrid) return;
    posCustomExtrasGrid.innerHTML = (cfg.extras || [])
      .map((ex) => {
        const qty = posModalState.extras.get(ex.id) || 0;
        const sel = qty > 0;
        return `
          <div class="pos-opt-chip ${sel ? "selected" : ""}" data-pos-ext-card="${ex.id}">
            <div>
              <span class="pos-opt-name">${esc(ex.name)}</span>
              <span class="pos-opt-price">+ ${formatMoney(ex.price)}</span>
            </div>
            <div class="pos-opt-stepper">
              <button type="button" data-pos-ext-dec="${ex.id}" aria-label="Restar ${esc(ex.name)}">−</button>
              <span>${qty}</span>
              <button type="button" data-pos-ext-inc="${ex.id}" aria-label="Sumar ${esc(ex.name)}">+</button>
            </div>
          </div>
        `;
      })
      .join("");

    posCustomExtrasGrid.querySelectorAll("[data-pos-ext-card]").forEach((card) => {
      card.addEventListener("click", (ev) => {
        if (ev.target.closest(".pos-opt-stepper")) return;
        const id = card.dataset.posExtCard;
        const cur = posModalState.extras.get(id) || 0;
        if (cur === 0) {
          posModalState.extras.set(id, 1);
          renderPosModalExtras();
          updatePosModalFooter();
        }
      });
    });

    posCustomExtrasGrid.querySelectorAll("[data-pos-ext-dec]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const id = btn.dataset.posExtDec;
        const cur = posModalState.extras.get(id) || 0;
        if (cur <= 1) posModalState.extras.delete(id);
        else posModalState.extras.set(id, cur - 1);
        renderPosModalExtras();
        updatePosModalFooter();
      });
    });

    posCustomExtrasGrid.querySelectorAll("[data-pos-ext-inc]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const id = btn.dataset.posExtInc;
        const cur = posModalState.extras.get(id) || 0;
        posModalState.extras.set(id, Math.min(20, cur + 1));
        renderPosModalExtras();
        updatePosModalFooter();
      });
    });
  }

  function openPosProductModal(prod, editIdx = null, opts = {}) {
    posModalState.product = prod;
    posModalState.editIdx = editIdx;
    posModalState.targetMesa = opts.targetMesa || null;
    if (editIdx !== null && !posModalState.targetMesa && posCart[editIdx]) {
      const it = posCart[editIdx];
      posModalState.flavors = new Set(it.flavors || []);
      posModalState.extras = new Map();
      (it.extras || []).forEach((e) => {
        const q = Math.max(1, Number(e.qty || 1));
        posModalState.extras.set(e.id, (posModalState.extras.get(e.id) || 0) + q);
      });
      posModalState.qty = it.qty || 1;
      if (posCustomNotes) posCustomNotes.value = it.rawNotes !== undefined ? it.rawNotes : it.notes || "";
    } else {
      posModalState.flavors = new Set();
      posModalState.extras = new Map();
      posModalState.qty = 1;
      if (posCustomNotes) posCustomNotes.value = "";
    }

    if (posCustomImg) {
      posCustomImg.src = prod.image || "assets/images/dish-classic.jpg";
      posCustomImg.alt = prod.name;
    }
    if (posCustomTitle) posCustomTitle.textContent = prod.name;
    if (posCustomBasePrice) posCustomBasePrice.textContent = formatMoney(prod.price);
    if (posCustomDesc) posCustomDesc.textContent = prod.description || "";

    const isAlitas = prod.category === "alitas" || /alita/i.test(prod.name || "");
    if (posCustomFlavorsSec) posCustomFlavorsSec.style.display = isAlitas ? "block" : "none";
    if (isAlitas) renderPosModalFlavors();

    const showExtras = prod.category !== "bebidas";
    if (posCustomExtrasSec) posCustomExtrasSec.style.display = showExtras ? "block" : "none";
    if (showExtras) renderPosModalExtras();

    updatePosModalFooter();
    posCustomModal?.classList.add("open");
  }

  document.getElementById("pos-custom-close")?.addEventListener("click", () => {
    posModalState.targetMesa = null;
    posCustomModal?.classList.remove("open");
  });
  posCustomModal?.addEventListener("click", (e) => {
    if (e.target === posCustomModal) {
      posModalState.targetMesa = null;
      posCustomModal.classList.remove("open");
    }
  });
  document.getElementById("pos-custom-qty-minus")?.addEventListener("click", () => {
    if (posModalState.qty > 1) {
      posModalState.qty--;
      updatePosModalFooter();
    }
  });
  document.getElementById("pos-custom-qty-plus")?.addEventListener("click", () => {
    if (posModalState.qty < 20) {
      posModalState.qty++;
      updatePosModalFooter();
    }
  });
  document.getElementById("pos-custom-submit")?.addEventListener("click", async () => {
    if (!posModalState.product) return;
    const submitBtn = document.getElementById("pos-custom-submit");
    const chosenFlavors = Array.from(posModalState.flavors);
    const chosenExtras = (cfg.extras || [])
      .filter((e) => (posModalState.extras.get(e.id) || 0) > 0)
      .map((e) => ({ ...e, qty: posModalState.extras.get(e.id) }));
    const rawNotes = (posCustomNotes?.value.trim() || "").slice(0, 200);
    const combinedNotes = [
      chosenFlavors.length ? `Sabores: ${chosenFlavors.join(", ")}` : "",
      rawNotes,
    ]
      .filter(Boolean)
      .join(" · ");

    const entry = {
      productId: posModalState.product.id,
      name: posModalState.product.name,
      image: posModalState.product.image,
      basePrice: posModalState.product.price,
      unitPrice: getPosModalUnitPrice(),
      qty: posModalState.qty,
      creams: [],
      flavors: chosenFlavors,
      extras: chosenExtras,
      rawNotes,
      notes: combinedNotes,
    };

    if (posModalState.targetMesa) {
      const targetMesa = posModalState.targetMesa;
      if (submitBtn) submitBtn.disabled = true;
      try {
        await store.submitTableOrder({
          tableOrAddress: targetMesa,
          customerName: targetMesa,
          notes: "",
          items: [entry],
          total: entry.unitPrice * entry.qty,
        });
        posModalState.targetMesa = null;
        posCustomModal?.classList.remove("open");
        renderAll();
        if (activeMesaAddTarget) renderMesaAddProductsGrid();
        showToast(`➕ ${entry.qty}x ${entry.name} agregado a ${targetMesa}`);
      } catch (err) {
        showToast(`❌ ${err?.message || "No se pudo agregar el producto a la mesa"}`);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
      return;
    }

    if (posModalState.editIdx !== null) {
      posCart[posModalState.editIdx] = entry;
    } else {
      const sig = JSON.stringify({
        id: entry.productId,
        e: chosenExtras.map((e) => `${e.id}:${e.qty || 1}`).sort(),
        n: entry.notes,
      });
      const sameIdx = posCart.findIndex(
        (i) =>
          JSON.stringify({
            id: i.productId,
            e: (i.extras || []).map((e) => `${e.id}:${e.qty || 1}`).sort(),
            n: i.notes || "",
          }) === sig
      );
      if (sameIdx >= 0) posCart[sameIdx].qty += entry.qty;
      else posCart.push(entry);
    }

    posCustomModal?.classList.remove("open");
    renderPosTicket();
  });

  function getDefaultDeliveryFee() {
    const fee = Number(store.getBrand()?.deliveryFee);
    return Number.isFinite(fee) && fee >= 0 ? fee : 3000;
  }

  let posDeliveryFee = getDefaultDeliveryFee();

  function syncPosDeliveryUI() {
    const box = document.getElementById("pos-delivery-fee-box");
    const input = document.getElementById("pos-delivery-fee");
    const sumRow = document.getElementById("pos-delivery-summary-row");
    const sumVal = document.getElementById("pos-delivery-summary-val");
    const isDelivery = posServiceType === "Delivery";
    if (box) box.style.display = isDelivery ? "block" : "none";
    if (input && document.activeElement !== input) {
      input.value = String(posDeliveryFee);
    }
    if (sumRow) sumRow.style.display = isDelivery && posCart.length > 0 ? "flex" : "none";
    if (sumVal) sumVal.textContent = formatMoney(posDeliveryFee);
    document.querySelectorAll("#pos-delivery-presets [data-dlv-preset]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.dlvPreset) === Number(posDeliveryFee));
    });
  }

  function getPosTotal() {
    const itemsSum = posCart.reduce((acc, i) => acc + i.unitPrice * i.qty, 0);
    if (posServiceType === "Delivery" && posCart.length > 0) {
      return itemsSum + Math.max(0, Number(posDeliveryFee || 0));
    }
    return itemsSum;
  }

  function updateCashChange() {
    const total = getPosTotal();
    const received = Number(document.getElementById("pos-cash-received").value || 0);
    const change = Math.max(0, received - total);
    document.getElementById("pos-change-label").textContent = `Vuelto: ${formatMoney(change)}`;
  }

  let activeOpenTabId = null;

  function renderPosTicket() {
    const box = document.getElementById("pos-ticket-items");
    const total = getPosTotal();
    document.getElementById("pos-total-val").textContent = formatMoney(total);
    const chargeBtn = document.getElementById("pos-charge-btn");
    chargeBtn.disabled = posCart.length === 0;
    const openBanner = document.getElementById("pos-open-tab-banner");
    const openLabel = document.getElementById("pos-open-tab-label");
    if (activeOpenTabId) {
      const tabOrder = store.getOrderById(activeOpenTabId);
      const mesaName = tabOrder?.tableOrAddress || document.getElementById("pos-table-address").value || "Mesa";
      if (openBanner) openBanner.style.display = "flex";
      if (openLabel) openLabel.textContent = `🧾 Cuenta Abierta · ${mesaName} (${activeOpenTabId})`;
      chargeBtn.textContent = `💰 Cobrar y Cerrar Cuenta (${mesaName})`;
    } else {
      if (openBanner) openBanner.style.display = "none";
      chargeBtn.textContent = "Cobrar y Enviar a Cocina (OMS)";
    }
    syncPosDeliveryUI();
    updateCashChange();

    if (posCart.length === 0) {
      box.innerHTML = `<div style="text-align:center;color:#78716c;padding:2.5rem 1rem;font-size:0.82rem">Toca cualquier plato para agregarlo al ticket de caja.</div>`;
      return;
    }

    box.innerHTML = posCart
      .map(
        (item, idx) => `
        <div class="pos-line-item">
          <div style="flex:1;min-width:0">
            <div class="pos-line-name">${item.qty}x ${esc(item.name)}</div>
            <div class="pos-line-meta">${formatMoney(item.unitPrice)} c/u</div>
            ${
              item.extras?.length
                ? `<div style="font-size:0.7rem;color:#059669;font-weight:700">+ ${item.extras
                    .map((e) => esc(formatExtraLabel(e)))
                    .join(", ")}</div>`
                : ""
            }
            ${
              item.notes
                ? `<div style="font-size:0.7rem;color:#3b00ff;font-weight:700">📝 ${esc(item.notes)}</div>`
                : ""
            }
            <button type="button" data-pos-edit="${idx}" style="border:none;background:none;padding:0;margin-top:2px;font-size:0.68rem;color:#57534e;text-decoration:underline;cursor:pointer">✏️ Editar obs./extras</button>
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

    box.querySelectorAll("[data-pos-edit]").forEach((b) => {
      b.addEventListener("click", () => {
        const i = Number(b.dataset.posEdit);
        const it = posCart[i];
        const prod = store.getProducts().find((p) => p.id === it?.productId);
        if (prod) openPosProductModal(prod, i);
      });
    });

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
        posDeliveryFee = getDefaultDeliveryFee();
      }
      renderPosTicket();
    });
  });

  document.getElementById("pos-delivery-fee")?.addEventListener("input", (e) => {
    const val = Number(e.target.value);
    posDeliveryFee = Number.isFinite(val) && val >= 0 ? val : 0;
    renderPosTicket();
  });

  document.querySelectorAll("#pos-delivery-presets [data-dlv-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      posDeliveryFee = Number(btn.dataset.dlvPreset || 0);
      const input = document.getElementById("pos-delivery-fee");
      if (input) input.value = String(posDeliveryFee);
      renderPosTicket();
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

  function renderPosOpenTables() {
    const wrap = document.getElementById("pos-open-tables-list");
    if (!wrap || !store.getOpenTableOrders) return;
    const openTabs = store.getOpenTableOrders();
    if (openTabs.length === 0) {
      wrap.innerHTML = `<span style="font-size:0.76rem;color:#78716c">No hay mesas con cuenta abierta en este momento.</span>`;
      return;
    }
    wrap.innerHTML = openTabs
      .map((o) => {
        const isSel = activeOpenTabId === o.id;
        const qty = (o.items || []).reduce((acc, i) => acc + Number(i.qty || 1), 0);
        return `
          <button
            type="button"
            class="pos-cat-btn ${isSel ? "active" : ""}"
            data-open-tab="${o.id}"
            style="${isSel ? "" : "background:#ecfdf5;border-color:#86efac;color:#065f46"}"
          >
            🍽️ ${esc(o.tableOrAddress)} · <strong>${formatMoney(o.total)}</strong> (${qty})
          </button>
        `;
      })
      .join("");

    wrap.querySelectorAll("[data-open-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = store.getOrderById(btn.dataset.openTab);
        if (!order) return;
        activeOpenTabId = order.id;
        posServiceType = "Salón";
        document.querySelectorAll("#pos-service-tabs .service-tab").forEach((b) => {
          b.classList.toggle("active", b.dataset.service === "Salón");
        });
        document.getElementById("pos-customer-name").value = order.customerName || "";
        document.getElementById("pos-table-address").value = order.tableOrAddress || "Mesa 1";
        posCart = JSON.parse(JSON.stringify(order.items || []));
        renderPosOpenTables();
        renderPosTicket();
        showToast(`🧾 Cuenta de ${order.tableOrAddress} cargada. Agrega más platos o cobra.`);
      });
    });
  }

  document.getElementById("btn-cancel-open-tab")?.addEventListener("click", () => {
    activeOpenTabId = null;
    posCart = [];
    document.getElementById("pos-customer-name").value = "";
    document.getElementById("pos-table-address").value = "Mesa 1";
    document.getElementById("pos-cash-received").value = "";
    renderPosOpenTables();
    renderPosTicket();
  });

  // Botón en POS: lleva directo a la sección completa de Gestión de Mesas
  document.getElementById("btn-open-qr-modal")?.addEventListener("click", () => {
    switchView("mesas");
  });

  /* --- 3B. GESTIÓN DE MESAS Y CUENTAS ABIERTAS (SOLO ADMINISTRADOR) --- */
  let activeMesaAddTarget = null;
  let activeMesaAddCategory = "all";
  let activeMesaPayOrderId = null;
  let activeMesaPayMethod = "Efectivo";

  function normTable(name) {
    return store.normalizeTableLabel
      ? store.normalizeTableLabel(name).toLowerCase()
      : String(name || "").trim().toLowerCase();
  }

  function formatMesaItemDetails(it) {
    const parts = [];
    if (Array.isArray(it.extras) && it.extras.length > 0) {
      parts.push("Adic: " + it.extras.map((e) => formatExtraLabel(e)).join(", "));
    }
    if (it.notes && String(it.notes).trim()) {
      parts.push(String(it.notes).trim());
    }
    return parts.join(" · ");
  }

  async function modifyOpenTableItem(orderId, itemIndex, delta) {
    const order = store.getOrderById(orderId);
    if (!order) return;
    const nextItems = JSON.parse(JSON.stringify(order.items || []));
    const target = nextItems[itemIndex];
    if (!target) return;

    if (delta === 0) {
      nextItems.splice(itemIndex, 1);
    } else {
      const nextQty = Number(target.qty || 1) + delta;
      if (nextQty <= 0) {
        nextItems.splice(itemIndex, 1);
      } else {
        target.qty = Math.min(20, nextQty);
      }
    }

    try {
      await store.updateOpenTableItems(orderId, nextItems);
      if (activeOpenTabId === orderId && nextItems.length === 0) {
        activeOpenTabId = null;
        posCart = [];
      }
      renderAll();
      if (activeMesaAddTarget) renderMesaAddProductsGrid();
      if (nextItems.length === 0) {
        showToast(`✅ Cuenta de ${order.tableOrAddress} vaciada y mesa disponible`);
      } else {
        showToast(`✅ Cuenta de ${order.tableOrAddress} actualizada`);
      }
    } catch (err) {
      showToast(`❌ ${err?.message || "No se pudo actualizar el pedido de la mesa"}`);
    }
  }

  function renderMesaAddProductsGrid() {
    const grid = document.getElementById("mesa-add-products-grid");
    const totalBadge = document.getElementById("mesa-add-running-total");
    const currentWrap = document.getElementById("mesa-add-current-items");
    if (!grid || !activeMesaAddTarget) return;

    const openTabs = store.getOpenTableOrders ? store.getOpenTableOrders() : [];
    const currentTab = openTabs.find(
      (o) => normTable(o.tableOrAddress) === normTable(activeMesaAddTarget)
    );
    if (totalBadge) {
      totalBadge.textContent = currentTab
        ? `Cuenta actual (${currentTab.id}): ${formatMoney(currentTab.total)}`
        : "Cuenta nueva: $ 0";
    }

    if (currentWrap) {
      if (currentTab && (currentTab.items || []).length > 0) {
        currentWrap.innerHTML = `
          <div style="border:1px solid #d6d3d1;border-radius:12px;padding:0.6rem 0.75rem;background:#fafaf9">
            <div style="font-size:0.75rem;font-weight:800;color:#44403c;margin-bottom:0.4rem">🧾 Productos en la cuenta de ${esc(activeMesaAddTarget)} (puedes ajustar o eliminar):</div>
            <div style="display:flex;flex-direction:column;gap:0.3rem;max-height:140px;overflow-y:auto">
              ${currentTab.items
                .map((it, idx) => {
                  const detail = formatMesaItemDetails(it);
                  return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;font-size:0.78rem;padding:0.25rem 0;border-bottom:1px dashed #e7e5e4">
                    <div style="flex:1;min-width:0">
                      <div><strong>${it.qty}x</strong> ${esc(it.name)}</div>
                      ${detail ? `<div style="font-size:0.7rem;color:#57534e">${esc(detail)}</div>` : ""}
                    </div>
                    <span style="font-weight:700;color:#1c1917;white-space:nowrap">${formatMoney(Number(it.unitPrice || 0) * Number(it.qty || 1))}</span>
                    <div style="display:inline-flex;align-items:center;gap:0.2rem">
                      <button type="button" class="btn-secondary" data-modal-item-dec="${currentTab.id}" data-idx="${idx}" title="Restar 1" style="height:24px;min-width:24px;padding:0 0.35rem;font-size:0.75rem;font-weight:800">−</button>
                      <button type="button" class="btn-secondary" data-modal-item-inc="${currentTab.id}" data-idx="${idx}" title="Sumar 1" style="height:24px;min-width:24px;padding:0 0.35rem;font-size:0.75rem;font-weight:800">+</button>
                      <button type="button" class="btn-secondary" data-modal-item-del="${currentTab.id}" data-idx="${idx}" title="Eliminar producto" style="height:24px;min-width:24px;padding:0 0.35rem;font-size:0.72rem;color:#dc2626;border-color:#fecaca">🗑️</button>
                    </div>
                  </div>
                `;
                })
                .join("")}
            </div>
          </div>
        `;
        currentWrap.querySelectorAll("[data-modal-item-dec]").forEach((b) => {
          b.addEventListener("click", () => modifyOpenTableItem(b.dataset.modalItemDec, Number(b.dataset.idx), -1));
        });
        currentWrap.querySelectorAll("[data-modal-item-inc]").forEach((b) => {
          b.addEventListener("click", () => modifyOpenTableItem(b.dataset.modalItemInc, Number(b.dataset.idx), 1));
        });
        currentWrap.querySelectorAll("[data-modal-item-del]").forEach((b) => {
          b.addEventListener("click", () => modifyOpenTableItem(b.dataset.modalItemDel, Number(b.dataset.idx), 0));
        });
      } else {
        currentWrap.innerHTML = "";
      }
    }

    const catWrap = document.getElementById("mesa-add-cat-tabs");
    if (catWrap) {
      const cats = [{ id: "all", label: "Todos" }, ...(cfg.categories || [])];
      catWrap.innerHTML = cats
        .map(
          (c) => `
          <button type="button" class="pos-cat-btn ${c.id === activeMesaAddCategory ? "active" : ""}" data-madd-cat="${c.id}">
            ${c.label}
          </button>
        `
        )
        .join("");
      catWrap.querySelectorAll("[data-madd-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeMesaAddCategory = btn.dataset.maddCat;
          renderMesaAddProductsGrid();
        });
      });
    }

    const q = (document.getElementById("mesa-add-search")?.value || "").trim().toLowerCase();
    const prods = store.getProducts().filter((p) => {
      if (p.available === false) return false;
      const okCat = activeMesaAddCategory === "all" || p.category === activeMesaAddCategory;
      const okQ = !q || p.name.toLowerCase().includes(q);
      return q ? okQ : okCat;
    });

    grid.innerHTML = prods
      .map(
        (p) => `
        <button type="button" data-madd-prod="${p.id}" style="text-align:left;border:1.5px solid #e7e5e4;border-radius:12px;padding:0.55rem;background:#fff;cursor:pointer;display:flex;flex-direction:column;gap:0.3rem">
          <img src="${p.image}" alt="${esc(p.name)}" style="width:100%;height:78px;object-fit:cover;border-radius:8px" />
          <strong style="font-size:0.78rem;line-height:1.2;color:#1c1917">${esc(p.name)}</strong>
          <span style="font-size:0.78rem;font-weight:800;color:#3b00ff">${formatMoney(p.price)} · Personalizar +</span>
        </button>
      `
      )
      .join("");

    grid.querySelectorAll("[data-madd-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = store.getProducts().find((p) => p.id === btn.dataset.maddProd);
        if (!prod || !activeMesaAddTarget) return;
        openPosProductModal(prod, null, { targetMesa: activeMesaAddTarget });
      });
    });
  }

  function openMesaAddModal(tableName) {
    activeMesaAddTarget = tableName;
    activeMesaAddCategory = "all";
    const title = document.getElementById("mesa-add-title");
    if (title) title.textContent = `➕ Agregar Productos — ${tableName}`;
    const search = document.getElementById("mesa-add-search");
    if (search) search.value = "";
    renderMesaAddProductsGrid();
    document.getElementById("mesa-add-prod-modal")?.classList.add("open");
  }

  document.getElementById("mesa-add-search")?.addEventListener("input", renderMesaAddProductsGrid);
  document.getElementById("btn-close-mesa-add")?.addEventListener("click", () => {
    activeMesaAddTarget = null;
    document.getElementById("mesa-add-prod-modal")?.classList.remove("open");
  });

  function updateMesaPayChange() {
    const order = activeMesaPayOrderId ? store.getOrderById(activeMesaPayOrderId) : null;
    const total = Number(order?.total || 0);
    const received = Number(document.getElementById("mesa-pay-cash-input")?.value || 0);
    const change = Math.max(0, received - total);
    const chEl = document.getElementById("mesa-pay-change");
    if (chEl) chEl.textContent = `Vuelto: ${formatMoney(change)}`;
  }

  function openMesaPayModal(orderId) {
    const order = store.getOrderById(orderId);
    if (!order) return;
    activeMesaPayOrderId = order.id;
    activeMesaPayMethod = "Efectivo";

    document.getElementById("mesa-pay-title").textContent = `💰 Cobrar Cuenta — ${order.tableOrAddress} (${order.id})`;
    document.getElementById("mesa-pay-total").textContent = formatMoney(order.total);
    document.getElementById("mesa-pay-items").innerHTML = (order.items || [])
      .map((it) => {
        const detail = formatMesaItemDetails(it);
        return `
        <div style="display:flex;justify-content:space-between;gap:0.5rem;padding:0.35rem 0;border-bottom:1px dashed #e7e5e4;font-size:0.82rem">
          <div>
            <div><strong>${it.qty}x</strong> ${esc(it.name)}</div>
            ${detail ? `<div style="font-size:0.72rem;color:#57534e">${esc(detail)}</div>` : ""}
          </div>
          <strong style="white-space:nowrap">${formatMoney(Number(it.unitPrice || 0) * Number(it.qty || 1))}</strong>
        </div>
      `;
      })
      .join("");

    document.querySelectorAll("#mesa-pay-method-pills .pay-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.mpay === "Efectivo");
    });
    const cashRow = document.getElementById("mesa-pay-cash-row");
    if (cashRow) cashRow.style.display = "flex";
    const cashInput = document.getElementById("mesa-pay-cash-input");
    if (cashInput) cashInput.value = "";
    updateMesaPayChange();
    document.getElementById("mesa-pay-modal")?.classList.add("open");
  }

  document.querySelectorAll("#mesa-pay-method-pills .pay-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMesaPayMethod = btn.dataset.mpay;
      document.querySelectorAll("#mesa-pay-method-pills .pay-pill").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      const cashRow = document.getElementById("mesa-pay-cash-row");
      if (cashRow) cashRow.style.display = activeMesaPayMethod === "Efectivo" ? "flex" : "none";
    });
  });
  document.getElementById("mesa-pay-cash-input")?.addEventListener("input", updateMesaPayChange);
  document.getElementById("btn-close-mesa-pay")?.addEventListener("click", () => {
    activeMesaPayOrderId = null;
    document.getElementById("mesa-pay-modal")?.classList.remove("open");
  });

  document.getElementById("btn-confirm-mesa-pay")?.addEventListener("click", async () => {
    if (!activeMesaPayOrderId) return;
    const order = store.getOrderById(activeMesaPayOrderId);
    if (!order) return;
    const payBtn = document.getElementById("btn-confirm-mesa-pay");
    const rawCashInput = document.getElementById("mesa-pay-cash-input")?.value;
    const received =
      activeMesaPayMethod === "Efectivo"
        ? rawCashInput && Number(rawCashInput) > 0
          ? Number(rawCashInput)
          : Number(order.total || 0)
        : Number(order.total || 0);

    if (activeMesaPayMethod === "Efectivo" && received < Number(order.total || 0)) {
      showToast("❌ El monto recibido en efectivo debe ser mayor o igual al total.");
      return;
    }

    if (payBtn) {
      payBtn.disabled = true;
      payBtn.textContent = "Cerrando cuenta...";
    }
    try {
      const closed = await store.payOpenTableOrder(order.id, {
        paymentMethod: activeMesaPayMethod,
        cashReceived: received,
        items: order.items || [],
      });
      if (activeOpenTabId === order.id) {
        activeOpenTabId = null;
        posCart = [];
      }
      activeMesaPayOrderId = null;
      document.getElementById("mesa-pay-modal")?.classList.remove("open");
      renderAll();
      if (closed) openReceiptModal(closed);
      showToast(`💰 Cuenta de ${order.tableOrAddress} cobrada y cerrada (${activeMesaPayMethod})`);
    } catch (err) {
      showToast(`❌ ${err?.message || "No se pudo cerrar la cuenta de la mesa"}`);
    } finally {
      if (payBtn) {
        payBtn.disabled = false;
        payBtn.textContent = "💰 Cobrar y Cerrar Cuenta";
      }
    }
  });

  document.getElementById("btn-add-qr-mesa")?.addEventListener("click", () => {
    const existing = store.getQrTables();
    const suggested = `Mesa ${existing.length + 1}`;
    const name = window.prompt("Nombre de la nueva mesa:", suggested);
    if (!name || !name.trim()) return;
    store.addQrTable(name.trim());
    renderAll();
    showToast(`✅ ${name.trim()} creada`);
  });

  function renderMesasQrView() {
    const grid = document.getElementById("mesas-qr-grid");
    const badge = document.getElementById("mesas-open-badge");
    const sub = document.getElementById("mesas-summary-sub");
    if (!store.getQrTables) return;

    const tables = store.getQrTables();
    const openTabs = store.getOpenTableOrders ? store.getOpenTableOrders() : [];
    const totalOpenSum = openTabs.reduce((acc, o) => acc + Number(o.total || 0), 0);

    if (badge) {
      badge.textContent = String(openTabs.length);
      badge.style.display = openTabs.length > 0 ? "grid" : "none";
    }
    if (sub) {
      sub.textContent = `${tables.length} mesas configuradas · ${openTabs.length} ${
        openTabs.length === 1 ? "cuenta abierta" : "cuentas abiertas"
      } (${formatMoney(totalOpenSum)})`;
    }
    if (!grid) return;

    grid.innerHTML = tables
      .map((t) => {
        const openOrder = openTabs.find(
          (o) => normTable(o.tableOrAddress) === normTable(t.name)
        );
        const isBusy = Boolean(openOrder);
        return `
          <article class="panel-card" style="padding:1rem;border:2px solid ${
            isBusy ? "#059669" : "#e7e5e4"
          };display:flex;flex-direction:column;gap:0.75rem">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem">
              <div>
                <h3 style="margin:0;font-size:1.05rem;font-weight:800">🍽️ ${esc(t.name)}</h3>
                <span style="display:inline-block;margin-top:0.2rem;font-size:0.72rem;font-weight:800;padding:0.18rem 0.55rem;border-radius:999px;background:${
                  isBusy ? "#ecfdf5" : "#f5f5f4"
                };color:${isBusy ? "#065f46" : "#57534e"}">
                  ${isBusy ? `🔴 Cuenta Abierta · ${openOrder.id}` : "🟢 Disponible"}
                </span>
              </div>
              <div style="display:flex;gap:0.3rem">
                <button type="button" class="btn-secondary" data-edit-mesa="${t.id}" title="Editar nombre" style="height:28px;padding:0 0.5rem;font-size:0.74rem">✏️</button>
                <button type="button" class="btn-secondary" data-del-mesa="${t.id}" title="Eliminar mesa" style="height:28px;padding:0 0.5rem;font-size:0.74rem;color:#dc2626;border-color:#fecaca">🗑️</button>
              </div>
            </div>

            <div style="border-top:1px solid #f5f5f4;padding-top:0.6rem;flex:1">
              ${
                isBusy
                  ? `
                    <div style="font-size:0.76rem;color:#57534e;margin-bottom:0.4rem;font-weight:700">Consumo acumulado:</div>
                    <div style="max-height:175px;overflow-y:auto;font-size:0.78rem;display:flex;flex-direction:column;gap:0.35rem;margin-bottom:0.55rem">
                      ${(openOrder.items || [])
                        .map((it, idx) => {
                          const detail = formatMesaItemDetails(it);
                          return `
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;padding:0.25rem 0;border-bottom:1px dashed #f0eeeb">
                              <div style="flex:1;min-width:0">
                                <div><strong>${it.qty}x</strong> ${esc(it.name)}</div>
                                ${detail ? `<div style="font-size:0.7rem;color:#57534e">${esc(detail)}</div>` : ""}
                                <div style="font-size:0.72rem;color:#57534e">${formatMoney(Number(it.unitPrice || 0) * Number(it.qty || 1))}</div>
                              </div>
                              <div style="display:inline-flex;align-items:center;gap:0.2rem;flex-shrink:0">
                                <button type="button" class="btn-secondary" data-mesa-item-dec="${openOrder.id}" data-idx="${idx}" title="Restar 1" style="height:24px;min-width:24px;padding:0 0.35rem;font-size:0.75rem;font-weight:800">−</button>
                                <button type="button" class="btn-secondary" data-mesa-item-inc="${openOrder.id}" data-idx="${idx}" title="Sumar 1" style="height:24px;min-width:24px;padding:0 0.35rem;font-size:0.75rem;font-weight:800">+</button>
                                <button type="button" class="btn-secondary" data-mesa-item-del="${openOrder.id}" data-idx="${idx}" title="Eliminar de la cuenta" style="height:24px;min-width:24px;padding:0 0.35rem;font-size:0.72rem;color:#dc2626;border-color:#fecaca">🗑️</button>
                              </div>
                            </div>
                          `;
                        })
                        .join("")}
                    </div>
                    <div style="display:flex;justify-content:space-between;font-size:0.96rem;font-weight:800;color:#065f46;border-top:1px dashed #a7f3d0;padding-top:0.45rem">
                      <span>Total Cuenta:</span>
                      <span>${formatMoney(openOrder.total)}</span>
                    </div>
                  `
                  : `<div style="font-size:0.8rem;color:#78716c;text-align:center;padding:1.1rem 0.5rem">Mesa libre. Agrega productos para abrir una cuenta.</div>`
              }
            </div>

            <div style="display:flex;flex-direction:column;gap:0.45rem">
              <button type="button" class="btn-secondary" data-add-prod-mesa="${esc(t.name)}" style="height:36px;font-size:0.8rem;font-weight:800">
                ${isBusy ? `➕ Agregar / Editar Productos (${esc(t.name)})` : `➕ Abrir Cuenta en ${esc(t.name)}`}
              </button>
              ${
                isBusy
                  ? `
                    <button type="button" class="pos-charge-btn" data-pay-mesa-order="${openOrder.id}" style="height:38px;font-size:0.82rem">
                      💰 Cobrar y Cerrar Cuenta (${formatMoney(openOrder.total)})
                    </button>
                  `
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-edit-mesa]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tbl = tables.find((x) => x.id === btn.dataset.editMesa);
        if (!tbl) return;
        const next = window.prompt("Nuevo nombre para esta mesa:", tbl.name);
        if (!next || !next.trim()) return;
        store.renameQrTable(tbl.id, next.trim());
        renderAll();
        showToast(`✏️ Mesa renombrada a "${next.trim()}"`);
      });
    });

    grid.querySelectorAll("[data-del-mesa]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tbl = tables.find((x) => x.id === btn.dataset.delMesa);
        if (!tbl) return;
        if (!window.confirm(`¿Eliminar "${tbl.name}"?`)) return;
        store.deleteQrTable(tbl.id);
        renderAll();
        showToast(`🗑️ "${tbl.name}" eliminada`);
      });
    });

    grid.querySelectorAll("[data-mesa-item-dec]").forEach((btn) => {
      btn.addEventListener("click", () =>
        modifyOpenTableItem(btn.dataset.mesaItemDec, Number(btn.dataset.idx), -1)
      );
    });

    grid.querySelectorAll("[data-mesa-item-inc]").forEach((btn) => {
      btn.addEventListener("click", () =>
        modifyOpenTableItem(btn.dataset.mesaItemInc, Number(btn.dataset.idx), 1)
      );
    });

    grid.querySelectorAll("[data-mesa-item-del]").forEach((btn) => {
      btn.addEventListener("click", () =>
        modifyOpenTableItem(btn.dataset.mesaItemDel, Number(btn.dataset.idx), 0)
      );
    });

    grid.querySelectorAll("[data-add-prod-mesa]").forEach((btn) => {
      btn.addEventListener("click", () => openMesaAddModal(btn.dataset.addProdMesa));
    });

    grid.querySelectorAll("[data-pay-mesa-order]").forEach((btn) => {
      btn.addEventListener("click", () => openMesaPayModal(btn.dataset.payMesaOrder));
    });
  }

  document.getElementById("pos-charge-btn").addEventListener("click", async () => {
    if (posCart.length === 0) return;
    const total = getPosTotal();
    const customerName = document.getElementById("pos-customer-name").value.trim() || "Cliente Caja";
    const tableOrAddress = document.getElementById("pos-table-address").value.trim() || "Barra";
    const cashReceived =
      posPayment === "Efectivo"
        ? Number(document.getElementById("pos-cash-received").value || total)
        : total;

    if (activeOpenTabId) {
      try {
        const closedOrder = await store.payOpenTableOrder(activeOpenTabId, {
          paymentMethod: posPayment,
          cashReceived,
          items: JSON.parse(JSON.stringify(posCart)),
        });
        activeOpenTabId = null;
        posCart = [];
        document.getElementById("pos-customer-name").value = "";
        document.getElementById("pos-cash-received").value = "";
        renderPosOpenTables();
        renderPosTicket();
        renderAll();
        if (closedOrder) openReceiptModal(closedOrder);
        showToast(`💰 Cuenta ${closedOrder?.tableOrAddress || ""} cobrada y cerrada (${posPayment})`);
      } catch (err) {
        showToast(`❌ ${err?.message || "No se pudo cerrar la cuenta"}`);
      }
      return;
    }

    const order = await store.submitPosOrder({
      source: "POS Caja",
      serviceType: posServiceType,
      tableOrAddress,
      customerName,
      paymentMethod: posPayment,
      paymentStatus: "pagado",
      status: "preparando", // Ventas de caja entran directo a cocina
      items: JSON.parse(JSON.stringify(posCart)),
      deliveryFee: posServiceType === "Delivery" ? Math.max(0, Number(posDeliveryFee || 0)) : 0,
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
    const allOrders = store.getOrders();
    const pendingCount = allOrders.filter((o) => o.status === "nuevo").length;
    const badge = document.getElementById("oms-pending-badge");
    badge.textContent = String(pendingCount);
    badge.style.display = pendingCount > 0 ? "grid" : "none";

    const q = omsSearch.trim().toLowerCase();
    const filtered = allOrders.filter((o) => {
      if (o.status === "cancelado") return false;
      let okFilter = true;
      if (omsFilter === "Carta Digital") {
        okFilter = o.source === "Carta Digital" || o.serviceType === "Delivery";
      } else if (omsFilter === "Mesas" || omsFilter === "QR Mesa") {
        okFilter =
          o.source === "Mesas" ||
          o.source === "QR Mesa" ||
          (o.serviceType === "Salón" && o.paymentStatus === "abierta");
      } else if (omsFilter === "POS Caja") {
        okFilter = o.source === "POS Caja";
      }
      const okQ =
        !q ||
        String(o.id || "").toLowerCase().includes(q) ||
        String(o.customerName || "").toLowerCase().includes(q) ||
        String(o.tableOrAddress || "").toLowerCase().includes(q);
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
                      ${
                        o.paymentStatus === "abierta"
                          ? `<button type="button" class="oms-action-icon" title="Cobrar cuenta abierta" data-oms-pay-mesa="${o.id}" style="background:#ecfdf5;border-color:#86efac;color:#065f46">💰</button>`
                          : ""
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
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        const orderId = btn.dataset.omsAdvance;
        const nextStatus = btn.dataset.next;
        btn.disabled = true;
        btn.textContent = "Actualizando...";
        try {
          await store.updateOrderStatus(orderId, nextStatus);
          renderAll();
          showToast(`Pedido ${orderId} movido a "${nextStatus}"`);
        } finally {
          btn.disabled = false;
        }
      });
    });

    board.querySelectorAll("[data-oms-cancel]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        const orderId = btn.dataset.omsCancel;
        btn.disabled = true;
        try {
          await store.updateOrderStatus(orderId, "cancelado");
          renderAll();
          showToast(`Pedido ${orderId} cancelado`);
        } finally {
          btn.disabled = false;
        }
      });
    });

    board.querySelectorAll("[data-oms-receipt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = store.getOrders().find((o) => o.id === btn.dataset.omsReceipt);
        if (order) openReceiptModal(order);
      });
    });

    board.querySelectorAll("[data-oms-pay-mesa]").forEach((btn) => {
      btn.addEventListener("click", () => openMesaPayModal(btn.dataset.omsPayMesa));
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

  /* --- 3C. CAJA / TURNOS, EGRESOS, ARQUEO Y TICKET DE CIERRE (58mm) --- */
  let cachedCurrentShift = null;
  let cachedCashHistory = [];

  function printCashCloseTicket(shift) {
    if (!shift) return;
    const brand = store.getBrand();
    const diff = Number(shift.difference || 0);
    const diffLabel =
      Math.abs(diff) < 1
        ? "CUADRADA ($ 0)"
        : diff > 0
          ? `SOBRANTE (+${formatMoney(diff)})`
          : `FALTANTE (-${formatMoney(Math.abs(diff))})`;

    const win = window.open("", "_blank", "width=340,height=640");
    if (!win) {
      showToast("⚠️ Permite ventanas emergentes para imprimir el ticket de cierre.");
      return;
    }
    win.document.write(`
      <!doctype html>
      <html lang="es"><head><meta charset="utf-8"><title>Cierre ${esc(shift.id)}</title>
      <style>
        @page { size: 58mm auto; margin: 0; }
        * { box-sizing: border-box; font-weight: 700; }
        html, body { margin: 0; padding: 0; width: 58mm; background: #fff; color: #000; font-family: "Courier New", Courier, monospace; font-size: 11.5px; font-weight: 700; line-height: 1.35; -webkit-print-color-adjust: exact; }
        .wrap { width: 54mm; margin: 0 auto; padding: 3mm 1.5mm 6mm; }
        .tc { text-align: center; }
        .div { border-top: 1.5px dashed #000; margin: 5px 0; }
        .row { display: flex; justify-content: space-between; gap: 6px; margin: 2px 0; }
        .b { font-weight: 900; }
      </style></head><body>
      <div class="wrap">
        <div class="tc">
          <div class="b" style="font-size:13px">${esc(brand.name || "Mi Pueblo")}</div>
          <div class="b">CIERRE / ARQUEO DE CAJA</div>
          <div>Turno: ${esc(shift.id)}</div>
        </div>
        <div class="div"></div>
        <div>Apertura: ${new Date(shift.openedAt).toLocaleString("es-CO")}</div>
        <div>Cierre: ${shift.closedAt ? new Date(shift.closedAt).toLocaleString("es-CO") : "-"}</div>
        <div>Resp: ${esc(shift.closedBy || shift.openedBy || "Admin")}</div>
        <div class="div"></div>
        <div class="row"><span>Base Inicial</span><span>${formatMoney(shift.openingCash)}</span></div>
        <div class="row"><span>Ventas Efectivo</span><span>${formatMoney(shift.cashSales)}</span></div>
        <div class="row"><span>Nequi / Transf.</span><span>${formatMoney(shift.transferSales)}</span></div>
        <div class="row"><span>Total Domicilios</span><span>${formatMoney(shift.deliverySales)}</span></div>
        <div class="row"><span>Egresos (${(shift.expenses || []).length})</span><span>-${formatMoney(shift.totalExpenses)}</span></div>
        ${
          (shift.expenses || []).length
            ? `<div class="div"></div><div class="b">Detalle Egresos:</div>` +
              shift.expenses
                .map((e) => `<div class="row"><span>• ${esc(e.concept)}</span><span>${formatMoney(e.amount)}</span></div>`)
                .join("")
            : ""
        }
        <div class="div"></div>
        <div class="row b"><span>Efectivo Esperado</span><span>${formatMoney(shift.expectedCash)}</span></div>
        <div class="row b"><span>Efectivo Contado</span><span>${formatMoney(shift.countedCash)}</span></div>
        <div class="row b" style="font-size:12px;margin-top:4px"><span>RESULTADO</span><span>${diffLabel}</span></div>
        ${shift.notes ? `<div class="div"></div><div>Obs: ${esc(shift.notes)}</div>` : ""}
        <div class="div"></div>
        <div class="tc" style="font-size:10px">Generado por ${esc(brand.name || "Mi Pueblo")} POS</div>
      </div>
      <script>window.onload=function(){setTimeout(function(){window.focus();window.print();},250);};window.onafterprint=function(){window.close();};<\/script>
      </body></html>
    `);
    win.document.close();
  }

  function updateCashDiffPreview() {
    const preview = document.getElementById("cash-diff-preview");
    const input = document.getElementById("cash-counted-input");
    if (!preview || !cachedCurrentShift) return;
    const raw = input?.value.trim() || "";
    if (raw === "") {
      preview.style.background = "#f5f5f4";
      preview.style.color = "#44403c";
      preview.textContent = "Ingresa el efectivo físico contado para ver el cuadre.";
      return;
    }
    const counted = Number(raw);
    const diff = counted - Number(cachedCurrentShift.expectedCash || 0);
    if (Math.abs(diff) < 1) {
      preview.style.background = "#ecfdf5";
      preview.style.color = "#065f46";
      preview.textContent = "✅ Caja CUADRADA exacta ($ 0 de diferencia)";
    } else if (diff > 0) {
      preview.style.background = "#eff6ff";
      preview.style.color = "#1d4ed8";
      preview.textContent = `📈 SOBRANTE de +${formatMoney(diff)}`;
    } else {
      preview.style.background = "#fef2f2";
      preview.style.color = "#b91c1c";
      preview.textContent = `⚠️ FALTANTE de -${formatMoney(Math.abs(diff))}`;
    }
  }

  async function renderCashView() {
    if (!store.getCurrentCashShift) return;
    const [current, history] = await Promise.all([
      store.getCurrentCashShift(),
      store.getCashHistory(),
    ]);
    cachedCurrentShift = current;
    cachedCashHistory = Array.isArray(history) ? history : [];

    const badge = document.getElementById("cash-open-badge");
    if (badge) badge.style.display = current ? "grid" : "none";

    const closedPanel = document.getElementById("cash-closed-panel");
    const openPanel = document.getElementById("cash-open-panel");
    if (closedPanel) closedPanel.style.display = current ? "none" : "block";
    if (openPanel) openPanel.style.display = current ? "block" : "none";

    if (current) {
      const kpisEl = document.getElementById("cash-live-kpis");
      if (kpisEl) {
        kpisEl.innerHTML = `
          <div class="kpi-card">
            <div class="kpi-label">Base Inicial (${esc(current.id)})</div>
            <div class="kpi-value">${formatMoney(current.openingCash)}</div>
            <div class="kpi-sub">Abierta ${timeAgo(current.openedAt)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">💵 Ventas Efectivo</div>
            <div class="kpi-value" style="color:#059669">${formatMoney(current.cashSales)}</div>
            <div class="kpi-sub">${current.ordersCount || 0} pedidos cobrados</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">💜 Nequi / Transf. / Llave</div>
            <div class="kpi-value" style="color:#3b00ff">${formatMoney(current.transferSales)}</div>
            <div class="kpi-sub">Domicilios: ${formatMoney(current.deliverySales)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">💸 Efectivo Esperado</div>
            <div class="kpi-value">${formatMoney(current.expectedCash)}</div>
            <div class="kpi-sub">Egresos: -${formatMoney(current.totalExpenses)}</div>
          </div>
        `;
      }

      const formulaEl = document.getElementById("cash-expected-formula");
      if (formulaEl) {
        formulaEl.innerHTML = `
          <strong>Efectivo esperado:</strong> Base (${formatMoney(current.openingCash)}) + Efectivo (${formatMoney(current.cashSales)}) − Egresos (${formatMoney(current.totalExpenses)}) = <strong style="color:#065f46">${formatMoney(current.expectedCash)}</strong>
        `;
      }

      const expListEl = document.getElementById("cash-expenses-list");
      if (expListEl) {
        const exps = current.expenses || [];
        expListEl.innerHTML = exps.length
          ? exps
              .map(
                (e) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:0.5rem 0.65rem;border:1px solid #e7e5e4;border-radius:10px;background:#fafaf9;font-size:0.8rem">
                  <div>
                    <strong>${esc(e.concept)}</strong>
                    <div style="font-size:0.7rem;color:#78716c">${esc(e.recordedBy || "Admin")} · ${new Date(e.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                  </div>
                  <strong style="color:#b91c1c">-${formatMoney(e.amount)}</strong>
                </div>
              `
              )
              .join("")
          : `<div style="font-size:0.78rem;color:#78716c;text-align:center;padding:1rem 0">Sin egresos registrados en este turno.</div>`;
      }
      updateCashDiffPreview();
    }

    const histCount = document.getElementById("cash-history-count");
    if (histCount) histCount.textContent = String(cachedCashHistory.length);
    const histBody = document.getElementById("cash-history-tbody");
    if (histBody) {
      histBody.innerHTML = cachedCashHistory.length
        ? cachedCashHistory
            .map((s) => {
              const d = Number(s.difference || 0);
              const badgeHtml =
                Math.abs(d) < 1
                  ? `<span class="status-pill status-entregado">Cuadrada</span>`
                  : d > 0
                    ? `<span class="status-pill status-listo">+${formatMoney(d)}</span>`
                    : `<span class="status-pill status-cancelado">-${formatMoney(Math.abs(d))}</span>`;
              return `
                <tr>
                  <td>
                    <strong>${esc(s.id)}</strong>
                    <div style="font-size:0.72rem;color:#78716c">${s.closedAt ? new Date(s.closedAt).toLocaleString("es-CO") : "-"}</div>
                  </td>
                  <td>${formatMoney(s.openingCash)} + <strong>${formatMoney(s.cashSales)}</strong></td>
                  <td>${formatMoney(s.transferSales)}</td>
                  <td style="color:#b91c1c">-${formatMoney(s.totalExpenses)}</td>
                  <td>${formatMoney(s.expectedCash)} / <strong>${formatMoney(s.countedCash)}</strong></td>
                  <td>${badgeHtml}</td>
                  <td><button type="button" class="btn-secondary" data-print-cash="${esc(s.id)}" style="height:28px;padding:0 0.6rem;font-size:0.72rem">🖨️ Ticket</button></td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="7" style="text-align:center;color:#a8a29e;padding:1.5rem">Aún no hay cierres de caja registrados.</td></tr>`;

      histBody.querySelectorAll("[data-print-cash]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = cachedCashHistory.find((x) => x.id === btn.dataset.printCash);
          if (found) printCashCloseTicket(found);
        });
      });
    }
  }

  document.getElementById("btn-open-cash-shift")?.addEventListener("click", async () => {
    const val = Number(document.getElementById("cash-opening-input")?.value || 0);
    if (val < 0) return;
    await store.openCashShift(val);
    await renderCashView();
    showToast(`🔓 Turno de caja abierto con base ${formatMoney(val)}`);
  });

  document.getElementById("btn-add-cash-expense")?.addEventListener("click", async () => {
    const conceptEl = document.getElementById("cash-expense-concept");
    const amountEl = document.getElementById("cash-expense-amount");
    const concept = conceptEl?.value.trim() || "";
    const amount = Number(amountEl?.value || 0);
    if (!concept || amount <= 0) {
      showToast("⚠️ Ingresa concepto y monto del egreso");
      return;
    }
    await store.addCashExpense(concept, amount);
    if (conceptEl) conceptEl.value = "";
    if (amountEl) amountEl.value = "";
    await renderCashView();
    showToast(`💸 Egreso registrado: ${concept} (${formatMoney(amount)})`);
  });

  document.getElementById("cash-counted-input")?.addEventListener("input", updateCashDiffPreview);

  document.getElementById("btn-close-cash-shift")?.addEventListener("click", async () => {
    if (!cachedCurrentShift) return;
    const raw = document.getElementById("cash-counted-input")?.value.trim() || "";
    if (raw === "") {
      showToast("⚠️ Ingresa el efectivo físico contado antes de cerrar.");
      return;
    }
    const counted = Number(raw);
    const notes = document.getElementById("cash-close-notes")?.value.trim() || "";
    if (!window.confirm(`¿Cerrar turno ${cachedCurrentShift.id} con efectivo contado ${formatMoney(counted)}?`)) return;
    const closed = await store.closeCashShift(counted, notes);
    document.getElementById("cash-counted-input").value = "";
    document.getElementById("cash-close-notes").value = "";
    await renderCashView();
    showToast(`🔒 Turno ${closed?.id || ""} cerrado y guardado en historial`);
    if (closed) printCashCloseTicket(closed);
  });

  /* --- 4. CATÁLOGO MANAGER (+ 86 RÁPIDO POR CATEGORÍA) --- */
  function renderCatalogManager() {
    const products = store.getProducts();
    const cat86Wrap = document.getElementById("catalog-86-cats");
    if (cat86Wrap) {
      cat86Wrap.innerHTML = cfg.categories
        .map((c) => {
          const items = products.filter((p) => p.category === c.id);
          const activeCount = items.filter((p) => p.available !== false).length;
          const allPaused = items.length > 0 && activeCount === 0;
          return `
            <button
              type="button"
              class="toggle-avail-btn ${allPaused ? "off" : "on"}"
              data-toggle-cat86="${c.id}"
              data-next-avail="${allPaused ? "true" : "false"}"
              style="padding:0.4rem 0.85rem;font-size:0.76rem"
            >
              ${allPaused ? "🚫" : "✅"} ${esc(c.label)} (${activeCount}/${items.length})
            </button>
          `;
        })
        .join("");

      cat86Wrap.querySelectorAll("[data-toggle-cat86]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const catId = btn.dataset.toggleCat86;
          const nextAvail = btn.dataset.nextAvail === "true";
          store.setCategoryAvailability(catId, nextAvail);
          renderAll();
          showToast(
            nextAvail
              ? `✅ Categoría "${catId}" reactivada en POS y Carta Digital`
              : `🚫 Categoría "${catId}" marcada como AGOTADA (86)`
          );
        });
      });
    }

    const tbody = document.getElementById("catalog-tbody");
    const catMap = Object.fromEntries(cfg.categories.map((c) => [c.id, c.label]));
    tbody.innerHTML = products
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
    const cfgFee = document.getElementById("cfg-delivery-fee");
    if (cfgFee) {
      const fee = Number(b.deliveryFee);
      cfgFee.value = Number.isFinite(fee) && fee >= 0 ? String(fee) : "3000";
    }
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
        deliveryFee: Math.max(0, Number(document.getElementById("cfg-delivery-fee")?.value ?? 3000) || 0),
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
      posDeliveryFee = getDefaultDeliveryFee();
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

  /* --- MODAL TICKET / COMANDA (TÉRMICA POS-58 / POS-80) --- */
  const receiptModal = document.getElementById("receipt-modal");
  let lastReceiptOrder = null;

  function buildReceiptHtml(order) {
    const brand = store.getBrand();
    const change = Math.max(0, (order.cashReceived || order.total) - order.total);
    const itemsSubtotal = (order.items || []).reduce(
      (acc, it) => acc + Number(it.unitPrice || 0) * Number(it.qty || 1),
      0
    );
    const isDelivery = order.serviceType === "Delivery";
    const deliveryFee = isDelivery ? Math.max(0, Number(order.total || 0) - itemsSubtotal) : 0;

    return `
      <div class="t-center">
        <strong class="t-brand">${esc(brand.name || "Mi Pueblo")}</strong><br />
        ${brand.address ? `<span>${esc(brand.address)}</span><br />` : ""}
        ${brand.phoneDisplay ? `<span>Tel: ${esc(brand.phoneDisplay)}</span><br />` : ""}
        <strong>COMANDA / TICKET #${esc(order.id)}</strong>
      </div>
      <div class="thermal-divider"></div>
      <div>Fecha: ${new Date(order.createdAt).toLocaleString("es-CO")}</div>
      <div>Canal: ${esc(order.source)} (${esc(order.serviceType)})</div>
      <div>Cliente: ${esc(order.customerName)}</div>
      <div>${isDelivery ? "Dir" : "Mesa"}: ${esc(order.tableOrAddress)}</div>
      <div>Pago: ${esc(order.paymentMethod)}</div>
      <div class="thermal-divider"></div>
      ${(order.items || [])
        .map(
          (it) => `
          <div class="t-row">
            <span class="t-item-name">${it.qty}x ${esc(it.name)}</span>
            <span class="t-item-price">${formatMoney(Number(it.unitPrice || 0) * Number(it.qty || 1))}</span>
          </div>
          ${it.extras?.length ? `<div class="t-sub">+ ${it.extras.map((e) => esc(formatExtraLabel(e))).join(", ")}</div>` : ""}
          ${it.notes ? `<div class="t-sub">Nota: ${esc(it.notes)}</div>` : ""}
        `
        )
        .join("")}
      <div class="thermal-divider"></div>
      ${
        deliveryFee > 0
          ? `<div class="t-row"><span>Subtotal</span><span>${formatMoney(itemsSubtotal)}</span></div>
             <div class="t-row"><span>Domicilio</span><span>${formatMoney(deliveryFee)}</span></div>`
          : ""
      }
      <div class="t-row t-total">
        <span>TOTAL</span>
        <span>${formatMoney(order.total)}</span>
      </div>
      ${
        order.paymentMethod === "Efectivo"
          ? `<div class="t-row"><span>Recibido</span><span>${formatMoney(order.cashReceived || order.total)}</span></div>
             <div class="t-row"><span>Vuelto</span><span>${formatMoney(change)}</span></div>`
          : ""
      }
      <div class="thermal-divider"></div>
      <div class="t-center t-foot">¡Gracias por tu preferencia!</div>
    `;
  }

  function printThermalReceipt(order) {
    if (!order) return;
    const html = buildReceiptHtml(order);
    const win = window.open("", "_blank", "width=340,height=600");
    if (!win) {
      showToast("⚠️ Permite ventanas emergentes para imprimir el ticket térmico.");
      return;
    }
    win.document.write(`
      <!doctype html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Ticket #${esc(order.id)}</title>
        <style>
          @page {
            size: 58mm auto;
            margin: 0;
          }
          * { box-sizing: border-box; font-weight: 700; }
          html, body {
            margin: 0;
            padding: 0;
            width: 58mm;
            background: #fff;
            color: #000;
            font-family: "Courier New", Courier, monospace;
            font-size: 11.5px;
            font-weight: 700;
            line-height: 1.34;
            -webkit-print-color-adjust: exact;
          }
          .ticket-wrap {
            width: 54mm;
            margin: 0 auto;
            padding: 3mm 1.5mm 6mm;
          }
          .t-center { text-align: center; }
          .t-brand { font-size: 14px; font-weight: 900; letter-spacing: 0.02em; }
          .thermal-divider {
            border-top: 1.5px dashed #000;
            margin: 5px 0;
          }
          .t-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 6px;
            margin: 2px 0;
          }
          .t-item-name { flex: 1; word-break: break-word; font-weight: 700; }
          .t-item-price { white-space: nowrap; font-weight: 900; }
          .t-sub {
            font-size: 10.5px;
            padding-left: 8px;
            color: #000;
            font-weight: 700;
          }
          .t-total {
            font-weight: 900;
            font-size: 13.5px;
            margin-top: 3px;
          }
          .t-foot {
            font-size: 10.5px;
            font-weight: 700;
            margin-top: 4px;
          }
        </style>
      </head>
      <body>
        <div class="ticket-wrap">${html}</div>
        <script>
          window.onload = function () {
            setTimeout(function () {
              window.focus();
              window.print();
            }, 250);
          };
          window.onafterprint = function () {
            window.close();
          };
        <\/script>
      </body>
      </html>
    `);
    win.document.close();
  }

  function openReceiptModal(order) {
    lastReceiptOrder = order;
    document.getElementById("receipt-printable").innerHTML = buildReceiptHtml(order);
    receiptModal.classList.add("open");
  }

  document.getElementById("btn-close-receipt").addEventListener("click", () => {
    receiptModal.classList.remove("open");
  });
  document.getElementById("btn-print-receipt").addEventListener("click", () => {
    printThermalReceipt(lastReceiptOrder);
  });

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
    renderPosOpenTables();
    renderPosCategories();
    renderPosGrid();
    renderPosTicket();
    renderOms();
    renderMesasQrView();
    renderCashView();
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
