package com.mipueblo.api.service;

import com.mipueblo.api.model.Order;
import com.mipueblo.api.model.Product;
import com.mipueblo.api.repository.OrderRepository;
import com.mipueblo.api.repository.ProductRepository;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {
  private static final Map<String, Double> EXTRAS_CATALOG = Map.of(
      "queso", 3.0,
      "huevo", 2.0,
      "salchicha", 3.5,
      "chorizo", 4.0,
      "tocino", 3.5,
      "tender", 4.0);

  private final OrderRepository orderRepo;
  private final ProductRepository productRepo;
  private final OmsStreamService streamService;
  private final AtomicLong seq;

  public OrderService(
      OrderRepository orderRepo,
      ProductRepository productRepo,
      OmsStreamService streamService) {
    this.orderRepo = orderRepo;
    this.productRepo = productRepo;
    this.streamService = streamService;
    this.seq = new AtomicLong(100 + orderRepo.count());
  }

  /**
   * Recalcula el total real en el servidor usando los precios oficiales de MongoDB.
   */
  private double recalculateOrderTotal(Order order) {
    if (order.getItems() == null || order.getItems().isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El pedido no tiene platos.");
    }
    double total = 0.0;
    for (Order.OrderItem item : order.getItems()) {
      int qty = Math.max(1, item.getQty());
      item.setQty(qty);

      double basePrice = item.getUnitPrice();
      if (item.getProductId() != null && !item.getProductId().isBlank()) {
        Product prod = productRepo.findById(item.getProductId())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Producto no encontrado: " + item.getProductId()));
        basePrice = prod.getPrice();
        item.setName(prod.getName());
      }

      double extrasSum = 0.0;
      if (item.getExtras() != null) {
        for (Order.OrderExtra ex : item.getExtras()) {
          double officialExtraPrice = EXTRAS_CATALOG.getOrDefault(ex.getId(), ex.getPrice());
          ex.setPrice(officialExtraPrice);
          extrasSum += officialExtraPrice;
        }
      }
      double finalUnit = basePrice + extrasSum;
      item.setUnitPrice(finalUnit);
      total += finalUnit * qty;
    }
    return Math.round(total * 100.0) / 100.0;
  }

  public Order createPublicDeliveryOrder(Order incoming, String clientToken) {
    if (clientToken != null && !clientToken.isBlank()) {
      Optional<Order> existing = orderRepo.findFirstByClientTokenAndStatus(clientToken, "nuevo");
      if (existing.isPresent()) {
        throw new ResponseStatusException(
            HttpStatus.CONFLICT,
            "Ya tienes una solicitud pendiente (" + existing.get().getId() + "). Actualízala en lugar de crear otra.");
      }
    }

    incoming.setId(String.format("ORD-%04d", seq.incrementAndGet()));
    incoming.setCreatedAt(Instant.now());
    incoming.setSource("Carta Digital");
    incoming.setServiceType("Delivery");
    incoming.setStatus("nuevo");
    incoming.setClientToken(clientToken);
    incoming.setTotal(recalculateOrderTotal(incoming));

    Order saved = orderRepo.save(incoming);
    streamService.broadcast("order_created", saved);
    return saved;
  }

  public Order updatePendingDeliveryOrder(String orderId, Order incoming, String clientToken) {
    Order existing = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));

    if (!"nuevo".equals(existing.getStatus())) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT, "Este pedido ya fue aceptado y no puede modificarse.");
    }
    if (existing.getClientToken() != null && !existing.getClientToken().equals(clientToken)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No autorizado para editar este pedido.");
    }

    existing.setCustomerName(incoming.getCustomerName());
    existing.setCustomerPhone(incoming.getCustomerPhone());
    existing.setTableOrAddress(incoming.getTableOrAddress());
    existing.setGpsUrl(incoming.getGpsUrl());
    existing.setPaymentMethod(incoming.getPaymentMethod());
    existing.setCashReceived(incoming.getCashReceived());
    existing.setNotes(incoming.getNotes());
    existing.setItems(incoming.getItems());
    existing.setTotal(recalculateOrderTotal(existing));
    existing.setUpdatedAt(Instant.now());

    Order saved = orderRepo.save(existing);
    streamService.broadcast("order_updated", saved);
    return saved;
  }

  public Order createPosOrder(Order incoming) {
    incoming.setId(String.format("ORD-%04d", seq.incrementAndGet()));
    incoming.setCreatedAt(Instant.now());
    incoming.setSource("POS Caja");
    if (incoming.getStatus() == null || incoming.getStatus().isBlank()) {
      incoming.setStatus("preparando");
    }
    incoming.setTotal(recalculateOrderTotal(incoming));

    Order saved = orderRepo.save(incoming);
    streamService.broadcast("order_created", saved);
    return saved;
  }

  public Order updateStatus(String orderId, String newStatus) {
    Order existing = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
    existing.setStatus(newStatus);
    existing.setUpdatedAt(Instant.now());
    Order saved = orderRepo.save(existing);
    streamService.broadcast("order_status", saved);
    return saved;
  }
}
