package com.mipueblo.api.service;

import com.mipueblo.api.model.Order;
import com.mipueblo.api.model.Product;
import com.mipueblo.api.repository.OrderRepository;
import com.mipueblo.api.repository.ProductRepository;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {
  private static final int MAX_ITEMS_PER_ORDER = 30;
  private static final int MAX_QTY_PER_ITEM = 20;
  private static final double DELIVERY_FEE = 3000.0;
  private static final Set<String> VALID_STATUSES =
      Set.of("nuevo", "preparando", "listo", "entregado", "cancelado");

  private static final Map<String, Double> EXTRAS_CATALOG = Map.of(
      "alita_und", 2500.0,
      "queso_cheddar", 2000.0,
      "queso_americano", 2000.0,
      "tocineta", 2000.0,
      "jalapeno", 2000.0);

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

  private String trimMax(String val, int maxLen) {
    if (val == null) return "";
    String clean = val.trim();
    return clean.length() > maxLen ? clean.substring(0, maxLen) : clean;
  }

  /**
   * Validación espejo en servidor de los datos ingresados por clientes en Delivery.
   */
  private void validateCustomerFields(Order order) {
    String name = trimMax(order.getCustomerName(), 100);
    if (name.length() < 3) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre del cliente es obligatorio (mínimo 3 caracteres).");
    }
    order.setCustomerName(name);

    String rawPhone = order.getCustomerPhone() != null ? order.getCustomerPhone() : "";
    String phoneDigits = rawPhone.replaceAll("\\D", "");
    if (phoneDigits.length() != 10) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Número de celular inválido (debe tener exactamente 10 dígitos).");
    }
    order.setCustomerPhone(phoneDigits);

    boolean isPickup = "Para llevar".equalsIgnoreCase(order.getServiceType());
    String address = trimMax(order.getTableOrAddress(), 250);
    if (isPickup) {
      order.setTableOrAddress(address.isBlank() ? "Paso a recoger al punto" : address);
    } else {
      if (address.length() < 6) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La dirección exacta de entrega es obligatoria.");
      }
      order.setTableOrAddress(address);
    }
    order.setNotes(trimMax(order.getNotes(), 250));
    order.setGpsUrl(isPickup ? "" : trimMax(order.getGpsUrl(), 250));
  }

  /**
   * Recalcula el total real en el servidor usando los precios oficiales de MongoDB y topes de cantidad.
   */
  private double recalculateOrderTotal(Order order) {
    if (order.getItems() == null || order.getItems().isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El pedido no tiene platos.");
    }
    if (order.getItems().size() > MAX_ITEMS_PER_ORDER) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Máximo " + MAX_ITEMS_PER_ORDER + " platos distintos por pedido.");
    }

    double total = 0.0;
    for (Order.OrderItem item : order.getItems()) {
      if (item.getQty() < 1 || item.getQty() > MAX_QTY_PER_ITEM) {
        throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST, "La cantidad por plato debe estar entre 1 y " + MAX_QTY_PER_ITEM + ".");
      }
      item.setNotes(trimMax(item.getNotes(), 200));

      double basePrice = item.getUnitPrice();
      if (item.getProductId() != null && !item.getProductId().isBlank()) {
        Product prod = productRepo.findById(item.getProductId())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Producto no encontrado: " + item.getProductId()));
        if (!prod.isAvailable()) {
          throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Producto agotado: " + prod.getName());
        }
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
      total += finalUnit * item.getQty();
    }
    if ("Delivery".equalsIgnoreCase(order.getServiceType())) {
      total += DELIVERY_FEE;
    }
    double rounded = Math.round(total * 100.0) / 100.0;

    if ("Efectivo".equalsIgnoreCase(order.getPaymentMethod())
        && order.getCashReceived() > 0
        && order.getCashReceived() < rounded) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "El monto en efectivo debe ser igual o mayor al total del pedido.");
    }
    return rounded;
  }

  public Order createPublicDeliveryOrder(Order incoming, String clientToken) {
    validateCustomerFields(incoming);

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
    if (!"Para llevar".equalsIgnoreCase(incoming.getServiceType())) {
      incoming.setServiceType("Delivery");
    }
    incoming.setStatus("nuevo");
    incoming.setClientToken(clientToken);
    incoming.setTotal(recalculateOrderTotal(incoming));

    Order saved = orderRepo.save(incoming);
    streamService.broadcast("order_created", saved);
    return saved;
  }

  public Order updatePendingDeliveryOrder(String orderId, Order incoming, String clientToken) {
    validateCustomerFields(incoming);

    Order existing = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));

    if (!"nuevo".equals(existing.getStatus())) {
      throw new ResponseStatusException(
          HttpStatus.CONFLICT, "Este pedido ya fue aceptado y no puede modificarse.");
    }
    if (existing.getClientToken() != null && !existing.getClientToken().equals(clientToken)) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No autorizado para editar este pedido.");
    }

    existing.setServiceType(
        "Para llevar".equalsIgnoreCase(incoming.getServiceType()) ? "Para llevar" : "Delivery");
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
    if (incoming.getStatus() == null || !VALID_STATUSES.contains(incoming.getStatus())) {
      incoming.setStatus("preparando");
    }
    incoming.setTotal(recalculateOrderTotal(incoming));

    Order saved = orderRepo.save(incoming);
    streamService.broadcast("order_created", saved);
    return saved;
  }

  public Order updateStatus(String orderId, String newStatus) {
    if (newStatus == null || !VALID_STATUSES.contains(newStatus)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado de pedido no permitido: " + newStatus);
    }
    Order existing = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
    existing.setStatus(newStatus);
    existing.setUpdatedAt(Instant.now());
    Order saved = orderRepo.save(existing);
    streamService.broadcast("order_status", saved);
    return saved;
  }
}
