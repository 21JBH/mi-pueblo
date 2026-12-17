/**
 * ============================================================================
 * STORE HÍBRIDO EN TIEMPO REAL — MI PUEBLO
 * Se conecta automáticamente al Backend Spring Boot (/api/...) cuando está activo,
 * y mantiene fallback local (localStorage) para pruebas offline sin servidor.
 * ============================================================================
 */
window.AppStore = (function () {
  const KEYS = {
    PRODUCTS: "tm_store_products_v4",
    ORDERS: "tm_store_orders_v1",
    BRAND: "tm_store_brand_v3",
    SITE: "tm_store_site_v3",
    SEQ: "tm_store_order_seq_v1",
    CLIENT_TOKEN: "tm_client_token_v1",
    TABLES: "tm_store_qr_tables_v1",
  };

  let apiOnline = false;
  let activeAdminUser = null;

  function getApiBase() {
    // En producción (Render / dominio HTTPS), usa /api del mismo origen automáticamente
    if (
      window.location.protocol.startsWith("http") &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      return `${window.location.origin}/api`;
    }
    return "http://localhost:8080/api";
  }

  function isApiOnline() {
    return apiOnline;
  }

  function getClientToken() {
    let tok = localStorage.getItem(KEYS.CLIENT_TOKEN);
    if (!tok) {
      const arr = new Uint8Array(16);
      crypto.getRandomValues(arr);
      tok = "cli_" + Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(KEYS.CLIENT_TOKEN, tok);
    }
    return tok;
  }

  function getSession() {
    return activeAdminUser;
  }

  async function checkSession() {
    try {
      const res = await apiFetch("/auth/me", { method: "GET" });
      if (!res.ok) {
        activeAdminUser = null;
        return null;
      }
      activeAdminUser = await res.json();
      return activeAdminUser;
    } catch {
      activeAdminUser = null;
      return null;
    }
  }

  async function logout() {
    activeAdminUser = null;
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      /* ignore network error on logout */
    }
  }

  async function apiFetch(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    headers["X-Client-Token"] = getClientToken();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs || 15000);
    try {
      const res = await fetch(`${getApiBase()}${path}`, {
        ...options,
        headers,
        credentials: "include", // Envía y recibe Cookie HttpOnly sin exponer JWT a JS
        signal: controller.signal,
      });
      clearTimeout(timer);
      apiOnline = true;
      return res;
    } catch (err) {
      clearTimeout(timer);
      apiOnline = false;
      throw err;
    }
  }

  /* --- Auth Login 100% en Servidor (Cero credenciales locales/demo) --- */
  async function login(email, password) {
    try {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (res.status === 429) {
        return { ok: false, error: "Demasiados intentos. Espera 1 minuto antes de volver a intentar." };
      }
      if (!res.ok) {
        return { ok: false, error: "Correo o contraseña incorrectos." };
      }
      const data = await res.json();
      activeAdminUser = data;
      return { ok: true, mode: "api", user: data };
    } catch {
      return {
        ok: false,
        error: "No se pudo conectar con el servidor seguro. Verifica que el backend esté activo.",
      };
    }
  }

  function getBaseConfig() {
    return window.TEMPLATE_CONFIG || { brand: {}, categories: [], products: [], creams: [], extras: [] };
  }

  /* --- Brand Settings --- */
  function getBrand() {
    const base = {
      logoEmoji: "🍔",
      logoUrl: "assets/images/logo-mi-pueblo.jpg",
      menuSubtitle: "🛵 Delivery Mi Pueblo · ¡Pide a domicilio!",
      nequiNumber: "313 568 3483",
      transferKey: "@mipueblo",
      currency: "$",
      deliveryFee: 3000,
      ...getBaseConfig().brand,
    };
    try {
      const saved = JSON.parse(localStorage.getItem(KEYS.BRAND) || "null");
      return saved ? { ...base, ...saved } : { ...base };
    } catch {
      return { ...base };
    }
  }

  function saveBrand(partial) {
    const updated = { ...getBrand(), ...partial };
    localStorage.setItem(KEYS.BRAND, JSON.stringify(updated));
    return updated;
  }

  /* --- Site Content (Texts, Photos, Theme Colors) --- */
  function getDefaultSiteContent() {
    const b = getBaseConfig().brand || {};
    return {
      texts: {
        heroTitle: b.heroTitle || "ENVUELTO EN SABOR",
        heroTagline:
          b.heroTagline ||
          "Crujiente por fuera, irresistible por dentro. Porciones generosas preparadas al instante con nuestras cremas artesanales.",
        aboutBadge: b.aboutBadge || "Sabor con Actitud",
        aboutTitle: "SOBRE NOSOTROS",
        aboutP1:
          "Convertimos la comida callejera en una experiencia inolvidable, combinando ingredientes frescos, doble fritura al minuto y presentaciones pensadas para disfrutar sin límites.",
        aboutP2:
          "Cada receta nace con identidad propia: porciones realmente generosas, proteínas seleccionadas y nuestra barra de cremas artesanales de la casa.",
        transitionBannerTitle: "SABOR QUE HABLA FUERTE",
        deliveryTitle: "PIDE EL AUTÉNTICO SABOR CALLEJERO",
        deliveryDesc:
          "Arma tu pedido desde nuestra Carta Digital interactiva, elige tus adicionales y confirma tu transferencia por WhatsApp en un clic.",
      },
      photos: {
        hero1: "assets/images/burger-smash.jpg",
        hero2: "assets/images/burger-crispy.jpg",
        hero3: "assets/images/dish-classic.jpg",
        about1: "assets/images/burger-editorial.jpg",
        about2: "assets/images/burger-crispy.jpg",
        about3: "assets/images/lifestyle-feast.jpg",
        diffPortrait: "assets/images/burger-editorial.jpg",
        deliveryBg: "assets/images/lifestyle-feast.jpg",
      },
      theme: {
        purpleDeep: "#000000",
        gold: "#3b00ff",
        creamBg: "#f7f3eb",
      },
    };
  }

  function getSiteContent() {
    const defaults = getDefaultSiteContent();
    try {
      const saved = JSON.parse(localStorage.getItem(KEYS.SITE) || "null");
      if (!saved) return defaults;
      return {
        texts: { ...defaults.texts, ...(saved.texts || {}) },
        photos: { ...defaults.photos, ...(saved.photos || {}) },
        theme: { ...defaults.theme, ...(saved.theme || {}) },
      };
    } catch {
      return defaults;
    }
  }

  function saveSiteContent(partial) {
    const current = getSiteContent();
    const updated = {
      texts: { ...current.texts, ...(partial.texts || {}) },
      photos: { ...current.photos, ...(partial.photos || {}) },
      theme: { ...current.theme, ...(partial.theme || {}) },
    };
    localStorage.setItem(KEYS.SITE, JSON.stringify(updated));
    return updated;
  }

  function applyThemeColors() {
    const { theme } = getSiteContent();
    const root = document.documentElement;
    if (theme.purpleDeep) root.style.setProperty("--color-purple-deep", theme.purpleDeep);
    if (theme.gold) {
      root.style.setProperty("--color-gold", theme.gold);
      root.style.setProperty("--color-amber-hot", theme.gold);
      root.style.setProperty("--color-purple-focus", theme.gold);
    }
    if (theme.creamBg) root.style.setProperty("--color-cream-bg", theme.creamBg);
  }

  /* --- Image File Compression & Cloudinary Upload --- */
  function compressImageFile(file, maxDim = 900, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagen no válido"));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadMediaFile(file, folder = "general") {
    if (activeAdminUser) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await apiFetch("/admin/media/upload", {
        method: "POST",
        body: fd,
        timeoutMs: 15000,
      });
      if (!res.ok) {
        throw new Error("Archivo rechazado por validación de seguridad");
      }
      const data = await res.json();
      if (data.url) return data.url;
    }
    return compressImageFile(file);
  }

  /* --- Products Catalog --- */
  function getProducts() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEYS.PRODUCTS) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      /* fallback */
    }
    return getBaseConfig().products.map((p) => ({ available: true, ...p }));
  }

  function saveProducts(products) {
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
    return products;
  }

  function toggleProductAvailability(productId) {
    let toggled = null;
    const list = getProducts().map((p) => {
      if (p.id === productId) {
        toggled = { ...p, available: p.available === false ? true : false };
        return toggled;
      }
      return p;
    });
    saveProducts(list);
    if (toggled && activeAdminUser) {
      apiFetch(`/admin/products/${encodeURIComponent(productId)}/availability`, {
        method: "PATCH",
        body: JSON.stringify({ available: toggled.available !== false }),
      }).catch(() => syncProductToApi(toggled));
    }
    return list;
  }

  function setCategoryAvailability(category, available) {
    const list = getProducts().map((p) =>
      String(p.category || "").toLowerCase() === String(category || "").toLowerCase()
        ? { ...p, available: Boolean(available) }
        : p
    );
    saveProducts(list);
    if (activeAdminUser) {
      apiFetch(`/admin/products/category/${encodeURIComponent(category)}/availability`, {
        method: "PATCH",
        body: JSON.stringify({ available: Boolean(available) }),
      }).catch(() => {});
    }
    return list;
  }

  function upsertProduct(product) {
    const list = getProducts();
    const idx = list.findIndex((p) => p.id === product.id);
    const saved = idx >= 0
      ? { ...list[idx], ...product }
      : { available: true, hasExtras: true, ...product };
    if (idx >= 0) list[idx] = saved;
    else list.unshift(saved);
    saveProducts(list);
    syncProductToApi(saved);
    return list;
  }

  function deleteProduct(productId) {
    const list = getProducts().filter((p) => p.id !== productId);
    saveProducts(list);
    if (activeAdminUser) {
      apiFetch(`/admin/products/${encodeURIComponent(productId)}`, { method: "DELETE" }).catch(() => {});
    }
    return list;
  }

  function syncProductToApi(prod) {
    if (activeAdminUser) {
      apiFetch("/admin/products", {
        method: "POST",
        body: JSON.stringify(prod),
      }).catch(() => {});
    }
  }

  async function saveSettingsToApi() {
    if (!activeAdminUser) return false;
    try {
      const site = getSiteContent();
      const res = await apiFetch("/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          id: "main",
          brand: getBrand(),
          texts: site.texts,
          photos: site.photos,
          theme: site.theme,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  /* --- Orders (OMS & POS) --- */
  function nextOrderCode() {
    const current = Number(localStorage.getItem(KEYS.SEQ) || "100");
    const next = current + 1;
    localStorage.setItem(KEYS.SEQ, String(next));
    return `ORD-${String(next).padStart(4, "0")}`;
  }

  function seedDemoOrders() {
    return [];
  }

  function dedupeOrders(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const clean = [];
    for (const item of list) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      clean.push(item);
    }
    return clean;
  }

  function getOrders() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEYS.ORDERS) || "null");
      if (Array.isArray(saved)) {
        const clean = dedupeOrders(saved);
        if (clean.length !== saved.length) {
          localStorage.setItem(KEYS.ORDERS, JSON.stringify(clean));
        }
        return clean;
      }
    } catch {
      /* fallback */
    }
    const seeded = seedDemoOrders();
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(seeded));
    return seeded;
  }

  function saveOrders(orders) {
    const clean = dedupeOrders(orders);
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(clean));
    return clean;
  }

  function getOrderById(orderId) {
    if (!orderId) return null;
    return getOrders().find((o) => o.id === orderId) || null;
  }

  function createOrder(payload) {
    const orders = getOrders();
    const order = {
      id: payload.id || nextOrderCode(),
      createdAt: payload.createdAt || new Date().toISOString(),
      source: payload.source || "POS Caja",
      serviceType: payload.serviceType || "Salón",
      tableOrAddress: payload.tableOrAddress || "Barra",
      customerName: payload.customerName || "Cliente General",
      paymentMethod: payload.paymentMethod || "Efectivo",
      paymentStatus: payload.paymentStatus || (payload.source === "POS Caja" ? "pagado" : "pendiente"),
      status: payload.status || "nuevo",
      items: payload.items || [],
      deliveryFee: payload.deliveryFee !== undefined ? Number(payload.deliveryFee) : 0,
      total: Number(payload.total || 0),
      cashReceived: Number(payload.cashReceived || payload.total || 0),
      notes: payload.notes || "",
    };
    const existingIdx = orders.findIndex((o) => o.id === order.id);
    if (existingIdx >= 0) {
      orders[existingIdx] = { ...orders[existingIdx], ...order };
    } else {
      orders.unshift(order);
    }
    saveOrders(orders);
    return order;
  }

  async function submitPosOrder(payload) {
    const body = {
      source: "POS Caja",
      serviceType: payload.serviceType || "Salón",
      tableOrAddress: payload.tableOrAddress || "Barra",
      customerName: payload.customerName || "Cliente Caja",
      paymentMethod: payload.paymentMethod || "Efectivo",
      paymentStatus: payload.paymentStatus || "pagado",
      status: payload.status || "preparando",
      items: payload.items || [],
      deliveryFee: payload.deliveryFee !== undefined ? Number(payload.deliveryFee) : 0,
      total: Number(payload.total || 0),
      cashReceived: Number(payload.cashReceived || payload.total || 0),
      notes: payload.notes || "",
    };
    if (activeAdminUser) {
      try {
        const res = await apiFetch("/admin/orders/pos", {
          method: "POST",
          body: JSON.stringify(body),
        });
        if (res.ok) {
          const saved = await res.json();
          createOrder(saved);
          return saved;
        }
      } catch {
        /* fallback local */
      }
    }
    return createOrder(body);
  }

  function updateOrder(orderId, partial) {
    let updatedOrder = null;
    const orders = getOrders().map((o) => {
      if (o.id === orderId) {
        updatedOrder = { ...o, ...partial, updatedAt: new Date().toISOString() };
        return updatedOrder;
      }
      return o;
    });
    saveOrders(orders);
    return updatedOrder;
  }

  const pendingStatusLocks = new Map();

  async function updateOrderStatus(orderId, newStatus) {
    pendingStatusLocks.set(orderId, newStatus);
    if (activeAdminUser) {
      try {
        const res = await apiFetch(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: newStatus }),
        });
        if (res.ok) {
          const saved = await res.json();
          createOrder(saved);
          setTimeout(() => {
            if (pendingStatusLocks.get(orderId) === newStatus) {
              pendingStatusLocks.delete(orderId);
            }
          }, 800);
          return getOrders();
        }
      } catch {
        /* fallback local */
      }
    }
    const orders = getOrders().map((o) =>
      o.id === orderId ? { ...o, status: newStatus } : o
    );
    saveOrders(orders);
    setTimeout(() => {
      if (pendingStatusLocks.get(orderId) === newStatus) {
        pendingStatusLocks.delete(orderId);
      }
    }, 800);
    return getOrders();
  }

  /* --- Sync Async con Backend Spring Boot --- */
  async function syncPublicFromApi() {
    try {
      const res = await apiFetch("/public/site", { method: "GET" });
      if (!res.ok) return false;
      const data = await res.json();
      if (data.config?.brand && Object.keys(data.config.brand).length) {
        saveBrand(data.config.brand);
      }
      if (data.config) {
        saveSiteContent({
          texts: data.config.texts || {},
          photos: data.config.photos || {},
          theme: data.config.theme || {},
        });
      }
      if (Array.isArray(data.products) && data.products.length > 0) {
        saveProducts(data.products);
      }
      return true;
    } catch {
      return false;
    }
  }

  async function submitPublicOrder(payload, existingOrderId = null) {
    try {
      const path = existingOrderId
        ? `/public/orders/${encodeURIComponent(existingOrderId)}`
        : "/public/orders";
      const res = await apiFetch(path, {
        method: existingOrderId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const saved = await res.json();
        const existingLocal = getOrderById(saved.id);
        if (existingLocal) updateOrder(saved.id, saved);
        else createOrder(saved);
        return saved;
      }
    } catch {
      /* fallback local */
    }
    return existingOrderId ? updateOrder(existingOrderId, payload) : createOrder(payload);
  }

  /* --- Mesas QR en el Local (Cuenta Abierta) --- */
  const DEFAULT_QR_TABLES = [
    { id: "mesa-1", name: "Mesa 1" },
    { id: "mesa-2", name: "Mesa 2" },
    { id: "mesa-3", name: "Mesa 3" },
    { id: "mesa-4", name: "Mesa 4" },
  ];

  function getQrTables() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEYS.TABLES) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      /* fallback */
    }
    localStorage.setItem(KEYS.TABLES, JSON.stringify(DEFAULT_QR_TABLES));
    return DEFAULT_QR_TABLES.map((t) => ({ ...t }));
  }

  function saveQrTables(tables) {
    const clean = Array.isArray(tables) ? tables : DEFAULT_QR_TABLES;
    localStorage.setItem(KEYS.TABLES, JSON.stringify(clean));
    return clean;
  }

  function addQrTable(name) {
    const list = getQrTables();
    const cleanName = String(name || "").trim() || `Mesa ${list.length + 1}`;
    const id = "mesa-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
    const created = { id, name: cleanName };
    list.push(created);
    saveQrTables(list);
    return created;
  }

  function renameQrTable(id, newName) {
    const clean = String(newName || "").trim();
    if (!clean) return getQrTables();
    const list = getQrTables().map((t) => (t.id === id ? { ...t, name: clean } : t));
    return saveQrTables(list);
  }

  function deleteQrTable(id) {
    const list = getQrTables().filter((t) => t.id !== id);
    return saveQrTables(list);
  }

  function normalizeTableLabel(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return "Mesa 1";
    return /^\d+$/.test(clean) ? `Mesa ${clean}` : clean;
  }

  function getOpenTableOrders() {
    return getOrders().filter(
      (o) =>
        o.serviceType === "Salón" &&
        o.paymentStatus === "abierta" &&
        o.status !== "cancelado"
    );
  }

  async function fetchOpenTableOrder(tableLabel) {
    const table = normalizeTableLabel(tableLabel);
    try {
      const res = await apiFetch(`/public/table-orders?table=${encodeURIComponent(table)}`, {
        method: "GET",
      });
      if (res.status === 200) {
        return await res.json();
      }
      if (res.status === 204) {
        return null;
      }
    } catch {
      /* fallback local */
    }
    return (
      getOpenTableOrders().find(
        (o) => String(o.tableOrAddress || "").toLowerCase() === table.toLowerCase()
      ) || null
    );
  }

  function canMergeTableItems(a, b) {
    if (!a?.productId || a.productId !== b?.productId) return false;
    const notesA = String(a.notes || "").trim();
    const notesB = String(b.notes || "").trim();
    if (notesA !== notesB) return false;
    const exA = Array.isArray(a.extras) ? a.extras.length : 0;
    const exB = Array.isArray(b.extras) ? b.extras.length : 0;
    return exA === 0 && exB === 0;
  }

  async function submitTableOrder(payload) {
    const table = normalizeTableLabel(payload.tableOrAddress);
    const body = {
      source: "Mesas",
      serviceType: "Salón",
      tableOrAddress: table,
      customerName: payload.customerName || table,
      paymentMethod: "Cuenta Abierta",
      paymentStatus: "abierta",
      status: "nuevo",
      items: payload.items || [],
      deliveryFee: payload.deliveryFee !== undefined ? Number(payload.deliveryFee) : 0,
      total: Number(payload.total || 0),
      notes: payload.notes || "",
    };
    if (activeAdminUser) {
      try {
        const res = await apiFetch("/admin/table-orders", {
          method: "POST",
          body: JSON.stringify(body),
        });
        if (res.ok) {
          const saved = await res.json();
          createOrder(saved);
          return saved;
        }
        if (res.status === 401 || res.status === 403) {
          throw new Error("Sesión expirada. Vuelve a iniciar sesión.");
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || "No se pudo agregar a la mesa.");
      } catch (err) {
        if (apiOnline) throw err;
        /* fallback local solo si API está offline */
      }
    }
    // Fallback local: acumular en la cuenta abierta si ya existe para esa mesa
    const existingOpen = getOpenTableOrders().find(
      (o) => String(o.tableOrAddress || "").toLowerCase() === table.toLowerCase()
    );
    if (existingOpen) {
      const mergedItems = JSON.parse(JSON.stringify(existingOpen.items || []));
      for (const incoming of body.items || []) {
        const match = mergedItems.find((it) => canMergeTableItems(it, incoming));
        if (match) {
          match.qty = Math.min(20, Number(match.qty || 1) + Math.max(1, Number(incoming.qty || 1)));
        } else {
          mergedItems.push(incoming);
        }
      }
      const newTotal = mergedItems.reduce((acc, it) => acc + Number(it.unitPrice || 0) * Number(it.qty || 1), 0);
      return updateOrder(existingOpen.id, {
        items: mergedItems,
        total: newTotal,
        paymentStatus: "abierta",
        paymentMethod: "Cuenta Abierta",
        notes: [existingOpen.notes, body.notes].filter(Boolean).join(" | "),
      });
    }
    return createOrder(body);
  }

  async function updateOpenTableItems(orderId, items) {
    const cleanItems = Array.isArray(items) ? items : [];
    if (activeAdminUser) {
      try {
        const res = await apiFetch(`/admin/orders/${encodeURIComponent(orderId)}/items`, {
          method: "PUT",
          body: JSON.stringify({ items: cleanItems }),
        });
        if (res.ok) {
          const saved = await res.json();
          createOrder(saved);
          return saved;
        }
        if (res.status === 401 || res.status === 403) {
          throw new Error("Sesión expirada. Vuelve a iniciar sesión.");
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || "No se pudo actualizar la cuenta de la mesa.");
      } catch (err) {
        if (apiOnline) throw err;
        /* fallback local solo si API está offline */
      }
    }
    if (cleanItems.length === 0) {
      return updateOrder(orderId, {
        items: [],
        total: 0,
        paymentStatus: "cerrada",
        status: "cancelado",
      });
    }
    const total = cleanItems.reduce(
      (acc, it) => acc + Number(it.unitPrice || 0) * Number(it.qty || 1),
      0
    );
    return updateOrder(orderId, {
      items: cleanItems,
      total,
    });
  }

  async function payOpenTableOrder(orderId, { paymentMethod, cashReceived, items }) {
    const cleanItems = Array.isArray(items) ? items : [];
    const total = cleanItems.reduce(
      (acc, it) => acc + Number(it.unitPrice || 0) * Number(it.qty || 1),
      0
    );

    if (activeAdminUser) {
      try {
        const res = await apiFetch(`/admin/orders/${encodeURIComponent(orderId)}/pay`, {
          method: "POST",
          body: JSON.stringify({
            paymentMethod: paymentMethod || "Efectivo",
            cashReceived: Number(cashReceived || total),
            items: cleanItems,
          }),
        });
        if (res.ok) {
          const saved = await res.json();
          createOrder(saved);
          return saved;
        }
        if (res.status === 401 || res.status === 403) {
          throw new Error("Sesión expirada. Vuelve a iniciar sesión.");
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || errData.error || "No se pudo cobrar y cerrar la cuenta.");
      } catch (err) {
        if (apiOnline) throw err;
        /* fallback local solo si API está offline */
      }
    }

    return updateOrder(orderId, {
      items: cleanItems,
      total,
      paymentMethod: paymentMethod || "Efectivo",
      cashReceived: Number(cashReceived || total),
      paymentStatus: "pagado",
      status: "entregado",
    });
  }

  async function syncAdminFromApi() {
    if (!activeAdminUser) return false;
    try {
      const [ordRes, prodRes, cfgRes] = await Promise.all([
        apiFetch("/admin/orders"),
        apiFetch("/admin/products"),
        apiFetch("/admin/settings"),
      ]);
      if (ordRes.status === 401 || ordRes.status === 403) {
        await logout();
        return false;
      }
      if (ordRes.ok) saveOrders(await ordRes.json());
      if (prodRes.ok) {
        const prods = await prodRes.json();
        if (Array.isArray(prods) && prods.length > 0) saveProducts(prods);
      }
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg.brand && Object.keys(cfg.brand).length) saveBrand(cfg.brand);
        saveSiteContent({
          texts: cfg.texts || {},
          photos: cfg.photos || {},
          theme: cfg.theme || {},
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  function subscribeOmsStream(onEvent) {
    if (!activeAdminUser) return null;
    try {
      // Sin ?token= en URL: usa Cookie HttpOnly automáticamente con withCredentials
      const es = new EventSource(`${getApiBase()}/admin/orders/stream`, {
        withCredentials: true,
      });
      ["order_created", "order_updated", "order_status"].forEach((evName) => {
        es.addEventListener(evName, (ev) => {
          try {
            const order = JSON.parse(ev.data);
            // Evitar que un evento SSE retrasado sobrescriba un cambio de estado recién disparado localmente
            if (evName === "order_status" && pendingStatusLocks.has(order.id)) {
              const lockedStatus = pendingStatusLocks.get(order.id);
              if (order.status !== lockedStatus) return;
            }
            const all = getOrders();
            const idx = all.findIndex((o) => o.id === order.id);
            if (idx >= 0) {
              all[idx] = { ...all[idx], ...order };
            } else {
              all.unshift(order);
            }
            saveOrders(all);
            onEvent?.(evName, order);
          } catch {
            /* ignore malformed */
          }
        });
      });
      return es;
    } catch {
      return null;
    }
  }

  /* --- Caja / Turnos, Egresos y Arqueo --- */
  const CASH_OPEN_KEY = "tm_cash_shift_open_v1";
  const CASH_HIST_KEY = "tm_cash_shift_history_v1";

  function computeLocalShiftTotals(shift) {
    const from = new Date(shift.openedAt || 0).getTime();
    const to = shift.closedAt ? new Date(shift.closedAt).getTime() : Date.now();
    let cashSales = 0;
    let transferSales = 0;
    let deliverySales = 0;
    let ordersCount = 0;
    for (const o of getOrders()) {
      if (o.status === "cancelado" || o.paymentStatus === "abierta") continue;
      const ts = new Date(o.updatedAt || o.createdAt || 0).getTime();
      if (ts < from || ts > to) continue;
      ordersCount++;
      const pm = String(o.paymentMethod || "").toLowerCase();
      if (pm.includes("efectivo")) cashSales += Number(o.total || 0);
      else transferSales += Number(o.total || 0);
      if (o.serviceType === "Delivery") deliverySales += Number(o.total || 0);
    }
    const totalExpenses = (shift.expenses || []).reduce((acc, e) => acc + Number(e.amount || 0), 0);
    return {
      ...shift,
      cashSales,
      transferSales,
      deliverySales,
      ordersCount,
      totalExpenses,
      expectedCash: Number(shift.openingCash || 0) + cashSales - totalExpenses,
    };
  }

  async function getCurrentCashShift() {
    if (activeAdminUser) {
      try {
        const res = await apiFetch("/admin/cash/current");
        if (res.status === 200) {
          const data = await res.json();
          localStorage.setItem(CASH_OPEN_KEY, JSON.stringify(data));
          return data;
        }
        if (res.status === 204) {
          localStorage.removeItem(CASH_OPEN_KEY);
          return null;
        }
      } catch {
        /* fallback local */
      }
    }
    try {
      const saved = JSON.parse(localStorage.getItem(CASH_OPEN_KEY) || "null");
      return saved ? computeLocalShiftTotals(saved) : null;
    } catch {
      return null;
    }
  }

  async function openCashShift(openingCash) {
    const base = Math.max(0, Number(openingCash) || 0);
    if (activeAdminUser) {
      try {
        const res = await apiFetch("/admin/cash/open", {
          method: "POST",
          body: JSON.stringify({ openingCash: base }),
        });
        if (res.ok) {
          const saved = await res.json();
          localStorage.setItem(CASH_OPEN_KEY, JSON.stringify(saved));
          return saved;
        }
      } catch {
        /* fallback local */
      }
    }
    const local = computeLocalShiftTotals({
      id: "CAJA-" + Date.now().toString(36).slice(-5).toUpperCase(),
      status: "abierta",
      openedAt: new Date().toISOString(),
      openedBy: activeAdminUser?.email || "Administrador",
      openingCash: base,
      expenses: [],
    });
    localStorage.setItem(CASH_OPEN_KEY, JSON.stringify(local));
    return local;
  }

  async function addCashExpense(concept, amount) {
    const cleanConcept = String(concept || "").trim();
    const val = Number(amount || 0);
    if (!cleanConcept || val <= 0) return null;
    if (activeAdminUser) {
      try {
        const res = await apiFetch("/admin/cash/expense", {
          method: "POST",
          body: JSON.stringify({ concept: cleanConcept, amount: val }),
        });
        if (res.ok) {
          const saved = await res.json();
          localStorage.setItem(CASH_OPEN_KEY, JSON.stringify(saved));
          return saved;
        }
      } catch {
        /* fallback local */
      }
    }
    const cur = JSON.parse(localStorage.getItem(CASH_OPEN_KEY) || "null");
    if (!cur) return null;
    cur.expenses = cur.expenses || [];
    cur.expenses.unshift({
      id: "EG-" + Date.now().toString(36).slice(-4).toUpperCase(),
      concept: cleanConcept,
      amount: val,
      recordedBy: activeAdminUser?.email || "Administrador",
      createdAt: new Date().toISOString(),
    });
    const updated = computeLocalShiftTotals(cur);
    localStorage.setItem(CASH_OPEN_KEY, JSON.stringify(updated));
    return updated;
  }

  async function closeCashShift(countedCash, notes = "") {
    const counted = Math.max(0, Number(countedCash) || 0);
    if (activeAdminUser) {
      try {
        const res = await apiFetch("/admin/cash/close", {
          method: "POST",
          body: JSON.stringify({ countedCash: counted, notes: String(notes || "").trim() }),
        });
        if (res.ok) {
          const closed = await res.json();
          localStorage.removeItem(CASH_OPEN_KEY);
          const hist = JSON.parse(localStorage.getItem(CASH_HIST_KEY) || "[]");
          hist.unshift(closed);
          localStorage.setItem(CASH_HIST_KEY, JSON.stringify(hist));
          return closed;
        }
      } catch {
        /* fallback local */
      }
    }
    const cur = JSON.parse(localStorage.getItem(CASH_OPEN_KEY) || "null");
    if (!cur) return null;
    cur.closedAt = new Date().toISOString();
    cur.closedBy = activeAdminUser?.email || "Administrador";
    const finalized = computeLocalShiftTotals(cur);
    finalized.status = "cerrada";
    finalized.countedCash = counted;
    finalized.difference = counted - finalized.expectedCash;
    finalized.notes = String(notes || "").trim();
    localStorage.removeItem(CASH_OPEN_KEY);
    const hist = JSON.parse(localStorage.getItem(CASH_HIST_KEY) || "[]");
    hist.unshift(finalized);
    localStorage.setItem(CASH_HIST_KEY, JSON.stringify(hist));
    return finalized;
  }

  async function getCashHistory() {
    if (activeAdminUser) {
      try {
        const res = await apiFetch("/admin/cash/history");
        if (res.ok) {
          const list = await res.json();
          localStorage.setItem(CASH_HIST_KEY, JSON.stringify(list));
          return list;
        }
      } catch {
        /* fallback local */
      }
    }
    try {
      return JSON.parse(localStorage.getItem(CASH_HIST_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function resetAllDemoData() {
    localStorage.removeItem(KEYS.PRODUCTS);
    localStorage.removeItem(KEYS.ORDERS);
    localStorage.removeItem(KEYS.BRAND);
    localStorage.removeItem(KEYS.SITE);
    localStorage.removeItem(KEYS.SEQ);
    return {
      brand: getBrand(),
      site: getSiteContent(),
      products: getProducts(),
      orders: getOrders(),
    };
  }

  return {
    KEYS,
    getApiBase,
    isApiOnline,
    getSession,
    checkSession,
    login,
    logout,
    getBrand,
    saveBrand,
    getSiteContent,
    saveSiteContent,
    applyThemeColors,
    compressImageFile,
    uploadMediaFile,
    getProducts,
    saveProducts,
    toggleProductAvailability,
    setCategoryAvailability,
    upsertProduct,
    deleteProduct,
    saveSettingsToApi,
    getOrders,
    getOrderById,
    createOrder,
    submitPosOrder,
    updateOrder,
    updateOrderStatus,
    syncPublicFromApi,
    submitPublicOrder,
    getQrTables,
    saveQrTables,
    addQrTable,
    renameQrTable,
    deleteQrTable,
    getOpenTableOrders,
    normalizeTableLabel,
    fetchOpenTableOrder,
    submitTableOrder,
    submitTableQrOrder: submitTableOrder,
    updateOpenTableItems,
    payOpenTableOrder,
    syncAdminFromApi,
    subscribeOmsStream,
    getCurrentCashShift,
    openCashShift,
    addCashExpense,
    closeCashShift,
    getCashHistory,
    resetAllDemoData,
  };
})();
