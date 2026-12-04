package com.mipueblo.api.model;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "products")
public class Product {
  @Id
  private String id;

  @Indexed
  @NotBlank
  private String category;

  @NotBlank
  private String name;

  private String description;

  @DecimalMin("0.5")
  private double price;

  private boolean featured;
  private boolean available = true;
  private boolean hasExtras = true;
  private String badge;
  private String image;

  public Product() {}

  public Product(String id, String category, String name, String description, double price,
                 boolean featured, String badge, String image) {
    this.id = id;
    this.category = category;
    this.name = name;
    this.description = description;
    this.price = price;
    this.featured = featured;
    this.badge = badge;
    this.image = image;
    this.available = true;
    this.hasExtras = !"bebidas".equalsIgnoreCase(category);
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public double getPrice() { return price; }
  public void setPrice(double price) { this.price = price; }
  public boolean isFeatured() { return featured; }
  public void setFeatured(boolean featured) { this.featured = featured; }
  public boolean isAvailable() { return available; }
  public void setAvailable(boolean available) { this.available = available; }
  public boolean isHasExtras() { return hasExtras; }
  public void setHasExtras(boolean hasExtras) { this.hasExtras = hasExtras; }
  public String getBadge() { return badge; }
  public void setBadge(String badge) { this.badge = badge; }
  public String getImage() { return image; }
  public void setImage(String image) { this.image = image; }
}
