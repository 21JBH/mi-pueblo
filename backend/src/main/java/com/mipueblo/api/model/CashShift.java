package com.mipueblo.api.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "cash_shifts")
public class CashShift {
  @Id
  private String id;

  @Indexed
  private String status = "abierta"; // "abierta" | "cerrada"

  private Instant openedAt = Instant.now();
  private Instant closedAt;

  private String openedBy;
  private String closedBy;

  private double openingCash;
  private double cashSales;
  private double transferSales;
  private double deliverySales;
  private int ordersCount;

  private List<Expense> expenses = new ArrayList<>();
  private double totalExpenses;

  private double expectedCash;
  private double countedCash;
  private double difference;
  private String notes;

  public static class Expense {
    private String id;
    private String concept;
    private double amount;
    private String recordedBy;
    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getConcept() { return concept; }
    public void setConcept(String concept) { this.concept = concept; }
    public double getAmount() { return amount; }
    public void setAmount(double amount) { this.amount = amount; }
    public String getRecordedBy() { return recordedBy; }
    public void setRecordedBy(String recordedBy) { this.recordedBy = recordedBy; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public Instant getOpenedAt() { return openedAt; }
  public void setOpenedAt(Instant openedAt) { this.openedAt = openedAt; }
  public Instant getClosedAt() { return closedAt; }
  public void setClosedAt(Instant closedAt) { this.closedAt = closedAt; }
  public String getOpenedBy() { return openedBy; }
  public void setOpenedBy(String openedBy) { this.openedBy = openedBy; }
  public String getClosedBy() { return closedBy; }
  public void setClosedBy(String closedBy) { this.closedBy = closedBy; }
  public double getOpeningCash() { return openingCash; }
  public void setOpeningCash(double openingCash) { this.openingCash = openingCash; }
  public double getCashSales() { return cashSales; }
  public void setCashSales(double cashSales) { this.cashSales = cashSales; }
  public double getTransferSales() { return transferSales; }
  public void setTransferSales(double transferSales) { this.transferSales = transferSales; }
  public double getDeliverySales() { return deliverySales; }
  public void setDeliverySales(double deliverySales) { this.deliverySales = deliverySales; }
  public int getOrdersCount() { return ordersCount; }
  public void setOrdersCount(int ordersCount) { this.ordersCount = ordersCount; }
  public List<Expense> getExpenses() { return expenses; }
  public void setExpenses(List<Expense> expenses) { this.expenses = expenses; }
  public double getTotalExpenses() { return totalExpenses; }
  public void setTotalExpenses(double totalExpenses) { this.totalExpenses = totalExpenses; }
  public double getExpectedCash() { return expectedCash; }
  public void setExpectedCash(double expectedCash) { this.expectedCash = expectedCash; }
  public double getCountedCash() { return countedCash; }
  public void setCountedCash(double countedCash) { this.countedCash = countedCash; }
  public double getDifference() { return difference; }
  public void setDifference(double difference) { this.difference = difference; }
  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }
}
