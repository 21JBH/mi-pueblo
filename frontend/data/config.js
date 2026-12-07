/**
 * ============================================================================
 * CONFIGURACIÓN OFICIAL DE MI PUEBLO (Landing + Carta Digital + Admin POS/OMS)
 * ============================================================================
 */
window.TEMPLATE_CONFIG = {
  brand: {
    name: "Mi Pueblo",
    subtitle: "Hamburguesas, Picadas & Alitas",
    logoUrl: "assets/images/logo-mi-pueblo.jpg",
    logoEmoji: "🍔",
    heroTitle: "ENVUELTO EN SABOR",
    heroTagline:
      "Hamburguesas 100% res, picadas cargadas y alitas en 4 sabores (BBQ, Miel Mostaza, Picante y Naturales) preparadas al instante.",
    aboutBadge: "Sabor con Actitud",
    address: "Servicio a Domicilio · Mi Pueblo",
    hours: "Lun a Dom · 5:00 PM – 12:00 AM",
    deliverySla: "Domicilios · 313 568 3483",
    phoneDisplay: "313 568 3483",
    whatsappNumber: "573135683483", // Colombia (+57) 313 568 3483
    nequiNumber: "313 568 3483",
    transferKey: "@mipueblo",
    email: "contacto@mipueblo.com",
    instagramHandle: "@mipueblo.oficial",
    instagramUrl: "https://instagram.com",
    tiktokUrl: "https://tiktok.com",
    facebookUrl: "https://facebook.com",
    currency: "$",
    deliveryFee: 3000,
    menuSubtitle: "🛵 Delivery Mi Pueblo · ¡Pide a domicilio!",
    assistantName: "Mi Pueblo Bot",
    assistantGreeting: "¡Hola! Bienvenido a Mi Pueblo 🍔🔥 ¿Qué se te antoja hoy?",
  },

  heroDishes: [
    {
      name: "Hamburguesa Triple (500 gr)",
      tag: "★ ¡BOMBA!",
      image: "assets/images/burger-smash.jpg",
      caption: "500 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
    },
    {
      name: "Alitas x10 + Papas + Gaseosa",
      tag: "🔥 4 Sabores",
      image: "assets/images/dish-wings.jpg",
      caption: "Elige tu sabor favorito: BBQ, Miel Mostaza, Picante o Naturales. Incluye papas y gaseosa 250 ml.",
    },
    {
      name: "Picada Mi Pueblo",
      tag: "⚡ Para Compartir",
      image: "assets/images/dish-box.jpg",
      caption: "Trozos de pollo, lomo de res, alas, chorizo premium, butifarra, tocineta ahumada, queso americano y salsas.",
    },
  ],

  specials: [
    {
      name: "HAMBURGUESA TRIPLE",
      tag: "¡BOMBA!",
      description:
        "500 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
      price: 28000,
      image: "assets/images/burger-smash.jpg",
    },
    {
      name: "PHILADELFIA BURGER",
      tag: "ESPECIAL",
      description:
        "150 gr carne de res, tocineta ahumada, crunch puerro caramelizado, queso cheddar, americano y queso Philadelphia.",
      price: 24000,
      image: "assets/images/burger-editorial.jpg",
    },
    {
      name: "PICADA ESPECIAL",
      tag: "PARA COMPARTIR",
      description:
        "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, queso americano y salsas.",
      price: 39500,
      image: "assets/images/dish-box.jpg",
    },
  ],

  categories: [
    { id: "hamburguesas", label: "Hamburguesas" },
    { id: "picadas", label: "Picadas" },
    { id: "alitas", label: "Alitas" },
    { id: "papas", label: "Porción de Papas" },
  ],

  creams: [],

  extras: [
    { id: "alita_und", name: "Alitas x und", price: 2500 },
    { id: "queso_cheddar", name: "Queso Cheddar", price: 2000 },
    { id: "queso_americano", name: "Queso Americano", price: 2000 },
    { id: "tocineta", name: "Tocineta", price: 2000 },
    { id: "jalapeno", name: "Jalapeño", price: 2000 },
  ],

  products: [
    /* --- HAMBURGUESAS --- */
    {
      id: "hamburguesa-sencilla",
      category: "hamburguesas",
      name: "Hamburguesa Sencilla",
      description:
        "150 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
      price: 19000,
      featured: true,
      image: "assets/images/burger-editorial.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "hamburguesa-doble",
      category: "hamburguesas",
      name: "Hamburguesa Doble",
      description:
        "300 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
      price: 24000,
      featured: true,
      badge: "TOP",
      image: "assets/images/burger-smash.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "hamburguesa-triple",
      category: "hamburguesas",
      name: "Hamburguesa Triple",
      description:
        "500 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
      price: 28000,
      featured: true,
      badge: "¡BOMBA!",
      image: "assets/images/burger-smash.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "hamburguesa-philadelfia",
      category: "hamburguesas",
      name: "Hamburguesa Philadelfia",
      description:
        "150 gr carne de res, tocineta ahumada, crunch puerro caramelizado, queso cheddar, queso americano y queso Philadelphia.",
      price: 24000,
      featured: true,
      badge: "ESPECIAL",
      image: "assets/images/burger-crispy.jpg",
      hasCreams: false,
      hasExtras: true,
    },

    /* --- PICADAS --- */
    {
      id: "picada-29000",
      category: "picadas",
      name: "Picada Personal",
      description:
        "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa.",
      price: 29000,
      featured: true,
      image: "assets/images/dish-box.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "picada-39500",
      category: "picadas",
      name: "Picada Especial",
      description:
        "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa.",
      price: 39500,
      featured: true,
      badge: "PARA 2",
      image: "assets/images/dish-box.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "picada-45000",
      category: "picadas",
      name: "Picada Grande",
      description:
        "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa.",
      price: 45000,
      featured: false,
      badge: "FAMILIAR",
      image: "assets/images/dish-classic.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "picada-109000",
      category: "picadas",
      name: "Picada Mega Familiar",
      description:
        "Nuestra picada más grande para grupo: trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa.",
      price: 109000,
      featured: false,
      badge: "GRUPAL",
      image: "assets/images/lifestyle-feast.jpg",
      hasCreams: false,
      hasExtras: true,
    },

    /* --- ALITAS (Sabores: BBQ, Miel Mostaza, Picante, Naturales) --- */
    {
      id: "alitas-x3",
      category: "alitas",
      name: "Alitas x3 + Papas + Gaseosa 250 ml",
      description:
        "3 alitas crujientes en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml. Indica tu sabor en notas.",
      price: 12500,
      featured: false,
      image: "assets/images/dish-wings.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "alitas-x5",
      category: "alitas",
      name: "Alitas x5 + Papas + Gaseosa 250 ml",
      description:
        "5 alitas crujientes en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml. Indica tu sabor en notas.",
      price: 16500,
      featured: true,
      image: "assets/images/dish-wings.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "alitas-x7",
      category: "alitas",
      name: "Alitas x7 + Papas + Gaseosa 250 ml",
      description:
        "7 alitas crujientes en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml. Indica tu sabor en notas.",
      price: 18500,
      featured: true,
      badge: "TOP",
      image: "assets/images/dish-wings.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "alitas-x10",
      category: "alitas",
      name: "Alitas x10 + Papas + Gaseosa 250 ml",
      description:
        "10 alitas crujientes en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml. Indica tu sabor en notas.",
      price: 23800,
      featured: true,
      badge: "🔥 HOT",
      image: "assets/images/dish-wings.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "solo-alas-x15",
      category: "alitas",
      name: "Solo Alas x15",
      description:
        "15 alitas recién salidas en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales). Indica tu sabor en notas.",
      price: 33000,
      featured: false,
      image: "assets/images/dish-wings.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "alitas-x22",
      category: "alitas",
      name: "Alitas x22 + Papas + Gaseosa 250 ml",
      description:
        "22 alitas para compartir en sabores a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
      price: 42500,
      featured: false,
      badge: "COMPARTIR",
      image: "assets/images/dish-wings.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "alitas-x36",
      category: "alitas",
      name: "Alitas x36 + Papas + Gaseosa 250 ml",
      description:
        "36 alitas combo grupal en sabores a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
      price: 69500,
      featured: false,
      badge: "COMBO XL",
      image: "assets/images/dish-wings.jpg",
      hasCreams: false,
      hasExtras: true,
    },

    /* --- PORCIÓN DE PAPAS --- */
    {
      id: "papas-limon",
      category: "papas",
      name: "Porción de Papas — Limón",
      description: "Papas fritas crujientes con toque de limón.",
      price: 5000,
      featured: false,
      image: "assets/images/dish-classic.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "papas-tocineta",
      category: "papas",
      name: "Porción de Papas — Tocineta",
      description: "Papas fritas crujientes con trozos de tocineta ahumada.",
      price: 5000,
      featured: false,
      image: "assets/images/dish-classic.jpg",
      hasCreams: false,
      hasExtras: true,
    },
    {
      id: "papas-queso",
      category: "papas",
      name: "Porción de Papas — Queso",
      description: "Papas fritas crujientes bañadas en queso fundido.",
      price: 5000,
      featured: false,
      image: "assets/images/dish-classic.jpg",
      hasCreams: false,
      hasExtras: true,
    },
  ],

  assistantFaqs: [
    {
      label: "🍔 ¿Cuáles son las hamburguesas favoritas?",
      answer:
        "La Hamburguesa Doble ($ 24.000), la Philadelfia ($ 24.000) con puerro caramelizado y la Triple de 500 gr ($ 28.000) son las más pedidas.",
    },
    {
      label: "🍗 ¿Qué sabores de alitas tienen?",
      answer:
        "Tenemos 4 sabores: BBQ, Miel Mostaza, Picante y Naturales. Combos desde x3 ($ 12.500) hasta x36 ($ 69.500) con papas y gaseosa 250 ml.",
    },
    {
      label: "🛵 ¿Cuál es el WhatsApp de domicilios?",
      answer:
        "Nuestro WhatsApp oficial de domicilios es 313 568 3483. Puedes armar tu pedido directo en la Carta Digital y confirmar tu transferencia por WhatsApp.",
    },
    {
      label: "🔥 ¿Qué traen las Picadas?",
      answer:
        "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa (desde $ 29.000 hasta $ 109.000).",
    },
  ],
};
