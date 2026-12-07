package com.mipueblo.api.config;

import com.mipueblo.api.model.BusinessConfig;
import com.mipueblo.api.model.Product;
import com.mipueblo.api.model.User;
import com.mipueblo.api.repository.BusinessConfigRepository;
import com.mipueblo.api.repository.ProductRepository;
import com.mipueblo.api.repository.UserRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {
  private final UserRepository userRepo;
  private final ProductRepository productRepo;
  private final BusinessConfigRepository configRepo;
  private final PasswordEncoder passwordEncoder;
  private final String adminEmail;
  private final String adminPassword;

  public DataSeeder(
      UserRepository userRepo,
      ProductRepository productRepo,
      BusinessConfigRepository configRepo,
      PasswordEncoder passwordEncoder,
      @Value("${app.admin.email}") String adminEmail,
      @Value("${app.admin.password}") String adminPassword) {
    this.userRepo = userRepo;
    this.productRepo = productRepo;
    this.configRepo = configRepo;
    this.passwordEncoder = passwordEncoder;
    this.adminEmail = adminEmail;
    this.adminPassword = adminPassword;
  }

  @Override
  public void run(String... args) {
    if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.length() < 8) {
      throw new IllegalStateException(
          "Seguridad: APP_ADMIN_EMAIL y APP_ADMIN_PASSWORD (mínimo 8 caracteres) son obligatorios en variables de entorno.");
    }

    User admin = userRepo.findByEmail(adminEmail).orElse(null);
    if (admin == null) {
      userRepo.save(
          new User(adminEmail, passwordEncoder.encode(adminPassword), "ROLE_ADMIN", "Administrador Mi Pueblo"));
    } else if (!passwordEncoder.matches(adminPassword, admin.getPasswordHash())) {
      admin.setPasswordHash(passwordEncoder.encode(adminPassword));
      userRepo.save(admin);
    }

    // Sembrar o actualizar configuración base de Mi Pueblo (COP + WhatsApp oficial 313 568 3483)
    BusinessConfig cfg = configRepo.findById("main").orElseGet(BusinessConfig::new);
    Map<String, Object> brand = new HashMap<>(cfg.getBrand() != null ? cfg.getBrand() : Map.of());
    if (brand.isEmpty() || "S/".equals(brand.get("currency"))) {
      brand.put("name", "Mi Pueblo");
      brand.put("subtitle", "Hamburguesas, Picadas & Alitas");
      brand.put("currency", "$");
      brand.put("phoneDisplay", "313 568 3483");
      brand.put("whatsappNumber", "573135683483");
      brand.put("nequiNumber", "313 568 3483");
      brand.put("transferKey", "@mipueblo");
      brand.put("address", "Servicio a Domicilio · Mi Pueblo");
      brand.put("hours", "Lun a Dom · 5:00 PM – 12:00 AM");
      brand.put("logoUrl", "assets/images/logo-mi-pueblo.jpg");
      cfg.setBrand(brand);
      if (cfg.getTheme() == null || cfg.getTheme().isEmpty()) {
        cfg.setTheme(Map.of(
            "purpleDeep", "#1c0827",
            "gold", "#ffb800",
            "creamBg", "#fbf6ee"));
      }
      configRepo.save(cfg);
    }

    // Migrar / sembrar los 18 platos oficiales del menú Mi Pueblo
    if (productRepo.findById("hamburguesa-sencilla").isEmpty()) {
      productRepo.deleteAllById(List.of(
          "doble-smash-cheddar",
          "crispy-chicken-burger",
          "clasica-mi-pueblo-burger",
          "suprema-clasica",
          "street-attack-box"));

      productRepo.saveAll(List.of(
          new Product("hamburguesa-sencilla", "hamburguesas", "Hamburguesa Sencilla",
              "150 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
              19000, true, "", "assets/images/burger-editorial.jpg"),
          new Product("hamburguesa-doble", "hamburguesas", "Hamburguesa Doble",
              "300 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
              24000, true, "TOP", "assets/images/burger-smash.jpg"),
          new Product("hamburguesa-triple", "hamburguesas", "Hamburguesa Triple",
              "500 gr carne de res, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar y queso americano.",
              28000, true, "¡BOMBA!", "assets/images/burger-smash.jpg"),
          new Product("hamburguesa-philadelfia", "hamburguesas", "Hamburguesa Philadelfia",
              "150 gr carne de res, tocineta ahumada, crunch puerro caramelizado, queso cheddar, queso americano y queso Philadelphia.",
              24000, true, "ESPECIAL", "assets/images/burger-crispy.jpg"),

          new Product("picada-29000", "picadas", "Picada Personal",
              "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa.",
              29000, true, "", "assets/images/dish-box.jpg"),
          new Product("picada-39500", "picadas", "Picada Especial",
              "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa.",
              39500, true, "PARA 2", "assets/images/dish-box.jpg"),
          new Product("picada-45000", "picadas", "Picada Grande",
              "Trozos de pollo, lomo de res, alas de pollo, chorizo premium, butifarra, tocineta ahumada, lechuga fresca, queso americano y salsas de la casa.",
              45000, false, "FAMILIAR", "assets/images/dish-classic.jpg"),
          new Product("picada-109000", "picadas", "Picada Mega Familiar",
              "Nuestra picada más grande para grupo: trozos de pollo, lomo de res, alas, chorizo premium, butifarra, tocineta ahumada, queso americano y salsas.",
              109000, false, "GRUPAL", "assets/images/lifestyle-feast.jpg"),

          new Product("alitas-x3", "alitas", "Alitas x3 + Papas + Gaseosa 250 ml",
              "3 alitas en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
              12500, false, "", "assets/images/dish-wings.jpg"),
          new Product("alitas-x5", "alitas", "Alitas x5 + Papas + Gaseosa 250 ml",
              "5 alitas en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
              16500, true, "", "assets/images/dish-wings.jpg"),
          new Product("alitas-x7", "alitas", "Alitas x7 + Papas + Gaseosa 250 ml",
              "7 alitas en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
              18500, true, "TOP", "assets/images/dish-wings.jpg"),
          new Product("alitas-x10", "alitas", "Alitas x10 + Papas + Gaseosa 250 ml",
              "10 alitas en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
              23800, true, "🔥 HOT", "assets/images/dish-wings.jpg"),
          new Product("solo-alas-x15", "alitas", "Solo Alas x15",
              "15 alitas recién salidas en sabor a elección (BBQ, Miel Mostaza, Picante o Naturales).",
              33000, false, "", "assets/images/dish-wings.jpg"),
          new Product("alitas-x22", "alitas", "Alitas x22 + Papas + Gaseosa 250 ml",
              "22 alitas para compartir en sabores a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
              42500, false, "COMPARTIR", "assets/images/dish-wings.jpg"),
          new Product("alitas-x36", "alitas", "Alitas x36 + Papas + Gaseosa 250 ml",
              "36 alitas combo grupal en sabores a elección (BBQ, Miel Mostaza, Picante o Naturales) + papas + gaseosa 250 ml.",
              69500, false, "COMBO XL", "assets/images/dish-wings.jpg"),

          new Product("papas-limon", "papas", "Porción de Papas — Limón",
              "Papas fritas crujientes con toque de limón.",
              5000, false, "", "assets/images/dish-classic.jpg"),
          new Product("papas-tocineta", "papas", "Porción de Papas — Tocineta",
              "Papas fritas crujientes con trozos de tocineta ahumada.",
              5000, false, "", "assets/images/dish-classic.jpg"),
          new Product("papas-queso", "papas", "Porción de Papas — Queso",
              "Papas fritas crujientes bañadas en queso fundido.",
              5000, false, "", "assets/images/dish-classic.jpg")));
    }
  }
}
