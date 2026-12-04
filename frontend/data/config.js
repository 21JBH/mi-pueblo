/**
 * ============================================================================
 * CONFIGURACIÓN CENTRALIZADA DE LA PLANTILLA
 * Edita este único archivo para actualizar AMBAS vistas (Landing y Carta Digital).
 * ============================================================================
 */
window.TEMPLATE_CONFIG = {
  brand: {
    name: "Mi Pueblo",
    subtitle: "Street Food",
    logoUrl: "assets/images/logo-mi-pueblo.jpg",
    logoEmoji: "🍟",
    heroTitle: "ENVUELTO EN SABOR",
    heroTagline:
      "Crujiente por fuera, irresistible por dentro. Porciones generosas preparadas al instante con nuestras cremas artesanales.",
    aboutBadge: "Sabor con Actitud",
    address: "Av. Principal 123, Tu Ciudad",
    hours: "Lun a Dom · 5:00 PM – 12:00 AM",
    deliverySla: "Delivery Rápido · 30–40 min",
    phoneDisplay: "+51 999 000 000",
    whatsappNumber: "51999000000", // Código de país + número sin '+' ni espacios
    nequiNumber: "300 000 0000",
    transferKey: "@mipueblo",
    email: "contacto@mipueblo.com",
    instagramHandle: "@mipueblo.oficial",
    instagramUrl: "https://instagram.com",
    tiktokUrl: "https://tiktok.com",
    facebookUrl: "https://facebook.com",
    currency: "S/",
    assistantName: "Max",
    assistantGreeting: "¡Hola! Soy tu asistente virtual. ¿En qué te ayudo hoy?",
  },

  heroDishes: [
    {
      name: "Doble Smash Mi Pueblo",
      tag: "★ Más Pedida",
      image: "assets/images/burger-smash.jpg",
      caption: "Doble carne smash, cheddar fundido, tocino ahumado, brioche tostado y papas crujientes.",
    },
    {
      name: "Crispy Chicken Burger XL",
      tag: "🔥 Súper Crocante",
      image: "assets/images/burger-crispy.jpg",
      caption: "Filete de pollo buttermilk extra crocante, cheddar, mayo chipotle y papas sazonadas.",
    },
    {
      name: "Clásica Suprema XL",
      tag: "⚡ Favorita",
      image: "assets/images/dish-classic.jpg",
      caption: "Papas doradas, salchicha grillada, tenders crujientes y cheddar fundido.",
    },
  ],

  specials: [
    {
      name: "DOBLE SMASH CHEDDAR",
      tag: "¡FAVORITA!",
      description:
        "Doble carne 100% res a la plancha, doble queso cheddar fundido, tocino ahumado, jalapeños y salsa secreta.",
      price: 26.0,
      image: "assets/images/burger-smash.jpg",
    },
    {
      name: "CRISPY CHICKEN BURGER",
      tag: "NUEVA",
      description:
        "Pechuga crujiente marinada, queso cheddar, lechuga fresca y mayo chipotle en pan brioche con papas.",
      price: 25.0,
      image: "assets/images/burger-crispy.jpg",
    },
    {
      name: "MEGA BOX URBANO",
      tag: "¡BOMBA!",
      description:
        "Nuestra caja estrella para compartir: broaster XL, chorizo parrillero, tocino ahumado, papas y cremas.",
      price: 45.0,
      image: "assets/images/dish-box.jpg",
    },
  ],

  categories: [
    { id: "hamburguesas", label: "Hamburguesas" },
    { id: "salchipapas", label: "Salchipapas & Bowls" },
    { id: "pollo", label: "Pollo & Especiales" },
    { id: "alitas", label: "Alitas" },
    { id: "boneless", label: "Boneless & Tenders" },
    { id: "box", label: "Línea BOX" },
    { id: "bebidas", label: "Bebidas" },
  ],

  creams: [
    "Mayonesa",
    "Kétchup",
    "Mostaza",
    "Tártara",
    "Ají de la Casa",
    "Golf",
    "Aceituna",
    "Rocoto Carretillero",
    "Chimichurri",
  ],

  extras: [
    { id: "queso", name: "Porción de Queso Cheddar", price: 3.0 },
    { id: "huevo", name: "Huevo Frito Montado", price: 2.0 },
    { id: "salchicha", name: "Salchicha Frankfurter Extra", price: 3.5 },
    { id: "chorizo", name: "Chorizo Parrillero Extra", price: 4.0 },
    { id: "tocino", name: "Tocino Ahumado Extra", price: 3.5 },
    { id: "tender", name: "Tender de Pollo Extra", price: 4.0 },
  ],

  products: [
    {
      id: "doble-smash-cheddar",
      category: "hamburguesas",
      name: "Doble Smash Cheddar & Tocino",
      description:
        "Doble carne smash 100% res, doble cheddar fundido, tocino ahumado crocante, jalapeños y salsa de la casa con papas.",
      price: 26.0,
      featured: true,
      badge: "¡BOMBA!",
      image: "assets/images/burger-smash.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "crispy-chicken-burger",
      category: "hamburguesas",
      name: "Crispy Chicken Burger XL",
      description:
        "Pechuga extra crocante marinada en buttermilk, queso cheddar, lechuga fresca y mayo chipotle en pan brioche + papas.",
      price: 25.0,
      featured: true,
      badge: "NUEVA",
      image: "assets/images/burger-crispy.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "clasica-mi-pueblo-burger",
      category: "hamburguesas",
      name: "Clásica Mi Pueblo Burger",
      description:
        "Hamburguesa artesanal a la parrilla con cebolla caramelizada, cheddar, tomate, lechuga fresca y papas doradas.",
      price: 22.0,
      featured: true,
      badge: "TOP",
      image: "assets/images/burger-editorial.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "suprema-clasica",
      category: "salchipapas",
      name: "Suprema Clásica",
      description:
        "Papas fritas crujientes, salchicha frankfurter premium, pollo deshilachado y baño de queso cheddar.",
      price: 28.0,
      featured: true,
      badge: "¡BOMBA!",
      image: "assets/images/dish-classic.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "chori-parrillero",
      category: "salchipapas",
      name: "Chori Parrillero Bowl",
      description:
        "Papas doradas al minuto con chorizo parrillero artesanal, tocino ahumado y chimichurri de la casa.",
      price: 30.0,
      featured: true,
      badge: "TOP",
      image: "assets/images/dish-box.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "salchi-crispy",
      category: "salchipapas",
      name: "Salchi Crispy Doble",
      description:
        "Doble porción de salchicha a la plancha, papas rústicas sazonadas y huevo montado.",
      price: 24.0,
      featured: false,
      image: "assets/images/dish-classic.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "broaster-xl",
      category: "pollo",
      name: "Broaster Clásico XL",
      description:
        "Presa grande de pollo súper crujiente marinado 24 horas, papas fritas generosas y ensalada fresca.",
      price: 26.0,
      featured: true,
      badge: "CLÁSICO",
      image: "assets/images/dish-box.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "chicken-feast",
      category: "pollo",
      name: "Chicken Feast Especial",
      description:
        "Papas fritas, pollo broaster, alitas crujientes, salchicha grillada y mix de cremas artesanales.",
      price: 45.0,
      featured: true,
      badge: "¡BOMBA!",
      image: "assets/images/dish-box.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "alitas-bbq-8",
      category: "alitas",
      name: "Alitas BBQ Artesanal (8 pzas)",
      description:
        "8 piezas bañadas en nuestra salsa BBQ ahumada, servidas con papas fritas crujientes.",
      price: 32.0,
      priceFrom: true,
      featured: true,
      badge: "🔥 HOT",
      image: "assets/images/dish-wings.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "alitas-buffalo-8",
      category: "alitas",
      name: "Alitas Buffalo Picantes (8 pzas)",
      description:
        "8 piezas con glaseado buffalo picante balanceado, papas doradas y dip de tártara.",
      price: 32.0,
      featured: false,
      image: "assets/images/dish-wings.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "tenders-crunch",
      category: "boneless",
      name: "Tenders Crunch x6",
      description:
        "6 tiras de pechuga 100% jugosas con rebozado extra crocante, papas fritas y 2 salsas.",
      price: 27.0,
      featured: true,
      image: "assets/images/dish-classic.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "boneless-mix",
      category: "boneless",
      name: "Boneless Mix x10",
      description:
        "10 bocados de pechuga bañados en dos salsas a elección (BBQ, Honey Mustard o Acevichada).",
      price: 31.0,
      featured: false,
      image: "assets/images/dish-wings.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "street-attack-box",
      category: "box",
      name: "Street Attack Box",
      description:
        "Papas fritas crujientes con salchicha frankfurter, alitas doradas, tenders de pollo y baño de queso.",
      price: 49.0,
      featured: true,
      badge: "PARA 2-3",
      image: "assets/images/dish-box.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "mega-barco-box",
      category: "box",
      name: "Mega Box Festivo",
      description:
        "El rey de la mesa: triple proteína (broaster, chorizo, alitas), montaña de papas y 4 cremas.",
      price: 68.0,
      featured: false,
      badge: "GRUPAL",
      image: "assets/images/dish-classic.jpg",
      hasCreams: true,
      hasExtras: true,
    },
    {
      id: "limonada-casa",
      category: "bebidas",
      name: "Limonada Frozen de la Casa",
      description: "Limonada fresca recién preparada con toque de hierbabuena (500 ml).",
      price: 9.0,
      featured: false,
      image: "assets/images/lifestyle-feast.jpg",
      hasCreams: false,
      hasExtras: false,
    },
    {
      id: "chicha-artesanal",
      category: "bebidas",
      name: "Chicha Morada Artesanal",
      description: "Receta casera con maíz morado, piña, canela y clavo bien helada (500 ml).",
      price: 9.5,
      featured: false,
      image: "assets/images/lifestyle-feast.jpg",
      hasCreams: false,
      hasExtras: false,
    },
    {
      id: "gaseosa-500",
      category: "bebidas",
      name: "Gaseosa Helada 500 ml",
      description: "Elige tu sabor favorito bien helado en las notas del pedido.",
      price: 6.0,
      featured: false,
      image: "assets/images/lifestyle-feast.jpg",
      hasCreams: false,
      hasExtras: false,
    },
  ],

  assistantFaqs: [
    {
      label: "🔥 ¿Cuál es el plato más pedido?",
      answer:
        "Nuestros favoritos absolutos son la Suprema Clásica (S/ 28.00) y el Street Attack Box (S/ 49.00) ideal para compartir. ¡Puedes pedirlos directo en la Carta Digital!",
    },
    {
      label: "🛵 ¿Cómo hago mi pedido?",
      answer:
        "Haz clic en «Ver Carta Digital & Pedir», elige tus platos, selecciona tus cremas y extras favoritos y confirma directo por WhatsApp en segundos.",
    },
    {
      label: "📍 ¿Dónde están y qué horario tienen?",
      answer:
        "Estamos en Av. Principal 123, Tu Ciudad. Atendemos de Lunes a Domingo de 5:00 PM a 12:00 AM con salón y delivery rápido.",
    },
    {
      label: "🎉 ¿Tienen combos o boxes?",
      answer:
        "¡Sí! Nuestra Línea BOX (desde S/ 49.00) trae papas, alitas, tenders, chorizo y cremas ilimitadas para compartir entre 2 a 4 personas.",
    },
  ],
};
