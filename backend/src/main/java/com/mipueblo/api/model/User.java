package com.mipueblo.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "users")
public class User {
  @Id
  private String id;

  @Indexed(unique = true)
  private String email;

  private String passwordHash;
  private String role; // ROLE_ADMIN, ROLE_CASHIER
  private String fullName;

  public User() {}

  public User(String email, String passwordHash, String role, String fullName) {
    this.email = email;
    this.passwordHash = passwordHash;
    this.role = role;
    this.fullName = fullName;
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getEmail() { return email; }
  public void setEmail(String email) { this.email = email; }
  public String getPasswordHash() { return passwordHash; }
  public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
  public String getRole() { return role; }
  public void setRole(String role) { this.role = role; }
  public String getFullName() { return fullName; }
  public void setFullName(String fullName) { this.fullName = fullName; }
}
