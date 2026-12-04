/**
 * ============================================================================
 * STORE HÍBRIDO EN TIEMPO REAL — MI PUEBLO
 * Se conecta automáticamente al Backend Spring Boot (/api/...) cuando está activo,
 * y mantiene fallback local (localStorage) para pruebas offline sin servidor.
 * ============================================================================
 */
window.AppStore = (function () {
  const KEYS = {
    PRODUCTS: "tm_store_products_v2",
    ORDERS: "tm_store_orders_v1",
    BRAND: "tm_store_brand_v2",
    SITE: "tm_store_site_v2",
    SEQ: "tm_store_order_seq_v1",
    JWT: "tm_admin_jwt_v1",
    USER: "tm_admin_user_v1",
    CLIENT_TOKEN: "tm_client_token_v1",
    API_URL: "tm_api_url_v1",
  };

  let apiOnline = false;

  function getApiBase() {
    if (window.MIPUEBLO_API_URL) {
      return window.MIPUEBLO_API_URL.replace(/\/+$/, "");
    }
    const saved = localStorage.getItem(KEYS.API_URL);
    if (saved) {
      return saved.replace(/\/+$/, "");
    }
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

  function setApiBase(url) {
    if (url && url.trim()) {
      localStorage.setItem(KEYS.API_URL, url.trim().replace(/\/+$/, ""));
    }
  }

  function isApiOnline() {
    return apiOnline;
  }

  function getClientToken() {
    let tok = localStorage.getItem(KEYS.CLIENT_TOKEN);
    if (!tok) {
      tok = "cli_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(KEYS.CLIENT_TOKEN, tok);
    }
    return tok;
  }

  function getToken() {
    return localStorage.getItem(KEYS.JWT) || "";
  }

  function getSession() {
    const token = getToken();
    if (!token) return null;
    try {
      const user = JSON.parse(localStorage.getItem(KEYS.USER) || "null");
      return user ? { token, ...user } : { token, email: "admin@mipueblo.com", role: "ROLE_ADMIN" };
    } catch {
      return { token, email: "admin@mipueblo.com", role: "ROLE_ADMIN" };
    }
  }

  function logout() {
    localStorage.removeItem(KEYS.JWT);
    localStorage.removeItem(KEYS.USER);
  }

  async function apiFetch(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    const jwt = getToken();
    if (jwt && !headers.Authorization) {
      headers.Authorization = `Bearer ${jwt}`;
    }
    headers["X-Client-Token"] = getClientToken();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs || 4500);
    try {
      const res = await fetch(`${getApiBase()}${path}`, {
        ...options,
        headers,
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

  /* --- Auth Login (Backend JWT + Fallback Demo Offline) --- */
  async function login(email, password) {
    try {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        return { ok: false, error: "Correo o contraseña incorrectos." };
      }
      const data = await res.json();
      localStorage.setItem(KEYS.JWT, data.token);
      localStorage.setItem(
        KEYS.USER,
        JSON.stringify({ email: data.email, role: data.role, fullName: data.fullName, mode: "api" })
      );
      return { ok: true, mode: "api", user: data };
    } catch {
      // Fallback local si el backend Spring Boot aún no está encendido
      if (email === "admin@mipueblo.com" && password === "MiPueblo2026!") {
        localStorage.setItem(KEYS.JWT, "local-demo-session");
        localStorage.setItem(
          KEYS.USER,
          JSON.stringify({
            email,
            role: "ROLE_ADMIN",
            fullName: "Admin (Modo Local)",
            mode: "local",
          })
        );
        return { ok: true, mode: "local" };
      }
      return {
        ok: false,
        error: "Backend desconectado. En modo local usa admin@mipueblo.com / MiPueblo2026!",
      };
    }
  }

  function getBaseConfig() {
    return window.TEMPLATE_CONFIG || { brand: {}, categories: [], products: [], creams: [], extras: [] };
  }

  /* --- Brand Settings --- */
  function getBrand() {
    const base = {
      logoEmoji: "🍟",
      logoUrl: "assets/images/logo-mi-pueblo.jpg",
      menuSubtitle: "¡Bienvenido a nuestra Carta Digital!",
      nequiNumber: "300 000 0000",
      transferKey: "@mipueblo",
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
        purpleDeep: "#1c0827",
        gold: "#ffb800",
        creamBg: "#fbf6ee",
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
    if (theme.gold) root.style.setProperty("--color-gold", theme.gold);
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
    if (getToken() && getToken() !== "local-demo-session") {
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", folder);
        const res = await apiFetch("/admin/media/upload", {
          method: "POST",
          body: fd,
          timeoutMs: 12000,
        });
        if (res.ok) {
          const data = await res.json();
          if (data.url) return data.url;
        }
      } catch {
        /* fallback to compressed Base64 */
      }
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
    if (toggled) syncProductToApi(toggled);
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
    if (getToken() && getToken() !== "local-demo-session") {
      apiFetch(`/admin/products/${encodeURIComponent(productId)}`, { method: "DELETE" }).catch(() => {});
    }
    return list;
  }

  function syncProductToApi(prod) {
    if (getToken() && getToken() !== "local-demo-session") {
      apiFetch("/admin/products", {
        method: "POST",
        body: JSON.stringify(prod),
      }).catch(() => {});
    }
  }

  async function saveSettingsToApi() {
    if (!getToken() || getToken() === "local-demo-session") return false;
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
    const current = Number(localStorage.getItem(KEYS.SEQ) || "104");
    const next = current + 1;
    localStorage.setItem(KEYS.SEQ, String(next));
    return `ORD-${String(next).padStart(4, "0")}`;
  }

  function seedDemoOrders() {
    const now = Date.now();
    return [
      {
        id: "ORD-0104",
        createdAt: new Date(now - 4 * 60 * 1000).toISOString(),
        source: "Carta Digital",
        serviceType: "Delivery",
        tableOrAddress: "Av. Larco 450, Dpto 302",
        customerName: "Camila Rojas (300 456 7890)",
        paymentMethod: "Transferencia (Nequi / Llave)",
        status: "nuevo",
        items: [
          {
            name: "Doble Smash Cheddar & Tocino",
            qty: 2,
            unitPrice: 29.0,
            extras: [{ name: "Porción de Queso Cheddar", price: 3.0 }],
            notes: "",
          },
        ],
        total: 58.0,
        cashReceived: 58.0,
        notes: "Tocar timbre 302",
      },
      {
        id: "ORD-0101",
        createdAt: new Date(now - 52 * 60 * 1000).toISOString(),
        source: "Carta Digital",
        serviceType: "Delivery",
        tableOrAddress: "Jr. Las Flores 218",
        customerName: "Mateo Silva (301 222 3344)",
        paymentMethod: "Efectivo",
        status: "entregado",
        items: [
          {
            name: "Crispy Chicken Burger XL",
            qty: 1,
            unitPrice: 25.0,
            extras: [],
            notes: "",
          },
        ],
        total: 25.0,
        cashReceived: 50.0,
        notes: "",
      },
    ];
  }

  function getOrders() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEYS.ORDERS) || "null");
      if (Array.isArray(saved)) return saved;
    } catch {
      /* fallback */
    }
    const seeded = seedDemoOrders();
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(seeded));
    return seeded;
  }

  function saveOrders(orders) {
    localStorage.setItem(KEYS.ORDERS, JSON.stringify(orders));
    return orders;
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
      status: payload.status || "nuevo",
      items: payload.items || [],
      total: Number(payload.total || 0),
      cashReceived: Number(payload.cashReceived || payload.total || 0),
      notes: payload.notes || "",
    };
    orders.unshift(order);
    saveOrders(orders);
    if (order.source === "POS Caja" && getToken() && getToken() !== "local-demo-session") {
      apiFetch("/admin/orders/pos", { method: "POST", body: JSON.stringify(order) }).catch(() => {});
    }
    return order;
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

  function updateOrderStatus(orderId, newStatus) {
    const orders = getOrders().map((o) =>
      o.id === orderId ? { ...o, status: newStatus } : o
    );
    saveOrders(orders);
    if (getToken() && getToken() !== "local-demo-session") {
      apiFetch(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      }).catch(() => {});
    }
    return orders;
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

  async function syncAdminFromApi() {
    if (!getToken() || getToken() === "local-demo-session") return false;
    try {
      const [ordRes, prodRes, cfgRes] = await Promise.all([
        apiFetch("/admin/orders"),
        apiFetch("/admin/products"),
        apiFetch("/admin/settings"),
      ]);
      if (ordRes.status === 401 || ordRes.status === 403) {
        logout();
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
    const token = getToken();
    if (!token || token === "local-demo-session") return null;
    try {
      const es = new EventSource(
        `${getApiBase()}/admin/orders/stream?token=${encodeURIComponent(token)}`
      );
      ["order_created", "order_updated", "order_status"].forEach((evName) => {
        es.addEventListener(evName, (ev) => {
          try {
            const order = JSON.parse(ev.data);
            const existing = getOrderById(order.id);
            if (existing) updateOrder(order.id, order);
            else {
              const all = getOrders();
              all.unshift(order);
              saveOrders(all);
            }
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
    setApiBase,
    isApiOnline,
    getSession,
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
    upsertProduct,
    deleteProduct,
    saveSettingsToApi,
    getOrders,
    getOrderById,
    createOrder,
    updateOrder,
    updateOrderStatus,
    syncPublicFromApi,
    submitPublicOrder,
    syncAdminFromApi,
    subscribeOmsStream,
    resetAllDemoData,
  };
})();
