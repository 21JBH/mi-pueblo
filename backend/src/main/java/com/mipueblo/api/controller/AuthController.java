package com.mipueblo.api.controller;

import com.mipueblo.api.model.User;
import com.mipueblo.api.repository.UserRepository;
import com.mipueblo.api.security.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  public static final String SESSION_COOKIE = "mp_session";

  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final JwtService jwt;

  public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
    this.users = users;
    this.encoder = encoder;
    this.jwt = jwt;
  }

  public record LoginRequest(String email, String password) {}

  private boolean isHttpsRequest(HttpServletRequest req) {
    return req.isSecure() || "https".equalsIgnoreCase(req.getHeader("X-Forwarded-Proto"));
  }

  @PostMapping("/login")
  public Map<String, Object> login(
      @RequestBody LoginRequest body,
      HttpServletRequest request,
      HttpServletResponse response) {
    if (body == null || body.email() == null || body.password() == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Solicitud inválida");
    }
    User account = users.findByEmail(body.email().trim())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas"));
    if (!encoder.matches(body.password(), account.getPasswordHash())) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas");
    }

    String token = jwt.generateToken(account.getEmail(), account.getRole());
    boolean https = isHttpsRequest(request);

    ResponseCookie cookie = ResponseCookie.from(SESSION_COOKIE, token)
        .httpOnly(true)
        .secure(https)
        .sameSite(https ? "Strict" : "Lax")
        .path("/")
        .maxAge(Duration.ofHours(24))
        .build();
    response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

    // Nunca devolvemos el JWT en el JSON: queda oculto en la Cookie HttpOnly
    return Map.of(
        "email", account.getEmail(),
        "role", account.getRole(),
        "fullName", account.getFullName());
  }

  @GetMapping("/me")
  public Map<String, Object> currentSession(Authentication auth) {
    if (auth == null || !auth.isAuthenticated() || auth.getName() == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión no activa");
    }
    User account = users.findByEmail(auth.getName())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión no válida"));
    return Map.of(
        "email", account.getEmail(),
        "role", account.getRole(),
        "fullName", account.getFullName());
  }

  @PostMapping("/logout")
  public Map<String, String> logout(HttpServletRequest request, HttpServletResponse response) {
    boolean https = isHttpsRequest(request);
    ResponseCookie cleared = ResponseCookie.from(SESSION_COOKIE, "")
        .httpOnly(true)
        .secure(https)
        .sameSite(https ? "Strict" : "Lax")
        .path("/")
        .maxAge(0)
        .build();
    response.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
    return Map.of("status", "logged_out");
  }
}
