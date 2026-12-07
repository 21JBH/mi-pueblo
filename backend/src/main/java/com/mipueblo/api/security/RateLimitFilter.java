package com.mipueblo.api.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Protección contra fuerza bruta en login y spam de pedidos públicos por IP.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {
  private static class WindowCounter {
    long windowStartMs;
    int count;

    WindowCounter(long now) {
      this.windowStartMs = now;
      this.count = 1;
    }
  }

  private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

  private String resolveClientIp(HttpServletRequest req) {
    String forwarded = req.getHeader("X-Forwarded-For");
    if (forwarded != null && !forwarded.isBlank()) {
      return forwarded.split(",")[0].trim();
    }
    return req.getRemoteAddr();
  }

  private boolean allowRequest(String bucketKey, int maxRequests, long windowMs) {
    long now = System.currentTimeMillis();
    WindowCounter counter = counters.compute(bucketKey, (k, existing) -> {
      if (existing == null || (now - existing.windowStartMs) > windowMs) {
        return new WindowCounter(now);
      }
      existing.count++;
      return existing;
    });
    if (counters.size() > 5000) {
      counters.entrySet().removeIf(e -> (now - e.getValue().windowStartMs) > 300_000L);
    }
    return counter.count <= maxRequests;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    String uri = request.getRequestURI();
    String method = request.getMethod();
    String ip = resolveClientIp(request);

    // Máximo 5 intentos de login por minuto por IP
    if ("/api/auth/login".equals(uri) && "POST".equalsIgnoreCase(method)) {
      if (!allowRequest("login:" + ip, 5, 60_000L)) {
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"error\":\"Demasiados intentos de inicio de sesión. Espera 1 minuto.\"}");
        return;
      }
    }

    // Máximo 10 escrituras de pedidos públicos cada 5 minutos por IP
    if (uri.startsWith("/api/public/orders")
        && ("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method))) {
      if (!allowRequest("orders:" + ip, 10, 300_000L)) {
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"error\":\"Límite de solicitudes alcanzado. Intenta nuevamente en unos minutos.\"}");
        return;
      }
    }

    filterChain.doFilter(request, response);
  }
}
