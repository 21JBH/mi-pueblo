package com.mipueblo.api.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "orders")
public class Order {
  @Id
  private String id; // Código legible ej: ORD-0105

  private Instant createdAt = Instant.now();
  private Instant updatedAt;

  private String source;         // "Carta Digital" | "POS Caja"
  @Indexed
  private String serviceType;    // "Delivery" | "Salón" | "Para llevar"
  private String tableOrAddress;
  private String gpsUrl;
  private String customerName;
  @Indexed
  private String customerPhone;
  @Indexed
  private String clientToken;    // Anti-duplicados por cliente mientras status == "nuevo"

  private String paymentMethod;  // "Transferencia (Nequi / Llave)" | "Efectivo" | "Nequi" | "Llave" | "Cuenta Abierta"
  @Indexed
  private String paymentStatus;  // "abierta" | "pendiente" | "pagado"
  @Indexed
  private String status = "nuevo"; // "nuevo" | "preparando" | "listo" | "entregado" | "cancelado"

  private List<OrderItem> items = new ArrayList<>();
  private Double deliveryFee;
  private double total;
  private double cashReceived;
  private String notes;

  public static class OrderExtra {
    private String id;
    private String name;
    private double price;
    private int qty = 1;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public int getQty() { return qty > 0 ? qty : 1; }
    public void setQty(int qty) { this.qty = qty > 0 ? qty : 1; }
  }

  public static class OrderItem {
    private String productId;
    private String name;
    private String image;
    private double unitPrice;
    private int qty;
    private List<OrderExtra> extras = new ArrayList<>();
    private String notes;

    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
    public double getUnitPrice() { return unitPrice; }
    public void setUnitPrice(double unitPrice) { this.unitPrice = unitPrice; }
    public int getQty() { return qty; }
    public void setQty(int qty) { this.qty = qty; }
    public List<OrderExtra> getExtras() { return extras; }
    public void setExtras(List<OrderExtra> extras) { this.extras = extras; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public Instant getCreatedAt() { return createdAt; }
  public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
  public String getSource() { return source; }
  public void setSource(String source) { this.source = source; }
  public String getServiceType() { return serviceType; }
  public void setServiceType(String serviceType) { this.serviceType = serviceType; }
  public String getTableOrAddress() { return tableOrAddress; }
  public void setTableOrAddress(String tableOrAddress) { this.tableOrAddress = tableOrAddress; }
  public String getGpsUrl() { return gpsUrl; }
  public void setGpsUrl(String gpsUrl) { this.gpsUrl = gpsUrl; }
  public String getCustomerName() { return customerName; }
  public void setCustomerName(String customerName) { this.customerName = customerName; }
  public String getCustomerPhone() { return customerPhone; }
  public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }
  public String getClientToken() { return clientToken; }
  public void setClientToken(String clientToken) { this.clientToken = clientToken; }
  public String getPaymentMethod() { return paymentMethod; }
  public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
  public String getPaymentStatus() { return paymentStatus; }
  public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public List<OrderItem> getItems() { return items; }
  public void setItems(List<OrderItem> items) { this.items = items; }
  public Double getDeliveryFee() { return deliveryFee; }
  public void setDeliveryFee(Double deliveryFee) { this.deliveryFee = deliveryFee; }
  public double getTotal() { return total; }
  public void setTotal(double total) { this.total = total; }
  public double getCashReceived() { return cashReceived; }
  public void setCashReceived(double cashReceived) { this.cashReceived = cashReceived; }
  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }
}
