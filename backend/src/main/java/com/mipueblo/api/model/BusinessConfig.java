package com.mipueblo.api.model;

import java.util.HashMap;
import java.util.Map;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "business_config")
public class BusinessConfig {
  @Id
  private String id = "main";

  private Map<String, Object> brand = new HashMap<>();
  private Map<String, String> texts = new HashMap<>();
  private Map<String, String> photos = new HashMap<>();
  private Map<String, String> theme = new HashMap<>();

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public Map<String, Object> getBrand() { return brand; }
  public void setBrand(Map<String, Object> brand) { this.brand = brand; }
  public Map<String, String> getTexts() { return texts; }
  public void setTexts(Map<String, String> texts) { this.texts = texts; }
  public Map<String, String> getPhotos() { return photos; }
  public void setPhotos(Map<String, String> photos) { this.photos = photos; }
  public Map<String, String> getTheme() { return theme; }
  public void setTheme(Map<String, String> theme) { this.theme = theme; }
}
