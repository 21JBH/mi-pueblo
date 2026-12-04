# 🍔 Mi Pueblo — Plataforma Web, Carta Digital, POS & OMS

Proyecto full-stack para **Mi Pueblo** compuesto por 3 vistas conectadas en frontend (HTML5, CSS3 Vanilla y JavaScript ES6+) y un backend listo para producción en **Spring Boot 3 (Java 17/21) + MongoDB + JWT + Cloudinary + Docker**.

---

## Estructura del Proyecto

```text
mi-pueblo/
├── frontend/                   # Vistas web conectadas (HTML5 + CSS3 + JS ES6+)
│   ├── index.html              # Vista 1: Landing Page editorial
│   ├── menu.html               # Vista 2: Carta Digital Delivery (Nequi, Llave, GPS y WhatsApp)
│   ├── admin.html              # Vista 3: Panel Administrador (Dashboard, POS, OMS Delivery, Catálogo y Configuración)
│   ├── assets/images/          # Logo de Mi Pueblo y fotografías de hamburguesas/platos
│   ├── css/                    # tokens.css, landing.css, menu.css, admin.css
│   ├── data/config.js          # Datos iniciales de marca, menú y pagos
│   └── js/                     # store.js (sincronización), landing.js, menu.js, admin.js
├── backend/                    # API REST + Tiempo Real (SSE)
│   ├── pom.xml                 # Spring Boot 3.3.5 + Java 17 + MongoDB + Security JWT + Cloudinary
│   ├── Dockerfile              # Multi-stage: compila en Java 17 y ejecuta en Java 21 JRE Alpine
│   ├── docker-compose.yml      # API + MongoDB 7
│   ├── .env.example            # Variables de entorno
│   └── src/main/               # Modelos, repositorios, seguridad JWT, MediaService, OrderService y controladores
├── scripts/
│   └── serve-frontend.js       # Servidor local ligero para el frontend (puerto 4173)
├── package.json                # Metadatos y scripts rápidos del proyecto Mi Pueblo
└── .gitignore
```

---

## Cómo ejecutar en local

### 1. Frontend (Vistas Web)
```bash
node scripts/serve-frontend.js
```
- **Landing Page:** http://localhost:4173/index.html
- **Carta Digital Delivery:** http://localhost:4173/menu.html
- **Panel Admin (POS & OMS):** http://localhost:4173/admin.html

### 2. Backend (Spring Boot + MongoDB)
- **Con Docker Compose:**
  ```bash
  cd backend
  cp .env.example .env
  docker compose up --build
  ```
- **Con Maven local (Java 17):**
  ```bash
  mvn -f backend/pom.xml spring-boot:run
  ```
  Salud del servicio: http://localhost:8080/actuator/health
