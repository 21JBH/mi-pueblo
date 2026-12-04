package com.mipueblo.api.config;

import com.mipueblo.api.model.BusinessConfig;
import com.mipueblo.api.model.Product;
import com.mipueblo.api.model.User;
import com.mipueblo.api.repository.BusinessConfigRepository;
import com.mipueblo.api.repository.ProductRepository;
import com.mipueblo.api.repository.UserRepository;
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
    if (userRepo.findByEmail(adminEmail).isEmpty()) {
      userRepo.save(
          new User(adminEmail, passwordEncoder.encode(adminPassword), "ROLE_ADMIN", "Administrador Mi Pueblo"));
    }

    if (configRepo.findById("main").isEmpty()) {
      BusinessConfig cfg = new BusinessConfig();
      cfg.setBrand(Map.of(
          "name", "Mi Pueblo",
          "subtitle", "Street Food",
          "currency", "S/",
          "whatsappNumber", "51999000000",
          "nequiNumber", "300 000 0000",
          "transferKey", "@mipueblo",
          "address", "Av. Principal 123, Tu Ciudad",
          "hours", "Lun a Dom · 5:00 PM – 12:00 AM",
          "logoUrl", "assets/images/logo-mi-pueblo.jpg"));
      cfg.setTheme(Map.of(
          "purpleDeep", "#1c0827",
          "gold", "#ffb800",
          "creamBg", "#fbf6ee"));
      configRepo.save(cfg);
    }

    if (productRepo.count() == 0) {
      productRepo.saveAll(List.of(
          new Product("doble-smash-cheddar", "hamburguesas", "Doble Smash Cheddar & Tocino",
              "Doble carne smash 100% res, doble cheddar fundido, tocino ahumado crocante y papas.",
              26.0, true, "¡BOMBA!", "assets/images/burger-smash.jpg"),
          new Product("crispy-chicken-burger", "hamburguesas", "Crispy Chicken Burger XL",
              "Pechuga extra crocante marinada en buttermilk, cheddar y mayo chipotle + papas.",
              25.0, true, "NUEVA", "assets/images/burger-crispy.jpg"),
          new Product("clasica-mi-pueblo-burger", "hamburguesas", "Clásica Mi Pueblo Burger",
              "Hamburguesa artesanal a la parrilla con cebolla caramelizada, cheddar y papas doradas.",
              22.0, true, "TOP", "assets/images/burger-editorial.jpg"),
          new Product("suprema-clasica", "salchipapas", "Suprema Clásica",
              "Papas fritas crujientes, salchicha frankfurter premium y baño de queso cheddar.",
              28.0, true, "¡BOMBA!", "assets/images/dish-classic.jpg"),
          new Product("street-attack-box", "box", "Street Attack Box",
              "Papas crujientes con salchicha, alitas doradas, tenders de pollo y baño de queso.",
              49.0, true, "PARA 2-3", "assets/images/dish-box.jpg")));
    }
  }
}
