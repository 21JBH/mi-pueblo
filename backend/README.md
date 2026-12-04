# Backend Mi Pueblo — Spring Boot 3 + MongoDB + JWT + Cloudinary

API REST y flujo OMS en tiempo real (SSE) para las 3 vistas de **Mi Pueblo** (Landing, Carta Digital y Panel Admin POS/OMS).

## Stack
- **Java 17** (compilación Maven) ejecutado en **Java 21 JRE** dentro de Docker (`eclipse-temurin:21-jre-alpine`).
- **Spring Boot 3.3.5** (Web, Validation, Data MongoDB, Security 6 + JWT, Actuator).
- **MongoDB 7** (`users`, `products`, `business_config`, `orders`).
- **Cloudinary SDK** con fallback automático a **Base64** cuando `CLOUDINARY_URL` no está definido.

## Endpoints principales
- `POST /api/auth/login` — Autenticación JWT para el panel Admin.
- `GET /api/public/site` — Configuración pública (marca, Nequi, llave, textos, fotos) + platos disponibles.
- `GET /api/public/orders/pending` — Verifica si el cliente (`X-Client-Token`) tiene una solicitud pendiente.
- `POST /api/public/orders` — Crea pedido Delivery (recalcula precios en servidor y bloquea duplicados si ya existe uno en estado `nuevo`).
- `PUT /api/public/orders/{orderId}` — Actualiza el pedido pendiente mientras siga en estado `nuevo`.
- `GET /api/admin/orders?serviceType=Delivery` — Lista pedidos OMS (requiere Bearer JWT).
- `POST /api/admin/orders/pos` — Registra venta directa de caja POS.
- `PATCH /api/admin/orders/{orderId}/status` — Avanza estado (`nuevo` → `preparando` → `listo` → `entregado` / `cancelado`).
- `GET /api/admin/orders/stream` — Canal SSE en tiempo real para recibir nuevos pedidos en el OMS.
- `GET/POST/DELETE /api/admin/products` — Gestión del catálogo.
- `GET/PUT /api/admin/settings` — Gestión de textos, fotos, Nequi, llave y colores.
- `POST /api/admin/media/upload` — Subida de imágenes a Cloudinary (o fallback Base64).

## Cómo ejecutar

### Opción A: Con Docker Compose (API + MongoDB incluidos)
```bash
cd backend
cp .env.example .env
docker compose up --build
```

### Opción B: Con Maven local (Java 17 + MongoDB local o MongoDB Atlas)
```bash
cd backend
mvn spring-boot:run
```
La API quedará disponible en `http://localhost:8080` y el healthcheck en `http://localhost:8080/actuator/health`.
