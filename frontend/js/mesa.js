/* ==========================================================================
   Mi Pueblo — Carta Digital en Mesa (QR) con Cuenta Abierta en POS
   ========================================================================== */

(() => {
  const cfg = window.TEMPLATE_CONFIG;
  const store = window.AppStore;
  if (!cfg) return;

  const MAX_QTY_PER_ITEM = 20;
  const TABLES_COUNT = 12;

  const escHtml = (str) =>
    String(str ?? "").replace(
      /[&<>"']/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])
    );

  if (store) store.applyThemeColors();

  const getLiveBrand = () => (store ? store.getBrand() : cfg.brand);
  const getLiveProducts = () => (store ? store.getProducts() : cfg.products);

  const brand = getLiveBrand();
  document.querySelectorAll("[data-brand]").forEach((el) => {
    const key = el.getAttribute("data-brand");
    if (brand[key]) el.textContent = brand[key];
  });
  const menuLogoEl = document.getElementById("menu-brand-logo");
  const liveSite = store ? store.getSiteContent() : null;
  if (menuLogoEl && liveSite?.photos?.logo) {
    menuLogoEl.src = liveSite.photos.logo;
  }

  const formatMoney = (amount) => {
    const b = getLiveBrand();
    const num = Math.round(Number(amount || 0));
    const formatted = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${b.currency || "$"} ${formatted}`;
  };

  /* --- Detección de Mesa desde el QR (?mesa=3 o ?table=3) --- */
  const params = new URLSearchParams(window.location.search);
  const rawMesaParam = params.get("mesa") || params.get("table") || "";
  const normalizeMesa = (raw) => {
    const clean = String(raw || "").trim();
    if (!clean) return "";
    return /^\d+$/.test(clean) ? `Mesa ${clean}` : clean;
  };

  let currentMesa = normalizeMesa(rawMesaParam) || localStorage.getItem("mp_active_qr_mesa") || "";
  let currentOpenTab = null;
  let activeCategory = "all";
  let searchQuery = "";
  let cart = [];

  const getCartKey = () => `mp_mesa_cart_${(currentMesa || "Mesa 1").toLowerCase().replace(/\s+/g, "_")}`;

  function loadCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(getCartKey()) || "[]");
      cart = Array.isArray(saved) ? saved : [];
    } catch {
      cart = [];
    }
  }
  function saveCart() {
    localStorage.setItem(getCartKey(), JSON.stringify(cart));
  }

  /* --- Referencias DOM --- */
  const headerMesaLabel = document.getElementById("header-mesa-label");
  const cartMesaEyebrow = document.getElementById("cart-mesa-eyebrow");
  const summaryMesaEyebrow = document.getElementById("summary-mesa-eyebrow");
  const summaryMesaName = document.getElementById("summary-mesa-name");
  const btnChangeMesa = document.getElementById("btn-change-mesa");

  const openTabBanner = document.getElementById("open-tab-banner");
  const openTabTitle = document.getElementById("open-tab-title");
  const openTabSub = document.getElementById("open-tab-sub");
  const btnViewOpenTab = document.getElementById("btn-view-open-tab");

  const categoryBar = document.getElementById("app-category-bar");
  const productsGrid = document.getElementById("app-products-grid");
  const headingTitle = document.getElementById("catalog-heading-title");
  const catalogCount = document.getElementById("catalog-count");
  const searchInput = document.getElementById("app-search-input");

  const headerCartBtn = document.getElementById("header-cart-btn");
  const headerCartBadge = document.getElementById("header-cart-badge");
  const cartSidebar = document.getElementById("cart-sidebar");
  const cartBackdrop = document.getElementById("cart-mobile-backdrop");
  const cartCloseMobile = document.getElementById("cart-close-mobile");
  const cartBody = document.getElementById("cart-body");
  const clearCartBtn = document.getElementById("clear-cart-btn");
  const subtotalLabel = document.getElementById("cart-subtotal-label");
  const subtotalVal = document.getElementById("cart-subtotal-val");
  const totalVal = document.getElementById("cart-total-val");
  const openSummaryBtn = document.getElementById("open-summary-btn");
  const openSummaryLabel = document.getElementById("open-summary-label");

  // Modal Producto
  const productModal = document.getElementById("product-modal");
  const modalImg = document.getElementById("modal-product-img");
  const modalTitle = document.getElementById("modal-product-title");
  const modalBasePrice = document.getElementById("modal-product-base-price");
  const modalDesc = document.getElementById("modal-product-desc");
  const variantsSection = document.getElementById("modal-variants-section");
  const variantsTitle = document.getElementById("modal-variants-title");
  const variantsGrid = document.getElementById("modal-variants-grid");
  const flavorsSection = document.getElementById("modal-flavors-section");
  const flavorsGrid = document.getElementById("modal-flavors-grid");
  const extrasSection = document.getElementById("modal-extras-section");
  const extrasGrid = document.getElementById("modal-extras-grid");
  const notesInput = document.getElementById("modal-notes-input");
  const modalQtyVal = document.getElementById("modal-qty-val");
  const modalSubmitLabel = document.getElementById("modal-submit-label");
  const modalSubmitPrice = document.getElementById("modal-submit-price");

  // Modal Confirmación a Cocina
  const summaryModal = document.getElementById("summary-modal");
  const summaryList = document.getElementById("summary-items-list");
  const summaryTotalVal = document.getElementById("summary-total-val");
  const mesaCustomerName = document.getElementById("mesa-customer-name");
  const mesaOrderNotes = document.getElementById("mesa-order-notes");
  const sendKitchenBtn = document.getElementById("send-kitchen-btn");
  const sendKitchenLabel = document.getElementById("send-kitchen-label");

  // Modal Ver Cuenta Abierta
  const openTabModal = document.getElementById("open-tab-modal");
  const tabModalEyebrow = document.getElementById("tab-modal-eyebrow");
  const tabModalTitle = document.getElementById("tab-modal-title");
  const openTabItemsList = document.getElementById("open-tab-items-list");
  const openTabTotalVal = document.getElementById("open-tab-total-val");

  // Modal Selector de Mesa
  const mesaPickerModal = document.getElementById("mesa-picker-modal");
  const mesaGridPicker = document.getElementById("mesa-grid-picker");
  const mesaToast = document.getElementById("mesa-toast");

  let toastTimer = null;
  function showToast(msg) {
    if (!mesaToast) return;
    mesaToast.textContent = msg;
    mesaToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => mesaToast.classList.remove("show"), 3600);
  }

  function updateMesaLabels() {
    const label = currentMesa || "Mesa 1";
    document.title = `${label} · Carta en el Local — ${getLiveBrand().name}`;
    if (headerMesaLabel) headerMesaLabel.textContent = label;
    if (cartMesaEyebrow) cartMesaEyebrow.textContent = `🍽️ PEDIDO EN EL LOCAL · ${label.toUpperCase()}`;
    if (summaryMesaEyebrow) summaryMesaEyebrow.textContent = `🍽️ CUENTA ABIERTA · ${label.toUpperCase()}`;
    if (summaryMesaName) summaryMesaName.textContent = label;
    updateOpenTabUI();
  }

  function updateOpenTabUI() {
    const label = currentMesa || "Mesa 1";
    if (currentOpenTab && openTabBanner) {
      const count = (currentOpenTab.items || []).reduce((acc, i) => acc + Number(i.qty || 1), 0);
      openTabTitle.textContent = `🧾 Cuenta Abierta (${currentOpenTab.id}) · ${label} · ${formatMoney(currentOpenTab.total)}`;
      openTabSub.textContent = `${count} ${count === 1 ? "plato pedido" : "platos pedidos"} · Sigue agregando o paga en caja al terminar.`;
      openTabBanner.style.display = "flex";
    } else if (openTabBanner) {
      openTabBanner.style.display = "none";
    }

    if (openSummaryLabel) {
      openSummaryLabel.textContent = currentOpenTab
        ? `➕ AGREGAR A MI CUENTA (${label.toUpperCase()})`
        : `🍽️ ENVIAR A COCINA (${label.toUpperCase()})`;
    }
    if (sendKitchenLabel) {
      sendKitchenLabel.textContent = currentOpenTab
        ? `➕ AGREGAR A CUENTA DE ${label.toUpperCase()} →`
        : `🍽️ ENVIAR PEDIDO A COCINA →`;
    }
  }

  async function refreshOpenTab() {
    if (!store?.fetchOpenTableOrder || !currentMesa) return;
    currentOpenTab = await store.fetchOpenTableOrder(currentMesa);
    updateOpenTabUI();
  }

  function selectMesa(mesaLabel) {
    currentMesa = normalizeMesa(mesaLabel) || "Mesa 1";
    localStorage.setItem("mp_active_qr_mesa", currentMesa);
    loadCart();
    updateMesaLabels();
    renderCart();
    renderCatalog();
    refreshOpenTab();
    mesaPickerModal?.classList.remove("open");
  }

  function openMesaPicker() {
    if (!mesaGridPicker) return;
    const configured = store?.getQrTables ? store.getQrTables() : null;
    const tableNames =
      Array.isArray(configured) && configured.length > 0
        ? configured.map((t) => t.name)
        : Array.from({ length: TABLES_COUNT }, (_, i) => `Mesa ${i + 1}`);
    mesaGridPicker.innerHTML = tableNames
      .map((m) => {
        const active = currentMesa.toLowerCase() === m.toLowerCase() ? "active" : "";
        return `<button type="button" class="mesa-pick-btn ${active}" data-pick-mesa="${escHtml(m)}">🍽️ ${escHtml(m)}</button>`;
      })
      .join("");
    mesaGridPicker.querySelectorAll("[data-pick-mesa]").forEach((btn) => {
      btn.addEventListener("click", () => selectMesa(btn.dataset.pickMesa));
    });
    mesaPickerModal?.classList.add("open");
  }

  btnChangeMesa?.addEventListener("click", openMesaPicker);
  document.getElementById("mesa-picker-close")?.addEventListener("click", () => {
    if (!currentMesa) selectMesa("Mesa 1");
    else mesaPickerModal?.classList.remove("open");
  });

  /* --- Ver Cuenta Abierta Modal --- */
  btnViewOpenTab?.addEventListener("click", () => {
    if (!currentOpenTab) return;
    tabModalEyebrow.textContent = `🧾 CUENTA ABIERTA · ${currentOpenTab.id}`;
    tabModalTitle.textContent = `Consumo de ${currentMesa}`;
    openTabTotalVal.textContent = formatMoney(currentOpenTab.total);
    openTabItemsList.innerHTML = (currentOpenTab.items || [])
      .map(
        (it) => `
        <div class="summary-item">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem">
            <strong>${it.qty}x ${escHtml(it.name)}</strong>
            <strong>${formatMoney(Number(it.unitPrice || 0) * Number(it.qty || 1))}</strong>
          </div>
          ${
            it.extras?.length
              ? `<div class="summary-pills">${it.extras
                  .map((e) => `<span class="pill-extra">+ ${escHtml(e.name)}</span>`)
                  .join("")}</div>`
              : ""
          }
          ${it.notes ? `<div style="font-size:0.76rem;color:#57534e;margin-top:0.25rem">📝 ${escHtml(it.notes)}</div>` : ""}
        </div>
      `
      )
      .join("");
    openTabModal?.classList.add("open");
  });
  document.getElementById("open-tab-modal-close")?.addEventListener("click", () => {
    openTabModal?.classList.remove("open");
  });
  openTabModal?.addEventListener("click", (e) => {
    if (e.target === openTabModal) openTabModal.classList.remove("open");
  });

  /* --- Categorías --- */
  const allCategories = [{ id: "all", label: "Toda la Carta" }, ...cfg.categories];

  function renderCategories() {
    categoryBar.innerHTML = allCategories
      .map(
        (c) => `
        <button type="button" class="cat-pill ${c.id === activeCategory ? "active" : ""}" data-cat="${c.id}">
          ${c.label}
        </button>
      `
      )
      .join("");
    categoryBar.querySelectorAll(".cat-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.dataset.cat;
        renderCategories();
        renderCatalog();
      });
    });
  }

  /* --- Catálogo (agrupando variantes Individual / Para 2 / Combo) --- */
  const variantGroups = Array.isArray(cfg.variantGroups) ? cfg.variantGroups : [];
  function getVariantGroupForProduct(productId) {
    return variantGroups.find((g) => g.options.some((opt) => opt.productId === productId)) || null;
  }

  function getGroupQtyInCart(productIds) {
    return cart.filter((i) => productIds.includes(i.productId)).reduce((acc, i) => acc + i.qty, 0);
  }

  function buildCatalogEntries(productsList) {
    const byId = new Map(productsList.map((p) => [p.id, p]));
    const consumed = new Set();
    const entries = [];

    for (const p of productsList) {
      if (consumed.has(p.id)) continue;
      const group = getVariantGroupForProduct(p.id);
      if (group) {
        const availableOpts = group.options
          .map((opt) => ({ ...opt, product: byId.get(opt.productId) }))
          .filter((opt) => opt.product);
        if (availableOpts.length > 1) {
          availableOpts.forEach((opt) => consumed.add(opt.product.id));
          const primary = availableOpts[0].product;
          const minPrice = Math.min(...availableOpts.map((opt) => Number(opt.product.price || 0)));
          entries.push({
            id: primary.id,
            category: primary.category,
            name: group.displayName,
            description: primary.description,
            image: primary.image,
            price: minPrice,
            priceFrom: true,
            variantIds: availableOpts.map((opt) => opt.product.id),
          });
          continue;
        }
      }
      consumed.add(p.id);
      entries.push({
        id: p.id,
        category: p.category,
        name: p.name,
        description: p.description,
        image: p.image,
        price: p.price,
        priceFrom: Boolean(p.priceFrom),
        variantIds: [p.id],
      });
    }
    return entries;
  }

  function renderCatalog() {
    const q = searchQuery.trim().toLowerCase();
    const catObj = allCategories.find((c) => c.id === activeCategory);
    headingTitle.textContent = q ? `Resultados para "${searchQuery}"` : catObj?.label || "Toda la Carta";

    const availableProducts = getLiveProducts().filter((p) => p.available !== false);
    const filtered = buildCatalogEntries(availableProducts).filter((p) => {
      const matchesCat = activeCategory === "all" || p.category === activeCategory;
      const matchesQuery =
        !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      return q ? matchesQuery : matchesCat && matchesQuery;
    });

    catalogCount.textContent = `${filtered.length} ${filtered.length === 1 ? "opción" : "opciones"}`;

    if (filtered.length === 0) {
      productsGrid.innerHTML = `
        <div class="cart-empty" style="grid-column: 1 / -1">
          <div class="cart-empty-icon">🔍</div>
          <strong>No encontramos ese plato</strong>
          <p>Prueba buscando otra palabra o cambia de categoría.</p>
        </div>
      `;
      return;
    }

    productsGrid.innerHTML = filtered
      .map((p) => {
        const qtyInCart = getGroupQtyInCart(p.variantIds);
        return `
          <article class="product-card" data-product-id="${p.id}">
            <div>
              <div class="product-thumb-wrap">
                <img src="${p.image}" alt="${escHtml(p.name)}" loading="lazy" />
                ${qtyInCart > 0 ? `<span class="in-cart-pill">${qtyInCart} en pedido</span>` : ""}
              </div>
              <h3 class="product-title">${escHtml(p.name)}</h3>
              <p class="product-desc">${escHtml(p.description)}</p>
            </div>
            <div class="product-footer">
              <div class="product-price-wrap">
                ${p.priceFrom ? `<span class="price-from-label">Desde</span>` : ""}
                <span class="product-price">${formatMoney(p.price)}</span>
              </div>
              <button type="button" class="add-btn" data-add-id="${p.id}">AGREGAR</button>
            </div>
          </article>
        `;
      })
      .join("");

    productsGrid.querySelectorAll(".product-card").forEach((card) => {
      card.addEventListener("click", () => {
        const prod = getLiveProducts().find((p) => p.id === card.dataset.productId);
        if (prod) openProductModal(prod);
      });
    });
  }

  /* --- Modal de Personalización --- */
  let modalState = {
    product: null,
    editingIndex: null,
    selectedFlavors: new Set(),
    selectedExtras: new Set(),
    qty: 1,
    notes: "",
  };

  function getModalUnitPrice() {
    if (!modalState.product) return 0;
    let sum = modalState.product.price;
    modalState.selectedExtras.forEach((extraId) => {
      const ex = cfg.extras.find((e) => e.id === extraId);
      if (ex) sum += ex.price;
    });
    return sum;
  }

  function updateModalPrice() {
    modalQtyVal.textContent = modalState.qty;
    modalSubmitPrice.textContent = formatMoney(getModalUnitPrice() * modalState.qty);
    modalSubmitLabel.textContent = modalState.editingIndex !== null ? "GUARDAR CAMBIOS" : "AGREGAR AL PEDIDO";
  }

  function renderExtrasGrid() {
    extrasGrid.innerHTML = cfg.extras
      .map((ex) => {
        const sel = modalState.selectedExtras.has(ex.id);
        return `
          <button type="button" class="option-chip ${sel ? "selected" : ""}" data-extra-id="${ex.id}">
            <div>
              <span class="option-chip-name">${ex.name}</span>
              <span class="option-chip-price">+ ${formatMoney(ex.price)}</span>
            </div>
            <span class="option-check">${sel ? "✓" : ""}</span>
          </button>
        `;
      })
      .join("");

    extrasGrid.querySelectorAll("[data-extra-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.extraId;
        if (modalState.selectedExtras.has(id)) modalState.selectedExtras.delete(id);
        else modalState.selectedExtras.add(id);
        renderExtrasGrid();
        updateModalPrice();
      });
    });
  }

  function renderFlavorsGrid() {
    if (!flavorsGrid || !Array.isArray(cfg.wingFlavors)) return;
    flavorsGrid.innerHTML = cfg.wingFlavors
      .map((flv) => {
        const sel = modalState.selectedFlavors.has(flv);
        return `
          <button type="button" class="option-chip ${sel ? "selected" : ""}" data-flavor="${flv}">
            <span class="option-chip-name">${flv}</span>
            <span class="option-check">${sel ? "✓" : ""}</span>
          </button>
        `;
      })
      .join("");
    flavorsGrid.querySelectorAll("[data-flavor]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const flv = btn.dataset.flavor;
        if (modalState.selectedFlavors.has(flv)) modalState.selectedFlavors.delete(flv);
        else modalState.selectedFlavors.add(flv);
        renderFlavorsGrid();
      });
    });
  }

  function syncModalProductHeader() {
    if (!modalState.product) return;
    modalImg.src = modalState.product.image;
    modalImg.alt = modalState.product.name;
    modalTitle.textContent = modalState.product.name;
    modalBasePrice.textContent = formatMoney(modalState.product.price);
    modalDesc.textContent = modalState.product.description;
    const isAlitas = modalState.product.category === "alitas";
    if (flavorsSection) flavorsSection.style.display = isAlitas ? "block" : "none";
    if (isAlitas) renderFlavorsGrid();
    const showExtras =
      modalState.product.hasExtras !== false && modalState.product.category !== "bebidas";
    extrasSection.style.display = showExtras ? "block" : "none";
    if (showExtras) renderExtrasGrid();
  }

  function renderModalVariants() {
    if (!variantsSection || !variantsGrid || !modalState.product) return;
    const group = getVariantGroupForProduct(modalState.product.id);
    if (!group) {
      variantsSection.style.display = "none";
      return;
    }
    const live = getLiveProducts().filter((p) => p.available !== false);
    const opts = group.options
      .map((o) => ({ ...o, product: live.find((p) => p.id === o.productId) }))
      .filter((o) => o.product);

    if (opts.length <= 1) {
      variantsSection.style.display = "none";
      return;
    }

    if (variantsTitle) variantsTitle.textContent = group.prompt || "Elige tu presentación";
    variantsSection.style.display = "block";
    variantsGrid.innerHTML = opts
      .map((o) => {
        const isSel = modalState.product.id === o.product.id;
        return `
          <button type="button" class="option-chip ${isSel ? "selected" : ""}" data-variant-id="${o.product.id}">
            <div>
              <span class="option-chip-name">${escHtml(o.label)}</span>
              <span class="option-chip-price">${formatMoney(o.product.price)}</span>
            </div>
            <span class="option-check">${isSel ? "✓" : ""}</span>
          </button>
        `;
      })
      .join("");

    variantsGrid.querySelectorAll("[data-variant-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextProd = getLiveProducts().find((p) => p.id === btn.dataset.variantId);
        if (!nextProd) return;
        modalState.product = nextProd;
        syncModalProductHeader();
        renderModalVariants();
        updateModalPrice();
      });
    });
  }

  function openProductModal(product, editingIndex = null) {
    modalState.product = product;
    modalState.editingIndex = editingIndex;

    if (editingIndex !== null && cart[editingIndex]) {
      const existing = cart[editingIndex];
      modalState.selectedFlavors = new Set(existing.flavors || []);
      modalState.selectedExtras = new Set((existing.extras || []).map((e) => e.id));
      modalState.qty = existing.qty;
      modalState.notes = existing.rawNotes !== undefined ? existing.rawNotes : existing.notes || "";
    } else {
      modalState.selectedFlavors = new Set();
      modalState.selectedExtras = new Set();
      modalState.qty = 1;
      modalState.notes = "";
    }

    notesInput.value = modalState.notes;
    syncModalProductHeader();
    renderModalVariants();
    updateModalPrice();
    productModal.classList.add("open");
  }

  document.getElementById("product-modal-close")?.addEventListener("click", () => {
    productModal.classList.remove("open");
  });
  productModal.addEventListener("click", (e) => {
    if (e.target === productModal) productModal.classList.remove("open");
  });
  document.getElementById("modal-qty-minus")?.addEventListener("click", () => {
    if (modalState.qty > 1) {
      modalState.qty--;
      updateModalPrice();
    }
  });
  document.getElementById("modal-qty-plus")?.addEventListener("click", () => {
    if (modalState.qty < MAX_QTY_PER_ITEM) {
      modalState.qty++;
      updateModalPrice();
    }
  });

  document.getElementById("modal-submit-btn")?.addEventListener("click", () => {
    if (!modalState.product) return;
    const extrasObjs = Array.from(modalState.selectedExtras)
      .map((id) => cfg.extras.find((e) => e.id === id))
      .filter(Boolean);

    const chosenFlavors = Array.from(modalState.selectedFlavors);
    const rawNotes = notesInput.value.trim().slice(0, 200);
    const combinedNotes = [
      chosenFlavors.length ? `Sabores: ${chosenFlavors.join(", ")}` : "",
      rawNotes,
    ]
      .filter(Boolean)
      .join(" · ");

    const cartItem = {
      productId: modalState.product.id,
      name: modalState.product.name,
      image: modalState.product.image,
      basePrice: modalState.product.price,
      unitPrice: getModalUnitPrice(),
      qty: modalState.qty,
      creams: [],
      flavors: chosenFlavors,
      extras: extrasObjs,
      rawNotes,
      notes: combinedNotes,
    };

    if (modalState.editingIndex !== null) {
      cart[modalState.editingIndex] = cartItem;
    } else {
      const sig = JSON.stringify({
        id: cartItem.productId,
        e: extrasObjs.map((e) => e.id).sort(),
        n: cartItem.notes,
      });
      const existingIdx = cart.findIndex(
        (it) =>
          JSON.stringify({
            id: it.productId,
            e: (it.extras || []).map((e) => e.id).sort(),
            n: it.notes,
          }) === sig
      );
      if (existingIdx >= 0) {
        cart[existingIdx].qty = Math.min(MAX_QTY_PER_ITEM, cart[existingIdx].qty + cartItem.qty);
      } else {
        cart.push(cartItem);
      }
    }

    saveCart();
    renderCart();
    renderCatalog();
    productModal.classList.remove("open");
  });

  /* --- Carrito de Ronda Actual --- */
  function getCartTotal() {
    return cart.reduce((acc, it) => acc + it.unitPrice * it.qty, 0);
  }

  function renderCart() {
    const totalItems = cart.reduce((acc, it) => acc + it.qty, 0);
    const total = getCartTotal();

    headerCartBadge.textContent = totalItems;
    subtotalLabel.textContent = `Esta ronda (${totalItems} ${totalItems === 1 ? "ítem" : "ítems"}):`;
    subtotalVal.textContent = formatMoney(total);
    totalVal.textContent = formatMoney(total);
    clearCartBtn.style.display = cart.length > 0 ? "inline-block" : "none";
    openSummaryBtn.disabled = cart.length === 0;

    if (cart.length === 0) {
      cartBody.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🍽️</div>
          <strong>Agrega tus platos</strong>
          <p>Toca cualquier plato de la carta para enviarlo directo a cocina desde tu mesa.</p>
        </div>
      `;
      return;
    }

    cartBody.innerHTML = cart
      .map((item, idx) => {
        const metaLines = [];
        if (item.extras?.length) {
          metaLines.push(`<strong>Extras:</strong> ${item.extras.map((e) => escHtml(e.name)).join(", ")}`);
        }
        if (item.notes) {
          metaLines.push(`<strong>Nota:</strong> "${escHtml(item.notes)}"`);
        }
        return `
          <div class="cart-item">
            <div class="cart-item-top">
              <span class="cart-item-title">${item.qty}x ${escHtml(item.name)}</span>
              <span class="cart-item-price">${formatMoney(item.unitPrice * item.qty)}</span>
            </div>
            ${metaLines.length ? `<div class="cart-item-meta">${metaLines.join("<br/>")}</div>` : ""}
            <div class="cart-item-actions">
              <button type="button" class="edit-item-link" data-edit-idx="${idx}">Editar</button>
              <div class="qty-stepper">
                <button type="button" class="qty-btn" data-dec-idx="${idx}">−</button>
                <span class="qty-val">${item.qty}</span>
                <button type="button" class="qty-btn" data-inc-idx="${idx}">+</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    cartBody.querySelectorAll("[data-edit-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.editIdx);
        const prod = getLiveProducts().find((p) => p.id === cart[idx].productId);
        if (prod) openProductModal(prod, idx);
      });
    });
    cartBody.querySelectorAll("[data-dec-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.decIdx);
        if (cart[idx].qty > 1) cart[idx].qty--;
        else cart.splice(idx, 1);
        saveCart();
        renderCart();
        renderCatalog();
      });
    });
    cartBody.querySelectorAll("[data-inc-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.incIdx);
        if (cart[idx].qty < MAX_QTY_PER_ITEM) cart[idx].qty++;
        saveCart();
        renderCart();
        renderCatalog();
      });
    });
  }

  clearCartBtn.addEventListener("click", () => {
    cart = [];
    saveCart();
    renderCart();
    renderCatalog();
  });

  function toggleMobileCart(force) {
    const isMobile = window.innerWidth <= 1024;
    const open = isMobile
      ? typeof force === "boolean"
        ? force
        : !cartSidebar.classList.contains("mobile-open")
      : false;
    cartSidebar.classList.toggle("mobile-open", open);
    cartBackdrop.classList.toggle("open", open);
  }
  headerCartBtn.addEventListener("click", () => toggleMobileCart(true));
  cartCloseMobile.addEventListener("click", () => toggleMobileCart(false));
  cartBackdrop.addEventListener("click", () => toggleMobileCart(false));

  /* --- Modal de Envío a Cocina --- */
  function renderSummaryModal() {
    summaryTotalVal.textContent = formatMoney(getCartTotal());
    if (cart.length === 0) {
      summaryModal.classList.remove("open");
      return;
    }
    summaryList.innerHTML = cart
      .map(
        (item, idx) => `
        <div class="summary-item">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem">
            <strong style="font-size:0.96rem">${item.qty}x ${escHtml(item.name)}</strong>
            <div style="display:flex;align-items:center;gap:0.65rem">
              <strong>${formatMoney(item.unitPrice * item.qty)}</strong>
              <button type="button" class="delete-line-btn" data-del-idx="${idx}" aria-label="Eliminar">🗑️</button>
            </div>
          </div>
          <div class="summary-pills">
            ${(item.extras || []).map((e) => `<span class="pill-extra">+ ${escHtml(e.name)}</span>`).join("")}
            ${item.notes ? `<span class="pill-cream">📝 ${escHtml(item.notes)}</span>` : ""}
          </div>
        </div>
      `
      )
      .join("");

    summaryList.querySelectorAll("[data-del-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cart.splice(Number(btn.dataset.delIdx), 1);
        saveCart();
        renderCart();
        renderCatalog();
        renderSummaryModal();
      });
    });
  }

  openSummaryBtn.addEventListener("click", () => {
    toggleMobileCart(false);
    renderSummaryModal();
    summaryModal.classList.add("open");
  });
  document.getElementById("summary-modal-close")?.addEventListener("click", () => {
    summaryModal.classList.remove("open");
  });
  summaryModal.addEventListener("click", (e) => {
    if (e.target === summaryModal) summaryModal.classList.remove("open");
  });

  let isSubmitting = false;
  sendKitchenBtn.addEventListener("click", async () => {
    if (cart.length === 0 || isSubmitting) return;
    isSubmitting = true;
    sendKitchenBtn.disabled = true;
    try {
      const saved = await store.submitTableQrOrder({
        tableOrAddress: currentMesa || "Mesa 1",
        customerName: (mesaCustomerName?.value.trim() || "").slice(0, 80) || currentMesa || "Mesa 1",
        notes: (mesaOrderNotes?.value.trim() || "").slice(0, 200),
        items: JSON.parse(JSON.stringify(cart)),
        total: getCartTotal(),
      });
      currentOpenTab = saved;
      cart = [];
      saveCart();
      if (mesaOrderNotes) mesaOrderNotes.value = "";
      renderCart();
      renderCatalog();
      updateOpenTabUI();
      summaryModal.classList.remove("open");
      showToast(`✅ ¡Pedido enviado a cocina! Cuenta abierta en ${currentMesa} (${saved?.id || ""})`);
    } finally {
      isSubmitting = false;
      sendKitchenBtn.disabled = false;
    }
  });

  /* --- Búsqueda --- */
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderCatalog();
  });

  /* --- Inicialización --- */
  renderCategories();
  if (currentMesa) {
    loadCart();
    updateMesaLabels();
    renderCatalog();
    renderCart();
    refreshOpenTab();
  } else {
    currentMesa = "Mesa 1";
    loadCart();
    updateMesaLabels();
    renderCatalog();
    renderCart();
    openMesaPicker();
  }

  if (store?.syncPublicFromApi) {
    store.syncPublicFromApi().then((ok) => {
      if (!ok) return;
      store.applyThemeColors();
      renderCatalog();
      refreshOpenTab();
    });
  }

  // Sincronización en vivo si caja cobra/cierra la mesa en el mismo navegador (solo lectura, sin reescribir localStorage)
  window.addEventListener("storage", (e) => {
    if (store && e.key === store.KEYS.ORDERS && currentMesa) {
      const openList = store.getOpenTableOrders ? store.getOpenTableOrders() : [];
      currentOpenTab =
        openList.find(
          (o) => String(o.tableOrAddress || "").toLowerCase() === currentMesa.toLowerCase()
        ) || null;
      updateOpenTabUI();
    }
  });
})();
