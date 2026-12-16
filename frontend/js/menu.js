/* ==========================================================================
   LÓGICA INTERACTIVA — VISTA 2 (CARTA DIGITAL & APP DE PEDIDOS)
   ========================================================================== */
(function () {
  const cfg = window.TEMPLATE_CONFIG;
  const store = window.AppStore;
  if (!cfg) return;

  const getLiveBrand = () => (store ? store.getBrand() : cfg.brand);
  const getLiveProducts = () =>
    (store ? store.getProducts() : cfg.products).filter((p) => p.available !== false);

  const STORAGE_KEY = "template_digital_cart_v1";
  const PENDING_ORDER_KEY = "tm_customer_pending_order_id_v1";
  const MAX_QTY_PER_ITEM = 20;
  const formatMoney = (n) =>
    `${getLiveBrand().currency || "$"} ${Math.round(Number(n) || 0).toLocaleString("es-CO")}`;
  const escHtml = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  /* --- Hidratar marca y tema --- */
  if (store) store.applyThemeColors();
  const brand = getLiveBrand();
  document.title = `Delivery & Pedidos — ${brand.name}`;
  document.querySelectorAll("[data-brand]").forEach((el) => {
    const key = el.getAttribute("data-brand");
    if (brand[key]) el.textContent = brand[key];
  });
  const subEl = document.querySelector(".app-brand-sub");
  if (subEl && brand.menuSubtitle) subEl.textContent = brand.menuSubtitle;
  const menuLogo = document.getElementById("menu-brand-logo");
  if (menuLogo && brand.logoUrl) menuLogo.src = brand.logoUrl;
  const nequiEl = document.getElementById("dlv-nequi-val");
  if (nequiEl) nequiEl.textContent = brand.nequiNumber || "300 000 0000";
  const keyEl = document.getElementById("dlv-key-val");
  if (keyEl) keyEl.textContent = brand.transferKey || "@mipueblo";

  /* --- Estado de la aplicación --- */
  let activeCategory = "all";
  let searchQuery = "";
  let cart = loadCart();

  // Estado del modal de producto
  let modalProduct = null;
  let editingCartIndex = null;
  let modalQty = 1;
  let selectedCreams = new Set();
  let selectedExtras = new Map(); // extraId -> qty (1..20)

  function formatExtraLabel(ex) {
    const q = Number(ex?.qty || 1);
    return q > 1 ? `${q}x ${ex.name}` : ex.name;
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* noop */
    }
  }

  /* --- Referencias DOM --- */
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
  const deliveryVal = document.getElementById("cart-delivery-val");
  const totalVal = document.getElementById("cart-total-val");
  const openSummaryBtn = document.getElementById("open-summary-btn");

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
  const creamsSection = document.getElementById("modal-creams-section");
  const creamsGrid = document.getElementById("modal-creams-grid");
  const extrasSection = document.getElementById("modal-extras-section");
  const extrasGrid = document.getElementById("modal-extras-grid");
  const notesInput = document.getElementById("modal-notes-input");
  const modalQtyVal = document.getElementById("modal-qty-val");
  const modalSubmitLabel = document.getElementById("modal-submit-label");
  const modalSubmitPrice = document.getElementById("modal-submit-price");

  // Modal Resumen & Delivery
  const summaryModal = document.getElementById("summary-modal");
  const summaryList = document.getElementById("summary-items-list");
  const summarySubtotalVal = document.getElementById("summary-subtotal-val");
  const summaryDeliveryVal = document.getElementById("summary-delivery-val");
  const summaryTotalVal = document.getElementById("summary-total-val");
  const sendWaBtn = document.getElementById("send-whatsapp-btn");
  const dlvNameInput = document.getElementById("dlv-name");
  const dlvPhoneInput = document.getElementById("dlv-phone");
  const dlvAddressInput = document.getElementById("dlv-address");
  const dlvRefInput = document.getElementById("dlv-ref");
  const dlvAddressFields = document.getElementById("dlv-address-fields");
  const dlvDataHeading = document.getElementById("dlv-data-heading");
  const dlvCashBox = document.getElementById("dlv-cash-box");
  const dlvTransferNote = document.getElementById("dlv-transfer-note");
  const dlvCashAmount = document.getElementById("dlv-cash-amount");
  const dlvCashChange = document.getElementById("dlv-cash-change");
  const dlvErrorMsg = document.getElementById("dlv-error-msg");
  const btnUseGps = document.getElementById("btn-use-gps");
  const gpsStatusPill = document.getElementById("gps-status-pill");
  const sendWaLabel = document.getElementById("send-whatsapp-label");
  const pendingBanner = document.getElementById("pending-order-banner");
  const pendingBannerTitle = document.getElementById("pending-banner-title");
  const btnEditPending = document.getElementById("btn-edit-pending-order");
  const pendingModalNotice = document.getElementById("pending-modal-notice");

  let selectedDeliveryMode = "Delivery"; // "Delivery" | "Para llevar"
  let selectedDeliveryPay = "Transferencia (Nequi / Llave)";
  let deliveryGpsUrl = "";

  function getActivePendingOrder() {
    if (!store) return null;
    const savedId = localStorage.getItem(PENDING_ORDER_KEY);
    if (!savedId) return null;
    const order = store.getOrderById(savedId);
    if (!order || order.status !== "nuevo") {
      // Ya fue aceptado, entregado o cancelado -> liberar bloqueo
      localStorage.removeItem(PENDING_ORDER_KEY);
      return null;
    }
    return order;
  }

  function syncPendingOrderUI() {
    const pending = getActivePendingOrder();
    if (pendingBanner) {
      if (pending) {
        pendingBannerTitle.textContent = `⏳ Solicitud pendiente (${pending.id}) · ${formatMoney(pending.total)}`;
        pendingBanner.style.display = "flex";
      } else {
        pendingBanner.style.display = "none";
      }
    }
    if (openSummaryBtn) {
      openSummaryBtn.innerHTML = pending
        ? `<span>🔄 ACTUALIZAR DELIVERY (${pending.id})</span>`
        : `<span>🛵 CONFIRMAR DELIVERY WHATSAPP</span>`;
    }
  }

  function loadPendingOrderForEdit() {
    const pending = getActivePendingOrder();
    if (!pending) return;

    cart = (pending.items || []).map((it) => ({
      productId: it.productId || "",
      name: it.name,
      image: it.image || "assets/images/burger-smash.jpg",
      basePrice: it.basePrice || it.unitPrice,
      unitPrice: it.unitPrice,
      qty: it.qty,
      creams: it.creams || [],
      extras: it.extras || [],
      notes: it.notes || "",
    }));
    saveCart();

    // Restaurar datos del cliente en el formulario de entrega
    if (dlvNameInput) {
      const m = String(pending.customerName || "").match(/^(.*?)\s*\((.*?)\)$/);
      dlvNameInput.value = m ? m[1].trim() : pending.customerName || "";
      if (dlvPhoneInput && m) dlvPhoneInput.value = m[2].trim();
    }
    if (dlvAddressInput) {
      dlvAddressInput.value = String(pending.tableOrAddress || "").replace(/\s*\(Ref:.*\)$/, "");
    }
    if (dlvRefInput) dlvRefInput.value = pending.notes || "";

    renderCart();
    renderCatalog();
    if (window.innerWidth <= 1024) {
      toggleMobileCart(true);
    }
  }

  btnEditPending?.addEventListener("click", loadPendingOrderForEdit);

  /* --- 1. Categorías --- */
  const allCategories = [{ id: "all", label: "Toda la Carta" }, ...cfg.categories];

  function renderCategories() {
    categoryBar.innerHTML = allCategories
      .map(
        (c) => `
        <button
          type="button"
          class="cat-pill ${c.id === activeCategory ? "active" : ""}"
          data-cat="${c.id}"
        >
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

  /* --- 2. Catálogo de Productos (agrupando variantes Individual / Para 2 / Combo) --- */
  const variantGroups = Array.isArray(cfg.variantGroups) ? cfg.variantGroups : [];
  function getVariantGroupForProduct(productId) {
    return variantGroups.find((g) => g.options.some((opt) => opt.productId === productId)) || null;
  }

  function getGroupQtyInCart(productIds) {
    return cart
      .filter((item) => productIds.includes(item.productId))
      .reduce((acc, item) => acc + item.qty, 0);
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
            primaryProduct: primary,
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
        primaryProduct: p,
      });
    }
    return entries;
  }

  function renderCatalog() {
    const q = searchQuery.trim().toLowerCase();
    const catObj = allCategories.find((c) => c.id === activeCategory);
    headingTitle.textContent = q ? `Resultados para "${searchQuery}"` : catObj?.label || "Toda la Carta";

    const allEntries = buildCatalogEntries(getLiveProducts());
    const filtered = allEntries.filter((p) => {
      const matchesCat = activeCategory === "all" || p.category === activeCategory;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return q ? matchesQuery : matchesCat && matchesQuery;
    });

    catalogCount.textContent = `${filtered.length} ${filtered.length === 1 ? "opción" : "opciones"}`;

    if (filtered.length === 0) {
      productsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem; color: #78716c;">
          No encontramos platos con esa búsqueda.
        </div>
      `;
      return;
    }

    productsGrid.innerHTML = filtered
      .map((p) => {
        const inCartQty = getGroupQtyInCart(p.variantIds);
        return `
          <article class="product-card" data-product-id="${p.id}">
            <div>
              <div class="product-thumb-wrap">
                <img src="${p.image}" alt="${p.name}" loading="lazy" />
                ${
                  inCartQty > 0
                    ? `<span class="in-cart-pill">${inCartQty} en pedido</span>`
                    : ""
                }
              </div>
              <h3 class="product-title">${p.name}</h3>
              <p class="product-desc">${p.description}</p>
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

  /* --- 3. Modal de Personalización --- */
  function syncModalProductHeader() {
    if (!modalProduct) return;
    modalImg.src = modalProduct.image;
    modalImg.alt = modalProduct.name;
    modalTitle.textContent = modalProduct.name;
    modalBasePrice.textContent = formatMoney(modalProduct.price);
    modalDesc.textContent = modalProduct.description;
    if (creamsSection) creamsSection.style.display = "none";
    if (flavorsSection) flavorsSection.style.display = modalProduct.category === "alitas" ? "block" : "none";
    extrasSection.style.display = modalProduct.hasExtras !== false && modalProduct.category !== "bebidas" ? "block" : "none";
  }

  function renderModalVariants() {
    if (!variantsSection || !variantsGrid || !modalProduct) return;
    const group = getVariantGroupForProduct(modalProduct.id);
    if (!group) {
      variantsSection.style.display = "none";
      return;
    }
    const live = getLiveProducts();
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
        const isSel = modalProduct.id === o.product.id;
        return `
          <button type="button" class="option-chip ${isSel ? "selected" : ""}" data-variant-id="${o.product.id}">
            <div>
              <span class="option-chip-name">${o.label}</span>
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
        modalProduct = nextProd;
        syncModalProductHeader();
        renderModalVariants();
        updateModalFooterTotal();
      });
    });
  }

  let selectedFlavors = new Set();

  function openProductModal(product, cartIndex = null) {
    modalProduct = product;
    editingCartIndex = cartIndex;

    if (cartIndex !== null && cart[cartIndex]) {
      const existing = cart[cartIndex];
      modalQty = existing.qty;
      selectedCreams = new Set(existing.creams);
      selectedExtras = new Map();
      (existing.extras || []).forEach((e) => {
        const q = Math.max(1, Number(e.qty || 1));
        selectedExtras.set(e.id, (selectedExtras.get(e.id) || 0) + q);
      });
      selectedFlavors = new Set(existing.flavors || []);
      notesInput.value = existing.rawNotes !== undefined ? existing.rawNotes : existing.notes || "";
      modalSubmitLabel.textContent = "GUARDAR CAMBIOS";
    } else {
      modalQty = 1;
      selectedCreams = new Set();
      selectedExtras = new Map();
      selectedFlavors = new Set();
      notesInput.value = "";
      modalSubmitLabel.textContent = "AGREGAR";
    }

    syncModalProductHeader();
    renderModalVariants();
    renderModalOptions();
    updateModalFooterTotal();
    productModal.classList.add("open");
  }

  function closeProductModal() {
    productModal.classList.remove("open");
    modalProduct = null;
    editingCartIndex = null;
  }

  function renderModalOptions() {
    if (modalProduct?.category === "alitas" && flavorsGrid && Array.isArray(cfg.wingFlavors)) {
      flavorsGrid.innerHTML = cfg.wingFlavors
        .map((flv) => {
          const isSel = selectedFlavors.has(flv);
          return `
            <button type="button" class="option-chip ${isSel ? "selected" : ""}" data-flavor="${flv}">
              <span class="option-chip-name">${flv}</span>
              <span class="option-check">${isSel ? "✓" : ""}</span>
            </button>
          `;
        })
        .join("");

      flavorsGrid.querySelectorAll("[data-flavor]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const flv = btn.dataset.flavor;
          if (selectedFlavors.has(flv)) selectedFlavors.delete(flv);
          else selectedFlavors.add(flv);
          renderModalOptions();
        });
      });
    }

    if (modalProduct?.hasCreams && creamsGrid) {
      creamsGrid.innerHTML = cfg.creams
        .map((cream) => {
          const isSel = selectedCreams.has(cream);
          return `
            <button type="button" class="option-chip ${isSel ? "selected" : ""}" data-cream="${cream}">
              <span class="option-chip-name">${cream}</span>
              <span class="option-check">${isSel ? "✓" : ""}</span>
            </button>
          `;
        })
        .join("");

      creamsGrid.querySelectorAll("[data-cream]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const name = btn.dataset.cream;
          if (selectedCreams.has(name)) selectedCreams.delete(name);
          else selectedCreams.add(name);
          renderModalOptions();
        });
      });
    }

    if (modalProduct?.hasExtras) {
      extrasGrid.innerHTML = cfg.extras
        .map((ex) => {
          const qty = selectedExtras.get(ex.id) || 0;
          const isSel = qty > 0;
          return `
            <div class="option-chip ${isSel ? "selected" : ""}" data-extra-card="${ex.id}">
              <div>
                <span class="option-chip-name">${ex.name}</span>
                <span class="option-chip-price">+${formatMoney(ex.price)}</span>
              </div>
              <div class="extra-stepper">
                <button type="button" data-extra-dec="${ex.id}" aria-label="Restar ${ex.name}">−</button>
                <span>${qty}</span>
                <button type="button" data-extra-inc="${ex.id}" aria-label="Sumar ${ex.name}">+</button>
              </div>
            </div>
          `;
        })
        .join("");

      extrasGrid.querySelectorAll("[data-extra-card]").forEach((card) => {
        card.addEventListener("click", (ev) => {
          if (ev.target.closest(".extra-stepper")) return;
          const id = card.dataset.extraCard;
          if ((selectedExtras.get(id) || 0) === 0) {
            selectedExtras.set(id, 1);
            renderModalOptions();
            updateModalFooterTotal();
          }
        });
      });

      extrasGrid.querySelectorAll("[data-extra-dec]").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const id = btn.dataset.extraDec;
          const cur = selectedExtras.get(id) || 0;
          if (cur <= 1) selectedExtras.delete(id);
          else selectedExtras.set(id, cur - 1);
          renderModalOptions();
          updateModalFooterTotal();
        });
      });

      extrasGrid.querySelectorAll("[data-extra-inc]").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const id = btn.dataset.extraInc;
          const cur = selectedExtras.get(id) || 0;
          selectedExtras.set(id, Math.min(20, cur + 1));
          renderModalOptions();
          updateModalFooterTotal();
        });
      });
    }
  }

  function computeModalUnitPrice() {
    if (!modalProduct) return 0;
    let unit = modalProduct.price;
    selectedExtras.forEach((exQty, id) => {
      const ex = cfg.extras.find((e) => e.id === id);
      if (ex && exQty > 0) unit += ex.price * exQty;
    });
    return unit;
  }

  function updateModalFooterTotal() {
    modalQtyVal.textContent = String(modalQty);
    modalSubmitPrice.textContent = formatMoney(computeModalUnitPrice() * modalQty);
  }

  document.getElementById("creams-select-all")?.addEventListener("click", () => {
    selectedCreams = new Set(cfg.creams);
    renderModalOptions();
  });

  document.getElementById("creams-select-none")?.addEventListener("click", () => {
    selectedCreams.clear();
    renderModalOptions();
  });

  document.getElementById("modal-qty-minus")?.addEventListener("click", () => {
    if (modalQty > 1) {
      modalQty--;
      updateModalFooterTotal();
    }
  });

  document.getElementById("modal-qty-plus")?.addEventListener("click", () => {
    if (modalQty < MAX_QTY_PER_ITEM) {
      modalQty++;
      updateModalFooterTotal();
    }
  });

  document.getElementById("modal-submit-btn")?.addEventListener("click", () => {
    if (!modalProduct) return;
    const chosenExtras = cfg.extras
      .filter((e) => (selectedExtras.get(e.id) || 0) > 0)
      .map((e) => ({ ...e, qty: selectedExtras.get(e.id) }));
    const chosenFlavors = Array.from(selectedFlavors);
    const rawNotes = notesInput.value.trim();
    const combinedNotes = [
      chosenFlavors.length ? `Sabores: ${chosenFlavors.join(", ")}` : "",
      rawNotes,
    ]
      .filter(Boolean)
      .join(" · ");
    const entry = {
      productId: modalProduct.id,
      name: modalProduct.name,
      image: modalProduct.image,
      basePrice: modalProduct.price,
      unitPrice: computeModalUnitPrice(),
      qty: modalQty,
      creams: Array.from(selectedCreams),
      flavors: chosenFlavors,
      extras: chosenExtras,
      rawNotes,
      notes: combinedNotes,
    };

    if (editingCartIndex !== null) {
      cart[editingCartIndex] = entry;
    } else {
      cart.push(entry);
    }

    saveCart();
    closeProductModal();
    renderCart(true);
    renderCatalog();
  });

  document.getElementById("product-modal-close")?.addEventListener("click", closeProductModal);
  productModal.addEventListener("click", (e) => {
    if (e.target === productModal) closeProductModal();
  });

  /* --- 4. Renderizado del Carrito --- */
  function getDeliveryFee() {
    const fee = Number(getLiveBrand().deliveryFee);
    return Number.isFinite(fee) && fee >= 0 ? fee : 3000;
  }

  function getCartTotals() {
    const itemsCount = cart.reduce((acc, item) => acc + item.qty, 0);
    const subtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.qty, 0);
    const deliveryFee =
      itemsCount > 0 && selectedDeliveryMode === "Delivery" ? getDeliveryFee() : 0;
    const total = subtotal + deliveryFee;
    return { itemsCount, subtotal, deliveryFee, total };
  }

  function renderCart(popBadge = false) {
    const { itemsCount, subtotal, deliveryFee, total } = getCartTotals();

    headerCartBadge.textContent = String(itemsCount);
    headerCartBtn.classList.toggle("has-items", itemsCount > 0);
    if (popBadge) {
      headerCartBadge.classList.remove("badge-pop");
      void headerCartBadge.offsetWidth;
      headerCartBadge.classList.add("badge-pop");
    }

    subtotalLabel.textContent = `Subtotal (${itemsCount} ${itemsCount === 1 ? "ítem" : "ítems"}):`;
    subtotalVal.textContent = formatMoney(subtotal);
    if (deliveryVal) {
      deliveryVal.textContent =
        selectedDeliveryMode === "Delivery" ? formatMoney(getDeliveryFee()) : "$ 0 (Recoger)";
    }
    totalVal.textContent = formatMoney(total);
    openSummaryBtn.disabled = itemsCount === 0;
    clearCartBtn.style.display = itemsCount > 0 ? "inline-block" : "none";

    if (cart.length === 0) {
      cartBody.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🛍️</div>
          <strong>El carrito está vacío</strong>
          <p>Selecciona platos de la carta para añadirlos a tu pedido.</p>
        </div>
      `;
      return;
    }

    cartBody.innerHTML = cart
      .map((item, idx) => {
        const creamsText =
          item.creams.length > 0 ? `Cremas: ${item.creams.join(", ")}` : "";
        const extrasText =
          item.extras.length > 0
            ? `+ Extras: ${item.extras.map((e) => formatExtraLabel(e)).join(", ")}`
            : "";
        const notesText = item.notes ? `Nota: "${escHtml(item.notes)}"` : "";

        return `
          <div class="cart-item">
            <img class="cart-item-img" src="${item.image}" alt="${item.name}" />
            <div class="cart-item-info">
              <div class="cart-item-top">
                <span class="cart-item-name">${item.qty}x ${item.name}</span>
                <span class="cart-item-price">${formatMoney(item.unitPrice * item.qty)}</span>
              </div>
              ${creamsText ? `<div class="cart-item-meta">${creamsText}</div>` : ""}
              ${extrasText ? `<div class="cart-item-meta cart-item-extras">${extrasText}</div>` : ""}
              ${notesText ? `<div class="cart-item-meta">${notesText}</div>` : ""}

              <div class="cart-item-actions">
                <button type="button" class="modify-item-btn" data-edit-idx="${idx}">Modificar</button>
                <div class="qty-stepper">
                  <button type="button" class="qty-btn" data-dec-idx="${idx}">−</button>
                  <span class="qty-val">${item.qty}</span>
                  <button type="button" class="qty-btn" data-inc-idx="${idx}">+</button>
                </div>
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
        if (cart[idx].qty < MAX_QTY_PER_ITEM) {
          cart[idx].qty++;
          saveCart();
          renderCart();
          renderCatalog();
        }
      });
    });
  }

  clearCartBtn.addEventListener("click", () => {
    cart = [];
    saveCart();
    renderCart();
    renderCatalog();
  });

  /* --- Mobile Cart Drawer Toggle --- */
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

  /* --- 5. Modal Resumen & Checkout WhatsApp --- */
  function renderSummaryModal() {
    const { subtotal, deliveryFee, total } = getCartTotals();
    if (summarySubtotalVal) summarySubtotalVal.textContent = formatMoney(subtotal);
    if (summaryDeliveryVal) summaryDeliveryVal.textContent = formatMoney(deliveryFee);
    summaryTotalVal.textContent = formatMoney(total);

    if (cart.length === 0) {
      summaryModal.classList.remove("open");
      return;
    }

    summaryList.innerHTML = cart
      .map(
        (item, idx) => `
        <div class="summary-item">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem">
            <strong style="font-size: 0.98rem">${item.name}</strong>
            <div style="display: flex; align-items: center; gap: 0.65rem">
              <strong>${formatMoney(item.unitPrice * item.qty)}</strong>
              <button type="button" class="delete-line-btn" data-del-idx="${idx}" aria-label="Eliminar plato">🗑️</button>
            </div>
          </div>

          <div class="summary-pills">
            ${item.creams.map((c) => `<span class="pill-cream">${c}</span>`).join("")}
            ${item.extras.map((e) => `<span class="pill-extra">+ Extra ${formatExtraLabel(e)}</span>`).join("")}
            ${item.notes ? `<span class="pill-cream">📝 ${escHtml(item.notes)}</span>` : ""}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center">
            <span style="font-size: 0.78rem; color: #78716c">Cantidad</span>
            <div class="qty-stepper">
              <button type="button" class="qty-btn" data-sum-dec="${idx}">−</button>
              <span class="qty-val">${item.qty}</span>
              <button type="button" class="qty-btn" data-sum-inc="${idx}">+</button>
            </div>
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

    summaryList.querySelectorAll("[data-sum-dec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.sumDec);
        if (cart[idx].qty > 1) cart[idx].qty--;
        else cart.splice(idx, 1);
        saveCart();
        renderCart();
        renderCatalog();
        renderSummaryModal();
      });
    });

    summaryList.querySelectorAll("[data-sum-inc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.sumInc);
        if (cart[idx].qty < MAX_QTY_PER_ITEM) {
          cart[idx].qty++;
          saveCart();
          renderCart();
          renderCatalog();
          renderSummaryModal();
        }
      });
    });
  }

  function updateDeliveryCashChange() {
    if (!dlvCashChange) return;
    const { total } = getCartTotals();
    const paid = Number(dlvCashAmount?.value || 0);
    const change = Math.max(0, paid - total);
    dlvCashChange.textContent = `Vuelto a llevar: ${formatMoney(change)}`;
  }

  function syncDeliveryModeUI() {
    const isDelivery = selectedDeliveryMode === "Delivery";
    if (dlvAddressFields) dlvAddressFields.style.display = isDelivery ? "block" : "none";
    if (dlvDataHeading) {
      dlvDataHeading.textContent = isDelivery
        ? "📍 Datos de Entrega (Domicilio)"
        : "🏪 Datos para Recoger en el Punto";
    }
    renderCart();
    renderSummaryModal();
    updateDeliveryCashChange();
  }

  document.querySelectorAll("#dlv-mode-grid [data-dlv-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedDeliveryMode = btn.dataset.dlvMode;
      document.querySelectorAll("#dlv-mode-grid [data-dlv-mode]").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      syncDeliveryModeUI();
    });
  });

  document.querySelectorAll("#dlv-pay-grid [data-dlv-pay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedDeliveryPay = btn.dataset.dlvPay;
      document.querySelectorAll("#dlv-pay-grid [data-dlv-pay]").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      if (dlvCashBox) {
        dlvCashBox.style.display = selectedDeliveryPay === "Efectivo" ? "block" : "none";
      }
      if (dlvTransferNote) {
        dlvTransferNote.style.display =
          selectedDeliveryPay.startsWith("Transferencia") ? "block" : "none";
      }
      if (sendWaLabel) {
        sendWaLabel.textContent =
          selectedDeliveryPay.startsWith("Transferencia")
            ? "💬 CONFIRMAR TRANSFERENCIA POR WHATSAPP →"
            : "💬 CONFIRMAR PEDIDO POR WHATSAPP →";
      }
      updateDeliveryCashChange();
    });
  });

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetEl = document.getElementById(btn.dataset.copyTarget);
      if (!targetEl) return;
      try {
        await navigator.clipboard.writeText(targetEl.textContent.trim());
        const prev = btn.textContent;
        btn.textContent = "¡Copiado!";
        setTimeout(() => (btn.textContent = prev), 1400);
      } catch {
        /* fallback */
      }
    });
  });

  dlvCashAmount?.addEventListener("input", updateDeliveryCashChange);

  dlvPhoneInput?.addEventListener("input", () => {
    dlvPhoneInput.value = dlvPhoneInput.value.replace(/\D/g, "").slice(0, 10);
  });

  btnUseGps?.addEventListener("click", () => {
    if (!navigator.geolocation) {
      if (dlvErrorMsg) {
        dlvErrorMsg.textContent = "Tu navegador no soporta geolocalización. Escribe tu dirección manualmente.";
        dlvErrorMsg.style.display = "block";
      }
      return;
    }

    if (dlvErrorMsg) dlvErrorMsg.style.display = "none";
    btnUseGps.disabled = true;
    btnUseGps.textContent = "📡 Ubicando...";

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        deliveryGpsUrl = `https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;

        let readableAddress = `Ubicación GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const a = data.address || {};
            const street = [a.road, a.house_number].filter(Boolean).join(" ");
            const area = a.suburb || a.neighbourhood || a.city || a.town || "";
            const built = [street, area].filter(Boolean).join(", ");
            if (built) readableAddress = built;
            else if (data.display_name) readableAddress = data.display_name.split(",").slice(0, 3).join(", ");
          }
        } catch {
          /* fallback to coordinates */
        }

        if (dlvAddressInput) dlvAddressInput.value = readableAddress;
        if (gpsStatusPill) {
          gpsStatusPill.innerHTML = `✅ Ubicación detectada · <a href="${deliveryGpsUrl}" target="_blank" rel="noopener">Ver en Google Maps</a>`;
          gpsStatusPill.style.display = "flex";
        }
        btnUseGps.disabled = false;
        btnUseGps.textContent = "📍 Actualizar ubicación";
      },
      () => {
        btnUseGps.disabled = false;
        btnUseGps.textContent = "📍 Usar mi ubicación";
        if (dlvErrorMsg) {
          dlvErrorMsg.textContent =
            "No se pudo obtener tu ubicación. Activa el permiso de GPS en tu celular o escríbela manualmente.";
          dlvErrorMsg.style.display = "block";
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });

  const checkoutStep1El = document.getElementById("checkout-step-1");
  const checkoutStep2El = document.getElementById("checkout-step-2");
  const checkoutNextBtn = document.getElementById("checkout-next-btn");
  const checkoutBackBtn = document.getElementById("checkout-back-btn");
  const checkoutStep2Actions = document.getElementById("checkout-step2-actions");
  const checkoutStepEyebrow = document.getElementById("checkout-step-eyebrow");
  const checkoutStepTitle = document.getElementById("checkout-step-title");
  const summaryModalScroll = document.getElementById("summary-modal-scroll");
  let checkoutStep = 1;

  function setCheckoutStep(step) {
    checkoutStep = step === 2 ? 2 : 1;
    if (checkoutStep1El) checkoutStep1El.style.display = checkoutStep === 1 ? "block" : "none";
    if (checkoutStep2El) checkoutStep2El.style.display = checkoutStep === 2 ? "block" : "none";
    if (checkoutNextBtn) checkoutNextBtn.style.display = checkoutStep === 1 ? "flex" : "none";
    if (checkoutStep2Actions) checkoutStep2Actions.style.display = checkoutStep === 2 ? "flex" : "none";
    if (checkoutStepEyebrow) {
      checkoutStepEyebrow.textContent =
        checkoutStep === 1 ? "🛵 PASO 1 DE 2 · TU PEDIDO" : "💳 PASO 2 DE 2 · DATOS Y PAGO";
    }
    if (checkoutStepTitle) {
      checkoutStepTitle.textContent =
        checkoutStep === 1 ? "Revisa tu Pedido" : "Datos de Entrega y Pago";
    }
    document.querySelectorAll("[data-step-nav]").forEach((btn) => {
      const n = Number(btn.dataset.stepNav);
      btn.classList.toggle("active", n === checkoutStep);
      btn.classList.toggle("done", n < checkoutStep);
    });
    if (summaryModalScroll) summaryModalScroll.scrollTop = 0;
  }

  checkoutNextBtn?.addEventListener("click", () => setCheckoutStep(2));
  checkoutBackBtn?.addEventListener("click", () => setCheckoutStep(1));
  document.querySelectorAll("[data-step-nav]").forEach((btn) => {
    btn.addEventListener("click", () => setCheckoutStep(Number(btn.dataset.stepNav)));
  });

  openSummaryBtn.addEventListener("click", () => {
    toggleMobileCart(false);
    if (dlvErrorMsg) dlvErrorMsg.style.display = "none";
    const pending = getActivePendingOrder();
    if (pendingModalNotice) {
      if (pending) {
        pendingModalNotice.textContent = `⏳ Tienes la solicitud ${pending.id} pendiente de confirmación. No puedes registrar otra nueva, pero al continuar se actualizará esta misma solicitud.`;
        pendingModalNotice.style.display = "block";
      } else {
        pendingModalNotice.style.display = "none";
      }
    }
    if (sendWaLabel) {
      if (pending) {
        sendWaLabel.textContent = `🔄 ACTUALIZAR ${pending.id} POR WHATSAPP →`;
      } else {
        sendWaLabel.textContent = selectedDeliveryPay.startsWith("Transferencia")
          ? "💬 CONFIRMAR TRANSFERENCIA →"
          : "💬 CONFIRMAR PEDIDO →";
      }
    }
    renderSummaryModal();
    updateDeliveryCashChange();
    setCheckoutStep(1);
    summaryModal.classList.add("open");
  });

  document.getElementById("summary-modal-close")?.addEventListener("click", () => {
    summaryModal.classList.remove("open");
  });

  summaryModal.addEventListener("click", (e) => {
    if (e.target === summaryModal) summaryModal.classList.remove("open");
  });

  let isSubmittingOrder = false;
  sendWaBtn.addEventListener("click", async () => {
    if (cart.length === 0 || isSubmittingOrder) return;

    const customerName = (dlvNameInput?.value.trim() || "").slice(0, 80);
    const rawPhone = dlvPhoneInput?.value.trim() || "";
    const phoneDigits = rawPhone.replace(/\D/g, "");
    const address = (dlvAddressInput?.value.trim() || "").slice(0, 200);
    const reference = (dlvRefInput?.value.trim() || "").slice(0, 200);

    const showValidationError = (msg, focusEl) => {
      if (dlvErrorMsg) {
        dlvErrorMsg.textContent = msg;
        dlvErrorMsg.style.display = "block";
      }
      focusEl?.focus();
    };

    const isDelivery = selectedDeliveryMode === "Delivery";
    if (customerName.length < 3) {
      showValidationError("Ingresa tu nombre completo (mínimo 3 letras).", dlvNameInput);
      return;
    }
    if (phoneDigits.length !== 10) {
      showValidationError("Ingresa un número de celular válido de exactamente 10 dígitos (ej: 3004567890).", dlvPhoneInput);
      return;
    }
    if (isDelivery && address.length < 6) {
      showValidationError("Ingresa una dirección exacta más detallada para el domicilio.", dlvAddressInput);
      return;
    }

    const { subtotal, deliveryFee, total } = getCartTotals();
    const rawCashVal = dlvCashAmount?.value.trim() || "";
    const cashPaid =
      selectedDeliveryPay === "Efectivo"
        ? rawCashVal !== ""
          ? Number(rawCashVal)
          : total
        : total;

    if (selectedDeliveryPay === "Efectivo" && (Number.isNaN(cashPaid) || cashPaid < total)) {
      showValidationError(
        `El monto en efectivo debe ser igual o mayor al total (${formatMoney(total)}).`,
        dlvCashAmount
      );
      return;
    }

    if (dlvErrorMsg) dlvErrorMsg.style.display = "none";

    const customerPhone = phoneDigits;
    const liveBrand = getLiveBrand();
    const cashChange = Math.max(0, cashPaid - total);
    const fullAddress = isDelivery
      ? reference
        ? `${address} (Ref: ${reference})`
        : address
      : "Paso a recoger al punto";

    // Registrar o actualizar solicitud pendiente en el OMS (evita duplicados)
    isSubmittingOrder = true;
    sendWaBtn.disabled = true;
    let orderCode = "";
    const existingPending = getActivePendingOrder();
    const isUpdate = Boolean(existingPending);
    try {
      if (store) {
        const orderPayload = {
          source: "Carta Digital",
          serviceType: isDelivery ? "Delivery" : "Para llevar",
          tableOrAddress: fullAddress,
          customerName: `${customerName} (${customerPhone})`,
          paymentMethod: selectedDeliveryPay,
          status: "nuevo",
          items: JSON.parse(JSON.stringify(cart)),
          total,
          cashReceived: cashPaid,
          notes: isDelivery ? reference : "Paso a recoger al punto",
        };

        const savedOrder = await store.submitPublicOrder(
          { ...orderPayload, gpsUrl: isDelivery ? deliveryGpsUrl : "", customerPhone },
          existingPending ? existingPending.id : null
        );
        orderCode = savedOrder ? savedOrder.id : existingPending?.id || "";
        if (!existingPending && orderCode) {
          localStorage.setItem(PENDING_ORDER_KEY, orderCode);
        }
      }
    } finally {
      isSubmittingOrder = false;
      sendWaBtn.disabled = false;
    }

    const modeTitle = isDelivery ? "DOMICILIO" : "PASO A RECOGER AL PUNTO";
    const lines = [
      isUpdate
        ? `🔄 *ACTUALIZACIÓN DE PEDIDO (${modeTitle}) — ${liveBrand.name}*`
        : `${isDelivery ? "🛵" : "🏪"} *CONFIRMACIÓN DE PEDIDO (${modeTitle}) — ${liveBrand.name}*`,
      orderCode ? `📋 *Código:* ${orderCode}` : "",
      `👤 *Cliente:* ${customerName}`,
      `📱 *Celular:* ${customerPhone}`,
      isDelivery ? `📍 *Dirección:* ${address}` : `🏪 *Modalidad:* Paso a recoger al punto`,
      isDelivery && reference ? `🗺️ *Referencia:* ${reference}` : "",
      isDelivery && deliveryGpsUrl ? `📌 *Google Maps:* ${deliveryGpsUrl}` : "",
      `💳 *Método de Pago:* ${selectedDeliveryPay}`,
      selectedDeliveryPay.startsWith("Transferencia")
        ? `🧾 *Confirmación:* Adjunto comprobante de transferencia (Nequi / Llave) para confirmar y aceptar mi pedido.`
        : "",
      selectedDeliveryPay === "Efectivo" && cashPaid > 0
        ? `💵 *Paga con:* ${formatMoney(cashPaid)} (Vuelto: ${formatMoney(cashChange)})`
        : "",
      "",
      "*Detalle del pedido:*",
    ].filter(Boolean);

    cart.forEach((item, i) => {
      lines.push(
        `${i + 1}. *${item.qty}x ${item.name}* — ${formatMoney(item.unitPrice * item.qty)}`
      );
      if (item.creams.length) lines.push(`   • Cremas: ${item.creams.join(", ")}`);
      if (item.extras.length) {
        lines.push(`   • Extras: ${item.extras.map((e) => formatExtraLabel(e)).join(", ")}`);
      }
      if (item.notes) lines.push(`   • Nota: ${item.notes}`);
    });

    lines.push(
      "",
      `🧾 *Subtotal platos:* ${formatMoney(subtotal)}`,
      `🛵 *Domicilio:* ${formatMoney(deliveryFee)}`,
      `💰 *Total a Pagar: ${formatMoney(total)}*`
    );
    const waUrl = `https://wa.me/${liveBrand.whatsappNumber}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;

    window.open(waUrl, "_blank", "noopener");

    // Limpiar carrito tras confirmar y actualizar estado de solicitud pendiente
    cart = [];
    saveCart();
    renderCart();
    renderCatalog();
    syncPendingOrderUI();
    summaryModal.classList.remove("open");
  });

  /* --- 6. Búsqueda en vivo --- */
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderCatalog();
  });

  /* --- 7. Deep-link desde Vista 1 (ej. menu.html?item=suprema-clasica) --- */
  const params = new URLSearchParams(window.location.search);
  const linkedCat = params.get("cat");
  const linkedItem = params.get("item");
  if (linkedCat && allCategories.some((c) => c.id === linkedCat)) {
    activeCategory = linkedCat;
  }

  renderCategories();
  renderCatalog();
  renderCart();
  syncPendingOrderUI();

  if (store?.syncPublicFromApi) {
    store.syncPublicFromApi().then((ok) => {
      if (!ok) return;
      store.applyThemeColors();
      const refreshedBrand = getLiveBrand();
      document.querySelectorAll("[data-brand]").forEach((el) => {
        const key = el.getAttribute("data-brand");
        if (refreshedBrand[key]) el.textContent = refreshedBrand[key];
      });
      if (nequiEl) nequiEl.textContent = refreshedBrand.nequiNumber || "300 000 0000";
      if (keyEl) keyEl.textContent = refreshedBrand.transferKey || "@mipueblo";
      renderCatalog();
      syncPendingOrderUI();
    });
  }

  window.addEventListener("storage", (e) => {
    if (store && e.key === store.KEYS.ORDERS) {
      syncPendingOrderUI();
    }
  });

  if (linkedItem) {
    const found = getLiveProducts().find((p) => p.id === linkedItem);
    if (found) openProductModal(found);
  }
})();
