package com.mipueblo.api.controller;

import com.mipueblo.api.model.User;
import com.mipueblo.api.repository.UserRepository;
import com.mipueblo.api.security.JwtService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final JwtService jwt;

  public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
    this.users = users;
    this.encoder = encoder;
    this.jwt = jwt;
  }

  public record LoginRequest(String email, String password) {}

  @PostMapping("/login")
  public Map<String, Object> login(@RequestBody LoginRequest body) {
    User account = users.findByEmail(body.email())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas"));
    if (!encoder.matches(body.password(), account.getPasswordHash())) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas");
    }
    String token = jwt.generateToken(account.getEmail(), account.getRole());
    return Map.of(
        "token", token,
        "email", account.getEmail(),
        "role", account.getRole(),
        "fullName", account.getFullName());
  }
}
