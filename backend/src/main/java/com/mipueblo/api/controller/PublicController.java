package com.mipueblo.api.controller;

import com.mipueblo.api.model.BusinessConfig;
import com.mipueblo.api.model.Order;
import com.mipueblo.api.repository.BusinessConfigRepository;
import com.mipueblo.api.repository.OrderRepository;
import com.mipueblo.api.repository.ProductRepository;
import com.mipueblo.api.service.OrderService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public")
public class PublicController {
  private final BusinessConfigRepository configRepo;
  private final ProductRepository productRepo;
  private final OrderRepository orderRepo;
  private final OrderService orderService;

  public PublicController(
      BusinessConfigRepository configRepo,
      ProductRepository productRepo,
      OrderRepository orderRepo,
      OrderService orderService) {
    this.configRepo = configRepo;
    this.productRepo = productRepo;
    this.orderRepo = orderRepo;
    this.orderService = orderService;
  }

  @GetMapping("/site")
  public Map<String, Object> getSiteBundle() {
    BusinessConfig cfg = configRepo.findById("main").orElseGet(BusinessConfig::new);
    return Map.of(
        "config", cfg,
        "products", productRepo.findByAvailableTrue());
  }

  @GetMapping("/orders/pending")
  public ResponseEntity<Order> getPendingOrder(
      @RequestHeader(value = "X-Client-Token", required = false) String token) {
    if (token == null || token.isBlank()) {
      return ResponseEntity.noContent().build();
    }
    return orderRepo.findFirstByClientTokenAndStatus(token, "nuevo")
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.noContent().build());
  }

  @PostMapping("/orders")
  public Order createDeliveryOrder(
      @RequestBody Order order,
      @RequestHeader(value = "X-Client-Token", required = false) String token) {
    return orderService.createPublicDeliveryOrder(order, token);
  }

  @PutMapping("/orders/{orderId}")
  public Order updateDeliveryOrder(
      @PathVariable String orderId,
      @RequestBody Order order,
      @RequestHeader(value = "X-Client-Token", required = false) String token) {
    return orderService.updatePendingDeliveryOrder(orderId, order, token);
  }

  /* --- Carta QR para Mesas en el Local (Cuenta Abierta) --- */
  @GetMapping("/table-orders")
  public ResponseEntity<Order> getOpenTableOrder(@RequestParam("table") String table) {
    return orderService.getOpenTableOrder(table)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.noContent().build());
  }

  @PostMapping("/table-orders")
  public Order submitTableOrder(@RequestBody Order order) {
    return orderService.submitTableQrOrder(order);
  }
}
