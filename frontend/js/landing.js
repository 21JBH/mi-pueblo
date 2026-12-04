/* ==========================================================================
   LÓGICA INTERACTIVA — VISTA 1 (LANDING PAGE)
   ========================================================================== */
(function () {
  const cfg = window.TEMPLATE_CONFIG;
  const store = window.AppStore;
  if (!cfg) return;

  const brand = store ? store.getBrand() : cfg.brand;
  const site = store ? store.getSiteContent() : { texts: {}, photos: {}, theme: {} };
  const liveProducts = (store ? store.getProducts() : cfg.products).filter((p) => p.available !== false);

  if (store) store.applyThemeColors();

  const formatMoney = (n) => `${brand.currency || "S/"} ${Number(n).toFixed(2)}`;

  /* --- 1. Hidratar marca, textos, fotos y logo desde store/config --- */
  document.title = `${brand.name} — ${brand.subtitle || "Street Food"}`;
  document.querySelectorAll("[data-brand]").forEach((el) => {
    const key = el.getAttribute("data-brand");
    if (brand[key]) el.textContent = brand[key];
  });
  document.querySelectorAll("[data-brand-href]").forEach((el) => {
    const key = el.getAttribute("data-brand-href");
    if (brand[key]) el.setAttribute("href", brand[key]);
  });
  document.querySelectorAll("[data-site-text]").forEach((el) => {
    const key = el.getAttribute("data-site-text");
    if (site.texts?.[key]) el.textContent = site.texts[key];
  });
  document.querySelectorAll("[data-site-photo]").forEach((el) => {
    const key = el.getAttribute("data-site-photo");
    if (site.photos?.[key]) el.src = site.photos[key];
  });

  // Logo personalizado (imagen o emoji)
  document.querySelectorAll(".brand-mark").forEach((el) => {
    if (brand.logoUrl) {
      el.innerHTML = `<img src="${brand.logoUrl}" alt="${brand.name}" />`;
    } else if (brand.logoEmoji) {
      el.textContent = brand.logoEmoji;
    }
  });

  // Acceso oculto a Administrador: 5 clics rápidos en el logo
  document.querySelectorAll(".brand-logo").forEach((logoEl) => {
    let tapCount = 0;
    let tapTimer = null;
    logoEl.addEventListener("click", (e) => {
      e.preventDefault();
      tapCount++;
      clearTimeout(tapTimer);
      if (tapCount >= 5) {
        tapCount = 0;
        window.location.href = "admin.html";
        return;
      }
      tapTimer = setTimeout(() => {
        if (tapCount === 1) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        tapCount = 0;
      }, 1800);
    });
  });

  // Fondo de sección Delivery
  const deliverySec = document.getElementById("delivery");
  if (deliverySec && site.photos?.deliveryBg) {
    deliverySec.style.backgroundImage = `linear-gradient(135deg, rgba(28, 8, 39, 0.94), rgba(58, 19, 77, 0.92)), url("${site.photos.deliveryBg}")`;
  }

  // Sincronizar fotos de los 3 platos del Hero
  const heroDishes = cfg.heroDishes.map((d, i) => ({
    ...d,
    image: site.photos?.[`hero${i + 1}`] || d.image,
  }));

  const waDirect = document.getElementById("landing-wa-direct");
  if (waDirect) {
    const msg = encodeURIComponent(`Hola ${brand.name}, quisiera hacer una consulta 😊`);
    waDirect.href = `https://wa.me/${brand.whatsappNumber}?text=${msg}`;
  }

  const footerYear = document.getElementById("footer-year");
  if (footerYear) footerYear.textContent = new Date().getFullYear();

  /* --- 2. Split-Letter Animation + IntersectionObserver --- */
  document.querySelectorAll(".split-text").forEach((heading) => {
    const text = heading.textContent.trim();
    heading.textContent = "";
    const words = text.split(" ");
    let charIndex = 0;

    words.forEach((word, wIdx) => {
      const wordSpan = document.createElement("span");
      wordSpan.style.display = "inline-block";
      wordSpan.style.whiteSpace = "nowrap";

      for (const ch of word) {
        const span = document.createElement("span");
        span.className = "split-char";
        span.textContent = ch;
        span.style.transitionDelay = `${Math.min(charIndex * 24, 520)}ms`;
        wordSpan.appendChild(span);
        charIndex++;
      }

      heading.appendChild(wordSpan);
      if (wIdx < words.length - 1) {
        heading.appendChild(document.createTextNode(" "));
      }
    });
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (entry.target.classList.contains("split-text")) {
            entry.target.classList.add("is-revealed");
          } else {
            entry.target.classList.add("revealed");
          }
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  document.querySelectorAll(".split-text, .scroll-reveal").forEach((el) => {
    revealObserver.observe(el);
  });

  /* --- 3. Hero Dish Carousel --- */
  let heroIdx = 0;
  const heroImg = document.getElementById("hero-dish-img");
  const heroTag = document.getElementById("hero-dish-tag");
  const heroName = document.getElementById("hero-dish-name");
  const heroCaption = document.getElementById("hero-dish-caption");

  function renderHeroDish(idx) {
    const dish = heroDishes[idx];
    if (!dish || !heroImg) return;
    heroImg.style.opacity = "0";
    setTimeout(() => {
      heroImg.src = dish.image;
      heroImg.alt = dish.name;
      heroTag.textContent = dish.tag;
      heroName.textContent = dish.name;
      heroCaption.textContent = dish.caption;
      heroImg.style.opacity = "1";
    }, 170);
  }
  if (heroImg && heroDishes[0]) heroImg.src = heroDishes[0].image;

  document.getElementById("hero-prev")?.addEventListener("click", (e) => {
    heroIdx = (heroIdx - 1 + heroDishes.length) % heroDishes.length;
    renderHeroDish(heroIdx);
    spawnEmojiBurst(e.clientX, e.clientY);
  });

  document.getElementById("hero-next")?.addEventListener("click", (e) => {
    heroIdx = (heroIdx + 1) % heroDishes.length;
    renderHeroDish(heroIdx);
    spawnEmojiBurst(e.clientX, e.clientY);
  });

  /* --- 4. Render House Specials --- */
  const specialsGrid = document.getElementById("specials-grid");
  if (specialsGrid) {
    specialsGrid.innerHTML = cfg.specials
      .map(
        (sp) => `
        <article class="special-card scroll-reveal revealed">
          <span class="special-tag">${sp.tag}</span>
          <div class="special-dish-wrap">
            <img src="${sp.image}" alt="${sp.name}" loading="lazy" />
          </div>
          <h3>${sp.name}</h3>
          <p>${sp.description}</p>
          <span class="special-price">${formatMoney(sp.price)}</span>
        </article>
      `
      )
      .join("");
  }

  /* --- 5. Interactive Menu Preview (Tabs + Search + Deep Link to menu.html) --- */
  const tabsWrap = document.getElementById("landing-menu-tabs");
  const menuGrid = document.getElementById("landing-menu-grid");
  const searchInput = document.getElementById("landing-menu-search");
  const clearBtn = document.getElementById("landing-search-clear");

  let activeTab = "featured";
  let searchQuery = "";

  const landingTabs = [
    { id: "featured", label: "★ Lo Más Pedido" },
    ...cfg.categories,
    { id: "all", label: "Toda la Carta" },
  ];

  function renderTabs() {
    if (!tabsWrap) return;
    tabsWrap.innerHTML = landingTabs
      .map(
        (t) => `
        <button
          type="button"
          class="menu-tab-btn ${t.id === activeTab ? "active" : ""}"
          data-tab="${t.id}"
        >
          ${t.label}
        </button>
      `
      )
      .join("");

    tabsWrap.querySelectorAll(".menu-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        renderTabs();
        renderMenuPreview();
      });
    });
  }

  function renderMenuPreview() {
    if (!menuGrid) return;
    const q = searchQuery.trim().toLowerCase();

    const filtered = liveProducts.filter((p) => {
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (q) return true; // Al buscar, muestra coincidencias de toda la carta
      if (activeTab === "all") return true;
      if (activeTab === "featured") return p.featured;
      return p.category === activeTab;
    });

    if (filtered.length === 0) {
      menuGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2rem 0; color: #5e4c66;">
          No encontramos platos con "<strong>${searchQuery}</strong>". Prueba otra palabra o explora la Carta Digital.
        </div>
      `;
      return;
    }

    // Re-disparar animación menuFadeIn
    menuGrid.style.animation = "none";
    void menuGrid.offsetWidth;
    menuGrid.style.animation = "menuFadeIn 0.35s ease";

    menuGrid.innerHTML = filtered
      .map(
        (item) => `
        <a href="menu.html?item=${encodeURIComponent(item.id)}" class="menu-board-item" title="Personalizar y pedir en la Carta Digital">
          <div>
            <div class="menu-item-name">
              <span>${item.name}</span>
              ${item.badge ? `<span class="hot-badge">${item.badge}</span>` : ""}
            </div>
            <p class="menu-item-desc">${item.description}</p>
          </div>
          <div class="menu-item-price">${formatMoney(item.price)}</div>
        </a>
      `
      )
      .join("");
  }

  searchInput?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    clearBtn?.classList.toggle("visible", searchQuery.length > 0);
    renderMenuPreview();
  });

  clearBtn?.addEventListener("click", () => {
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    clearBtn.classList.remove("visible");
    renderMenuPreview();
  });

  renderTabs();
  renderMenuPreview();

  if (store?.syncPublicFromApi) {
    store.syncPublicFromApi().then((ok) => {
      if (!ok) return;
      store.applyThemeColors();
      renderMenuPreview();
    });
  }

  /* --- 6. Thin Ticker Strip --- */
  const tickerTrack = document.getElementById("thin-ticker-track");
  if (tickerTrack) {
    const chunk = `
      <span>🛵 ${brand.deliverySla}</span>
      <span>•</span>
      <span>📱 WHATSAPP: ${brand.phoneDisplay}</span>
      <span>•</span>
      <span>🕒 ${brand.hours}</span>
      <span>•</span>
      <span>📍 ${brand.address}</span>
      <span>•</span>
    `;
    tickerTrack.innerHTML = chunk + chunk + chunk;
  }

  /* --- 7. Mobile Navigation Drawer --- */
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const drawerBackdrop = document.getElementById("drawer-backdrop");

  function toggleMobileDrawer(force) {
    const isOpen = typeof force === "boolean" ? force : !mobileDrawer.classList.contains("open");
    mobileDrawer.classList.toggle("open", isOpen);
    drawerBackdrop.classList.toggle("open", isOpen);
  }

  mobileBtn?.addEventListener("click", () => toggleMobileDrawer());
  drawerBackdrop?.addEventListener("click", () => toggleMobileDrawer(false));
  mobileDrawer?.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => toggleMobileDrawer(false));
  });

  /* --- 8. Floating Interactive Assistant Widget --- */
  const assistantTrigger = document.getElementById("assistant-trigger");
  const assistantModal = document.getElementById("assistant-modal");
  const assistantClose = document.getElementById("assistant-close");
  const assistantHint = document.getElementById("assistant-hint");
  const messagesBox = document.getElementById("assistant-messages");
  const quickRepliesBox = document.getElementById("assistant-quick-replies");

  let assistantBooted = false;

  function appendMessage(text, role) {
    const div = document.createElement("div");
    div.className = `chat-msg ${role}`;
    div.textContent = text;
    messagesBox.appendChild(div);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function bootAssistant() {
    if (assistantBooted) return;
    assistantBooted = true;
    appendMessage(brand.assistantGreeting, "bot");

    quickRepliesBox.innerHTML = "";
    cfg.assistantFaqs.forEach((faq) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-reply-btn";
      btn.textContent = faq.label;
      btn.addEventListener("click", () => {
        appendMessage(faq.label, "user");
        const typing = document.createElement("div");
        typing.className = "chat-msg bot";
        typing.innerHTML = `<div class="typing-dots"><span></span><span></span><span></span></div>`;
        messagesBox.appendChild(typing);
        messagesBox.scrollTop = messagesBox.scrollHeight;

        setTimeout(() => {
          typing.remove();
          appendMessage(faq.answer, "bot");
        }, 550);
      });
      quickRepliesBox.appendChild(btn);
    });
  }

  assistantTrigger?.addEventListener("click", () => {
    const open = !assistantModal.classList.contains("open");
    assistantModal.classList.toggle("open", open);
    if (assistantHint) assistantHint.style.display = "none";
    if (open) bootAssistant();
  });

  assistantClose?.addEventListener("click", () => {
    assistantModal.classList.remove("open");
  });

  /* --- 9. Emoji Burst Micro-Interaction --- */
  const burstLayer = document.getElementById("emoji-burst-layer");
  const burstEmojis = ["🍟", "🔥", "🍗", "✨", "🧀"];

  function spawnEmojiBurst(x, y) {
    if (!burstLayer) return;
    for (let i = 0; i < 6; i++) {
      const el = document.createElement("span");
      el.className = "emoji-particle";
      el.textContent = burstEmojis[Math.floor(Math.random() * burstEmojis.length)];
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.setProperty("--dx", `${(Math.random() - 0.5) * 140}px`);
      el.style.setProperty("--peak-dy", `${-40 - Math.random() * 65}px`);
      el.style.setProperty("--fall-dy", `${50 + Math.random() * 70}px`);
      el.style.setProperty("--rot", `${(Math.random() - 0.5) * 120}deg`);
      burstLayer.appendChild(el);
      setTimeout(() => el.remove(), 950);
    }
  }
})();
