# ==============================================================================
# Dockerfile de Producción para Render (Frontend + Backend Spring Boot en 1 servicio)
# Etapa 1: Compila Spring Boot con Maven + Java 17 e incrusta frontend/ en static/
# Etapa 2: Ejecuta liviano en Java 21 JRE Alpine
# ==============================================================================
FROM maven:3.9.9-eclipse-temurin-17-alpine AS build
WORKDIR /app

COPY backend/pom.xml ./pom.xml
RUN mvn -B -q dependency:go-offline

COPY backend/src ./src
COPY frontend/ ./src/main/resources/static/

RUN mvn -B -q clean package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=build /app/target/mipueblo-api-*.jar app.jar
USER appuser

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD wget -qO- http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
