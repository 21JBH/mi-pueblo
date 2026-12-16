package com.mipueblo.api.controller;

import com.mipueblo.api.model.BusinessConfig;
import com.mipueblo.api.model.Order;
import com.mipueblo.api.model.Product;
import com.mipueblo.api.repository.BusinessConfigRepository;
import com.mipueblo.api.repository.OrderRepository;
import com.mipueblo.api.repository.ProductRepository;
import com.mipueblo.api.service.MediaService;
import com.mipueblo.api.service.OmsStreamService;
import com.mipueblo.api.service.OrderService;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
  private final ProductRepository productRepo;
  private final OrderRepository orderRepo;
  private final BusinessConfigRepository configRepo;
  private final OrderService orderService;
  private final MediaService mediaService;
  private final OmsStreamService streamService;

  public AdminController(
      ProductRepository productRepo,
      OrderRepository orderRepo,
      BusinessConfigRepository configRepo,
      OrderService orderService,
      MediaService mediaService,
      OmsStreamService streamService) {
    this.productRepo = productRepo;
    this.orderRepo = orderRepo;
    this.configRepo = configRepo;
    this.orderService = orderService;
    this.mediaService = mediaService;
    this.streamService = streamService;
  }

  /* --- OMS & POS Orders --- */
  @GetMapping("/orders")
  public List<Order> listOrders(@RequestParam(required = false) String serviceType) {
    if (serviceType != null && !serviceType.isBlank()) {
      return orderRepo.findByServiceTypeOrderByCreatedAtDesc(serviceType);
    }
    return orderRepo.findAllByOrderByCreatedAtDesc();
  }

  @PostMapping("/orders/pos")
  public Order createPosSale(@RequestBody Order order) {
    return orderService.createPosOrder(order);
  }

  public record StatusPatch(String status) {}

  @PatchMapping("/orders/{orderId}/status")
  public Order patchOrderStatus(@PathVariable String orderId, @RequestBody StatusPatch patch) {
    return orderService.updateStatus(orderId, patch.status());
  }

  public record PayOrderRequest(
      String paymentMethod,
      double cashReceived,
      List<Order.OrderItem> items) {}

  @PostMapping("/orders/{orderId}/pay")
  public Order payOpenTableOrder(
      @PathVariable String orderId, @RequestBody PayOrderRequest req) {
    return orderService.payAndCloseOrder(
        orderId, req.paymentMethod(), req.cashReceived(), req.items());
  }

  @PostMapping("/table-orders")
  public Order submitAdminTableOrder(@RequestBody Order order) {
    return orderService.submitAdminTableOrder(order);
  }

  public record UpdateItemsRequest(List<Order.OrderItem> items) {}

  @PutMapping("/orders/{orderId}/items")
  public Order updateOpenTableItems(
      @PathVariable String orderId, @RequestBody UpdateItemsRequest req) {
    return orderService.updateOpenTableItems(orderId, req.items());
  }

  @GetMapping(value = "/orders/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public SseEmitter streamOrders() {
    return streamService.subscribe();
  }

  /* --- Catalog Products --- */
  @GetMapping("/products")
  public List<Product> listAllProducts() {
    return productRepo.findAll();
  }

  @PostMapping("/products")
  @PreAuthorize("hasRole('ADMIN')")
  public Product saveProduct(@Valid @RequestBody Product product) {
    return productRepo.save(product);
  }

  @DeleteMapping("/products/{id}")
  @PreAuthorize("hasRole('ADMIN')")
  public Map<String, String> removeProduct(@PathVariable String id) {
    productRepo.deleteById(id);
    return Map.of("deleted", id);
  }

  public record AvailabilityPatch(boolean available) {}

  @PatchMapping("/products/{id}/availability")
  public Product toggleAvailability(@PathVariable String id, @RequestBody AvailabilityPatch patch) {
    Product p = productRepo.findById(id)
        .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
            org.springframework.http.HttpStatus.NOT_FOUND, "Producto no encontrado"));
    p.setAvailable(patch.available());
    return productRepo.save(p);
  }

  @PatchMapping("/products/category/{category}/availability")
  public List<Product> toggleCategoryAvailability(
      @PathVariable String category, @RequestBody AvailabilityPatch patch) {
    List<Product> matches = productRepo.findAll().stream()
        .filter(p -> category.equalsIgnoreCase(p.getCategory()))
        .peek(p -> p.setAvailable(patch.available()))
        .toList();
    return productRepo.saveAll(matches);
  }

  /* --- Business & Site Settings --- */
  @GetMapping("/settings")
  public BusinessConfig readSettings() {
    return configRepo.findById("main").orElseGet(BusinessConfig::new);
  }

  @PutMapping("/settings")
  @PreAuthorize("hasRole('ADMIN')")
  public BusinessConfig writeSettings(@RequestBody BusinessConfig incoming) {
    incoming.setId("main");
    return configRepo.save(incoming);
  }

  /* --- Multimedia Upload (Cloudinary + Base64 fallback) --- */
  @PostMapping(value = "/media/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @PreAuthorize("hasRole('ADMIN')")
  public Map<String, String> uploadMedia(
      @RequestParam("file") MultipartFile file,
      @RequestParam(defaultValue = "general") String folder) throws IOException {
    return mediaService.uploadImage(file, folder);
  }
}
