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
            "purpleDeep", "#000000",
            "gold", "#3b00ff",
            "creamBg", "#f7f3eb"));
      }
      configRepo.save(cfg);
    }

    // Migrar / sembrar el menú oficial completo de Mi Pueblo (69 productos en 6 categorías)
    if (productRepo.findById("hamb-la-matrona-ind").isEmpty()) {
      productRepo.deleteAll();

      productRepo.saveAll(List.of(
          /* ==================== 1. ENTRADAS ==================== */
          new Product("entrada-deditos-queso", "entradas", "Deditos de Queso (x8)",
              "X8 unidades de deditos de queso crujientes + mermelada.",
              10000, false, "", "assets/images/dish-classic.jpg"),
          new Product("entrada-conchitas-papa", "entradas", "Conchitas de Papa (x6)",
              "X6 unidades + queso + tocineta + suero.",
              12000, true, "", "assets/images/dish-classic.jpg"),
          new Product("entrada-tortillas-mi-pueblo", "entradas", "Tortillas Mi Pueblo (x6)",
              "X6 unidades + pico de gallo + guacamole.",
              15000, true, "", "assets/images/dish-box.jpg"),

          /* ==================== 2. HAMBURGUESAS ==================== */
          new Product("hamb-la-matrona-ind", "hamburguesas", "La Matrona (Individual)",
              "150 gr carne de res artesanal, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano y pepinillos.",
              21000, true, "", "assets/images/burger-editorial.jpg"),
          new Product("hamb-la-matrona-combo", "hamburguesas", "La Matrona (Combo)",
              "150 gr carne de res artesanal, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano, pepinillos + papas + Coca-Cola 250 ml.",
              26000, true, "COMBO", "assets/images/burger-editorial.jpg"),
          new Product("hamb-la-patrona-ind", "hamburguesas", "La Patrona (Individual)",
              "300 gr carne de res artesanal, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano y pepinillos.",
              27000, true, "TOP", "assets/images/burger-smash.jpg"),
          new Product("hamb-la-patrona-combo", "hamburguesas", "La Patrona (Combo)",
              "300 gr carne de res artesanal, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano, pepinillos + papas + Coca-Cola 250 ml.",
              32000, true, "COMBO", "assets/images/burger-smash.jpg"),
          new Product("hamb-la-gran-plaza-ind", "hamburguesas", "La Gran Plaza (Individual)",
              "500 gr carne de res artesanal, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano y pepinillos.",
              33000, true, "¡BOMBA!", "assets/images/burger-smash.jpg"),
          new Product("hamb-la-gran-plaza-combo", "hamburguesas", "La Gran Plaza (Combo)",
              "500 gr carne de res artesanal, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano, pepinillos + papas + Coca-Cola 250 ml.",
              39000, true, "COMBO XL", "assets/images/burger-smash.jpg"),
          new Product("hamb-calle-real-ind", "hamburguesas", "Calle Real (Individual)",
              "150 gr carne de res artesanal, queso philadelphia, puerro caramelizado, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano y pepinillos.",
              26000, true, "ESPECIAL", "assets/images/burger-crispy.jpg"),
          new Product("hamb-calle-real-combo", "hamburguesas", "Calle Real (Combo)",
              "150 gr carne de res artesanal, queso philadelphia, puerro caramelizado, tocineta ahumada, tomate, lechuga hidropónica, queso cheddar, queso americano, pepinillos + papas + Coca-Cola 250 ml.",
              30000, true, "COMBO", "assets/images/burger-crispy.jpg"),

          /* ==================== 3. PERROS ==================== */
          new Product("perro-sencillo-ind", "perros", "Perro Sencillo (Individual)",
              "Salchicha premium, cebolla, lechuga, queso, ripio de papa o de plátano, salsa rosada y salsa de piña.",
              18000, false, "", "assets/images/dish-perro.jpg"),
          new Product("perro-sencillo-combo", "perros", "Perro Sencillo (Combo)",
              "Salchicha premium, cebolla, lechuga, queso, ripio de papa o de plátano, salsa rosada, salsa de piña + papas + Coca-Cola 250 ml.",
              21500, false, "COMBO", "assets/images/dish-perro.jpg"),
          new Product("perro-hawaiano-ind", "perros", "Perro Hawaiano (Individual)",
              "Salchicha, salsa tártara, cebolla, lechuga, salsa rosada, queso americano, ripio de plátano o papa, jamón de cerdo y reducción de piña caramelizada.",
              20500, false, "", "assets/images/dish-perro.jpg"),
          new Product("perro-hawaiano-combo", "perros", "Perro Hawaiano (Combo)",
              "Salchicha, salsa tártara, cebolla, lechuga, salsa rosada, queso americano, ripio de plátano o papa, jamón de cerdo, reducción de piña caramelizada + papas + Coca-Cola 250 ml.",
              23500, false, "COMBO", "assets/images/dish-perro.jpg"),
          new Product("perro-chorizo-butifarra-ind", "perros", "Perro Chorizo y Butifarra (Individual)",
              "Salchicha premium, chorizo y butifarra, lechuga, queso americano, tocineta, ripio de papa o plátano, salsa de piña y salsa tártara.",
              22000, true, "", "assets/images/dish-perro.jpg"),
          new Product("perro-chorizo-butifarra-combo", "perros", "Perro Chorizo y Butifarra (Combo)",
              "Salchicha premium, chorizo y butifarra, lechuga, queso americano, tocineta, ripio de papa o plátano, salsa de piña, salsa tártara + papas + Coca-Cola 250 ml.",
              25000, false, "COMBO", "assets/images/dish-perro.jpg"),
          new Product("perro-mi-pueblo-ind", "perros", "Perro Mi Pueblo (Individual)",
              "Salchicha premium, salsa de la casa, cebolla, lechuga, salsa de piña, queso americano, tocineta y salsa tártara.",
              21900, true, "CASA", "assets/images/dish-perro.jpg"),
          new Product("perro-mi-pueblo-combo", "perros", "Perro Mi Pueblo (Combo)",
              "Salchicha premium, salsa de la casa, cebolla, lechuga, salsa de piña, queso americano, tocineta, salsa tártara + papas + Coca-Cola 250 ml.",
              24000, false, "COMBO", "assets/images/dish-perro.jpg"),
          new Product("perro-lomo-cerdo-ind", "perros", "Perro Lomo y Cerdo (Individual)",
              "Salchicha premium, lomo y cerdo, lechuga, queso americano, tocineta, ripio de papa o plátano, salsa de piña y salsa tártara.",
              23000, true, "TOP", "assets/images/dish-perro.jpg"),
          new Product("perro-lomo-cerdo-combo", "perros", "Perro Lomo y Cerdo (Combo)",
              "Salchicha premium, lomo y cerdo, lechuga, queso americano, tocineta, ripio de papa o plátano, salsa de piña, salsa tártara + papas + Coca-Cola 250 ml.",
              25500, false, "COMBO", "assets/images/dish-perro.jpg"),
          new Product("perra-ind", "perros", "Perra (Individual)",
              "Salchicha premium, salsa de la casa, cebolla, lechuga, salsa de piña, queso americano, tocineta y salsa tártara.",
              19500, false, "", "assets/images/dish-perro.jpg"),
          new Product("perra-combo", "perros", "Perra (Combo)",
              "Salchicha premium, salsa de la casa, cebolla, lechuga, salsa de piña, queso americano, tocineta, salsa tártara + papas + Coca-Cola 250 ml.",
              23000, false, "COMBO", "assets/images/dish-perro.jpg"),

          /* ==================== 4. PICADAS ==================== */
          new Product("picada-lomo-chorizo-ind", "picadas", "Picada Lomo y Chorizo (Individual)",
              "Lomo, chorizo, ripio de plátano, lechuga, tocineta, salsa de la casa y queso americano.",
              22000, true, "", "assets/images/dish-box.jpg"),
          new Product("picada-lomo-chorizo-2", "picadas", "Picada Lomo y Chorizo (Para 2)",
              "Para 2 personas. Lomo, chorizo, ripio de plátano, lechuga, tocineta, salsa de la casa y queso americano.",
              32000, false, "PARA 2", "assets/images/dish-box.jpg"),
          new Product("picada-lomo-pechuga-ind", "picadas", "Picada Lomo y Pechuga (Individual)",
              "Lomo, pechuga, queso americano, ripio de plátano, lechuga, tocineta y salsa de la casa.",
              21500, false, "", "assets/images/dish-box.jpg"),
          new Product("picada-lomo-pechuga-2", "picadas", "Picada Lomo y Pechuga (Para 2)",
              "Para 2 personas. Lomo, pechuga, queso americano, ripio de plátano, lechuga, tocineta y salsa de la casa.",
              33000, false, "PARA 2", "assets/images/dish-box.jpg"),
          new Product("picada-pechuga-butifarra-ind", "picadas", "Picada Pechuga y Butifarra (Individual)",
              "Pechuga, butifarra, queso americano, ripio de plátano, lechuga, tocineta y salsa de la casa.",
              23000, false, "", "assets/images/dish-box.jpg"),
          new Product("picada-pechuga-butifarra-2", "picadas", "Picada Pechuga y Butifarra (Para 2)",
              "Para 2 personas. Pechuga, butifarra, queso americano, ripio de plátano, lechuga, tocineta y salsa de la casa.",
              32500, false, "PARA 2", "assets/images/dish-box.jpg"),
          new Product("picada-costilla-bbq-ind", "picadas", "Picada Costilla BBQ (Individual)",
              "Costilla BBQ, queso americano, ripio de plátano, lechuga, tocineta y salsa de la casa.",
              24500, true, "BBQ", "assets/images/dish-box.jpg"),
          new Product("picada-costilla-bbq-2", "picadas", "Picada Costilla BBQ (Para 2)",
              "Para 2 personas. Costilla BBQ, queso americano, ripio de plátano, lechuga, tocineta y salsa de la casa.",
              33500, false, "PARA 2", "assets/images/dish-box.jpg"),
          new Product("picada-mix-ind", "picadas", "Picada Mix (Individual)",
              "Lomo, chorizo, butifarra, pechuga, alas, ripio de plátano, queso americano, tocineta, lechuga y salsa de la casa.",
              24000, true, "MIX", "assets/images/dish-box.jpg"),
          new Product("picada-mix-2", "picadas", "Picada Mix (Para 2)",
              "Para 2 personas. Lomo, chorizo, butifarra, pechuga, alas, ripio de plátano, queso americano, tocineta, lechuga y salsa de la casa.",
              34000, true, "PARA 2", "assets/images/dish-box.jpg"),
          new Product("picada-familiar-3", "picadas", "Picada Familiar Con Todo (Para 3)",
              "Para 3 personas. Chorizo, butifarra, tocineta, lomo de cerdo, pechuga, queso americano, ripio de plátano, alitas de pollo y salsas de la casa.",
              45000, true, "FAMILIAR", "assets/images/lifestyle-feast.jpg"),
          new Product("picada-familiar-4", "picadas", "Picada Familiar Con Todo (Para 4)",
              "Para 4 personas. Chorizo, butifarra, tocineta, lomo de cerdo, pechuga, queso americano, ripio de plátano, alitas de pollo y salsas de la casa.",
              52000, true, "FAMILIAR x4", "assets/images/lifestyle-feast.jpg"),

          /* ==================== 5. ALITAS ==================== */
          new Product("alitas-solo-x15", "alitas", "x15 Solo Alas",
              "15 alitas en el sabor que prefieras: BBQ, miel mostaza, picante, agridulce, agridulce picante o natural.",
              35000, true, "", "assets/images/dish-wings.jpg"),
          new Product("alitas-x3", "alitas", "x3 Alitas + Papas + Gaseosa 250 ml",
              "3 alitas + papas + gaseosa 250 ml. Sabores: BBQ, miel mostaza, picante, agridulce, agridulce picante o natural.",
              14500, false, "", "assets/images/dish-wings.jpg"),
          new Product("alitas-x5", "alitas", "x5 Alitas + Papas + Gaseosa 250 ml",
              "5 alitas + papas + gaseosa 250 ml. Sabores: BBQ, miel mostaza, picante, agridulce, agridulce picante o natural.",
              18500, true, "", "assets/images/dish-wings.jpg"),
          new Product("alitas-x7", "alitas", "x7 Alitas + Papas + Gaseosa 250 ml",
              "7 alitas + papas + gaseosa 250 ml. Sabores: BBQ, miel mostaza, picante, agridulce, agridulce picante o natural.",
              20500, true, "TOP", "assets/images/dish-wings.jpg"),
          new Product("alitas-x10", "alitas", "x10 Alitas + Papas + Gaseosa 250 ml",
              "10 alitas + papas + gaseosa 250 ml. Sabores: BBQ, miel mostaza, picante, agridulce, agridulce picante o natural.",
              25800, true, "🔥 HOT", "assets/images/dish-wings.jpg"),
          new Product("alitas-x22", "alitas", "x22 Alitas + Papas + Gaseosa 250 ml",
              "22 alitas para compartir + papas + gaseosa 250 ml. Sabores: BBQ, miel mostaza, picante, agridulce, agridulce picante o natural.",
              44500, false, "COMPARTIR", "assets/images/dish-wings.jpg"),
          new Product("alitas-x36", "alitas", "x36 Alitas + Papas + Gaseosa 250 ml",
              "36 alitas combo grupal + papas + gaseosa 250 ml. Sabores: BBQ, miel mostaza, picante, agridulce, agridulce picante o natural.",
              71500, false, "COMBO XL", "assets/images/dish-wings.jpg"),

          /* ==================== 6. BEBIDAS ==================== */
          new Product("beb-cocacola-400", "bebidas", "Coca-Cola 400 ml",
              "Gaseosa Coca-Cola personal bien fría (400 ml).",
              4500, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-sprite-400", "bebidas", "Sprite 400 ml",
              "Gaseosa Sprite lima-limón bien fría (400 ml).",
              4000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-quatro-400", "bebidas", "Quatro 400 ml",
              "Gaseosa Quatro toronja bien fría (400 ml).",
              4000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-kolaroman-400", "bebidas", "Kola Román 400 ml",
              "Gaseosa Kola Román tradicional bien fría (400 ml).",
              4000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-agua-600", "bebidas", "Agua 600 ml",
              "Botella de agua sin gas fría (600 ml).",
              3000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-agua-gas", "bebidas", "Agua con Gas",
              "Agua mineral con gas bien fría.",
              3500, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-agua-saborizada", "bebidas", "Agua Saborizada",
              "Agua saborizada refrescante.",
              3500, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-agua-saborizada-mini", "bebidas", "Agua Saborizada Mini",
              "Presentación mini refrescante.",
              2000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-jugo-hit", "bebidas", "Jugo Hit",
              "Jugo Hit de frutas bien frío.",
              4500, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-jugo-del-valle", "bebidas", "Jugo Del Valle",
              "Jugo Del Valle bien frío.",
              5000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-cocacola-mini", "bebidas", "Coca-Cola Mini",
              "Gaseosa Coca-Cola presentación mini fría.",
              2500, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-cocacola-15l", "bebidas", "Coca-Cola 1.5 L",
              "Gaseosa Coca-Cola familiar 1.5 litros.",
              9000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-quatro-15l", "bebidas", "Quatro 1.5 L",
              "Gaseosa Quatro familiar 1.5 litros.",
              8000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-sprite-15l", "bebidas", "Sprite 1.5 L",
              "Gaseosa Sprite familiar 1.5 litros.",
              8000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-kolaroman-15l", "bebidas", "Kola Román 1.5 L",
              "Gaseosa Kola Román familiar 1.5 litros.",
              8000, false, "", "assets/images/drinks-gaseosas.jpg"),
          new Product("beb-del-valle-15l", "bebidas", "Del Valle 1.5 L",
              "Jugo Del Valle familiar 1.5 litros.",
              7000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-granizado-peq", "bebidas", "Granizado Personal",
              "Granizado frutal refrescante (tamaño personal).",
              6000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-granizado-gde", "bebidas", "Granizado Grande",
              "Granizado frutal refrescante (tamaño grande).",
              9000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-soda-fresa", "bebidas", "Soda Saborizada Fresa",
              "Soda artesanal saborizada con fresa natural.",
              10000, true, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-cerveza-fresa", "bebidas", "Cerveza Saborizada Fresa",
              "Cerveza michelada/saborizada con fresa.",
              12000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-soda-mora", "bebidas", "Soda Saborizada Mora",
              "Soda artesanal saborizada con mora.",
              11000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-cerveza-mora", "bebidas", "Cerveza Saborizada Mora",
              "Cerveza saborizada con mora.",
              13000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-soda-mango", "bebidas", "Soda Saborizada Mango",
              "Soda artesanal saborizada con mango.",
              9000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-cerveza-mango", "bebidas", "Cerveza Saborizada Mango",
              "Cerveza saborizada con mango.",
              11000, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-soda-maracuya", "bebidas", "Soda Saborizada Maracuyá",
              "Soda artesanal saborizada con maracuyá.",
              11500, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-cerveza-maracuya", "bebidas", "Cerveza Saborizada Maracuyá",
              "Cerveza saborizada con maracuyá.",
              13500, false, "", "assets/images/drinks-granizados.jpg"),
          new Product("beb-cerveza", "bebidas", "Cerveza",
              "Cerveza tradicional bien fría.",
              4000, false, "", "assets/images/drinks-gaseosas.jpg")));
    }
  }
}
