package com.mipueblo.api.service;

import com.mipueblo.api.model.BusinessConfig;
import com.mipueblo.api.model.Order;
import com.mipueblo.api.model.Product;
import com.mipueblo.api.repository.BusinessConfigRepository;
import com.mipueblo.api.repository.OrderRepository;
import com.mipueblo.api.repository.ProductRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {
  private static final int MAX_ITEMS_PER_ORDER = 30;
  private static final int MAX_QTY_PER_ITEM = 20;
  private static final double DEFAULT_DELIVERY_FEE = 3000.0;
  private static final Set<String> VALID_STATUSES =
      Set.of("nuevo", "preparando", "listo", "entregado", "cancelado");

  private static final Map<String, Double> EXTRAS_CATALOG = Map.of(
      "alita_und", 2500.0,
      "queso_americano", 2500.0,
      "tocineta", 2000.0,
      "chorizo", 5000.0,
      "butifarra", 5000.0,
      "pechuga", 5000.0,
      "papitas", 5000.0);

  private final OrderRepository orderRepo;
  private final ProductRepository productRepo;
  private final BusinessConfigRepository configRepo;
  private final OmsStreamService streamService;
  private final AtomicLong seq;

  private static final Pattern ORD_ID_PATTERN = Pattern.compile("^ORD-(\\d+)$");

  public OrderService(
      OrderRepository orderRepo,
      ProductRepository productRepo,
      BusinessConfigRepository configRepo,
      OmsStreamService streamService) {
    this.orderRepo = orderRepo;
    this.productRepo = productRepo;
    this.configRepo = configRepo;
    this.streamService = streamService;
    long maxNumericId = 0;
    for (Order o : orderRepo.findAll()) {
      if (o.getId() != null) {
        Matcher m = ORD_ID_PATTERN.matcher(o.getId().trim());
        if (m.matches()) {
          try {
            long val = Long.parseLong(m.group(1));
            if (val > maxNumericId) maxNumericId = val;
          } catch (NumberFormatException ignored) {
            // ignore out-of-range id
          }
        }
      }
    }
    this.seq = new AtomicLong(Math.max(100 + orderRepo.count(), maxNumericId));
  }

  private String nextOrderId() {
    String candidate;
    do {
      candidate = String.format("ORD-%04d", seq.incrementAndGet());
    } while (orderRepo.existsById(candidate));
    return candidate;
  }

  private double getConfiguredDeliveryFee() {
    try {
      BusinessConfig cfg = configRepo.findById("main").orElse(null);
      if (cfg != null && cfg.getBrand() != null && cfg.getBrand().get("deliveryFee") != null) {
        double val = Double.parseDouble(String.valueOf(cfg.getBrand().get("deliveryFee")));
        if (Double.isFinite(val) && val >= 0) return val;
      }
    } catch (Exception ignored) {
      // fallback default
    }
    return DEFAULT_DELIVERY_FEE;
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
    return recalculateOrderTotal(order, true);
  }

  private double recalculateOrderTotal(Order order, boolean checkAvailability) {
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
        Optional<Product> prodOpt = productRepo.findById(item.getProductId());
        if (prodOpt.isPresent()) {
          Product prod = prodOpt.get();
          if (checkAvailability && !prod.isAvailable()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Producto agotado: " + prod.getName());
          }
          basePrice = prod.getPrice();
          item.setName(prod.getName());
        } else if (checkAvailability) {
          throw new ResponseStatusException(
              HttpStatus.BAD_REQUEST, "Producto no encontrado: " + item.getProductId());
        }
      }

      double extrasSum = 0.0;
      if (item.getExtras() != null) {
        for (Order.OrderExtra ex : item.getExtras()) {
          double officialExtraPrice = EXTRAS_CATALOG.getOrDefault(ex.getId(), ex.getPrice());
          int exQty = Math.max(1, Math.min(MAX_QTY_PER_ITEM, ex.getQty()));
          ex.setPrice(officialExtraPrice);
          ex.setQty(exQty);
          extrasSum += officialExtraPrice * exQty;
        }
      }
      double finalUnit = basePrice + extrasSum;
      item.setUnitPrice(finalUnit);
      total += finalUnit * item.getQty();
    }
    if ("Delivery".equalsIgnoreCase(order.getServiceType())) {
      double fee =
          ("POS Caja".equalsIgnoreCase(order.getSource())
                  && order.getDeliveryFee() != null
                  && order.getDeliveryFee() >= 0)
              ? order.getDeliveryFee()
              : getConfiguredDeliveryFee();
      order.setDeliveryFee(fee);
      total += fee;
    } else {
      order.setDeliveryFee(0.0);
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

    incoming.setId(nextOrderId());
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
    incoming.setId(nextOrderId());
    incoming.setCreatedAt(Instant.now());
    incoming.setSource("POS Caja");
    if (incoming.getPaymentStatus() == null || incoming.getPaymentStatus().isBlank()) {
      incoming.setPaymentStatus("pagado");
    }
    if (incoming.getStatus() == null || !VALID_STATUSES.contains(incoming.getStatus())) {
      incoming.setStatus("preparando");
    }
    incoming.setTotal(recalculateOrderTotal(incoming));

    Order saved = orderRepo.save(incoming);
    streamService.broadcast("order_created", saved);
    return saved;
  }

  private String normalizeTableLabel(String rawTable) {
    String clean = trimMax(rawTable, 40);
    if (clean.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El número de mesa es obligatorio.");
    }
    if (clean.matches("^\\d+$")) {
      return "Mesa " + clean;
    }
    return clean;
  }

  public Optional<Order> getOpenTableOrder(String rawTable) {
    if (rawTable == null || rawTable.isBlank()) return Optional.empty();
    String tableLabel = normalizeTableLabel(rawTable);
    return orderRepo.findActiveTableOrders("Salón", "abierta").stream()
        .filter(o -> !"cancelado".equalsIgnoreCase(o.getStatus()))
        .filter(
            o ->
                o.getTableOrAddress() != null
                    && !o.getTableOrAddress().isBlank()
                    && normalizeTableLabel(o.getTableOrAddress()).equalsIgnoreCase(tableLabel))
        .sorted(Comparator.comparing(Order::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
        .findFirst();
  }

  private boolean canMergeItems(Order.OrderItem a, Order.OrderItem b) {
    if (a.getProductId() == null || !a.getProductId().equals(b.getProductId())) return false;
    String notesA = a.getNotes() != null ? a.getNotes().trim() : "";
    String notesB = b.getNotes() != null ? b.getNotes().trim() : "";
    if (!notesA.equals(notesB)) return false;
    boolean extrasAEmpty = a.getExtras() == null || a.getExtras().isEmpty();
    boolean extrasBEmpty = b.getExtras() == null || b.getExtras().isEmpty();
    return extrasAEmpty && extrasBEmpty;
  }

  /**
   * Crea o agrega nuevos platos a la cuenta abierta de una mesa (solo Administrador).
   */
  public Order submitAdminTableOrder(Order incoming) {
    String tableLabel = normalizeTableLabel(incoming.getTableOrAddress());
    if (incoming.getItems() == null || incoming.getItems().isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debes agregar al menos un plato.");
    }

    String customerName = trimMax(incoming.getCustomerName(), 80);
    String notes = trimMax(incoming.getNotes(), 250);

    Optional<Order> openOpt = getOpenTableOrder(tableLabel);

    if (openOpt.isPresent()) {
      Order existing = openOpt.get();
      List<Order.OrderItem> merged = new ArrayList<>(existing.getItems() != null ? existing.getItems() : List.of());
      for (Order.OrderItem newItem : incoming.getItems()) {
        Optional<Order.OrderItem> match = merged.stream().filter(it -> canMergeItems(it, newItem)).findFirst();
        if (match.isPresent()) {
          int nextQty = Math.min(MAX_QTY_PER_ITEM, match.get().getQty() + Math.max(1, newItem.getQty()));
          match.get().setQty(nextQty);
        } else {
          merged.add(newItem);
        }
      }
      existing.setItems(merged);
      if (!customerName.isBlank() && (existing.getCustomerName() == null || existing.getCustomerName().isBlank() || existing.getCustomerName().startsWith("Mesa "))) {
        existing.setCustomerName(customerName);
      }
      if (!notes.isBlank()) {
        String prev = existing.getNotes() != null ? existing.getNotes().trim() : "";
        existing.setNotes(prev.isBlank() ? notes : trimMax(prev + " | " + notes, 250));
      }
      if ("entregado".equalsIgnoreCase(existing.getStatus())
          || "listo".equalsIgnoreCase(existing.getStatus())
          || "cancelado".equalsIgnoreCase(existing.getStatus())) {
        existing.setStatus("nuevo");
      }
      existing.setPaymentMethod("Cuenta Abierta");
      existing.setPaymentStatus("abierta");
      existing.setTotal(recalculateOrderTotal(existing, false));
      existing.setUpdatedAt(Instant.now());

      Order saved = orderRepo.save(existing);
      streamService.broadcast("order_updated", saved);
      return saved;
    }

    incoming.setId(nextOrderId());
    incoming.setCreatedAt(Instant.now());
    incoming.setSource("Mesas");
    incoming.setServiceType("Salón");
    incoming.setTableOrAddress(tableLabel);
    incoming.setCustomerName(customerName.isBlank() ? tableLabel : customerName);
    incoming.setCustomerPhone("");
    incoming.setGpsUrl("");
    incoming.setPaymentMethod("Cuenta Abierta");
    incoming.setPaymentStatus("abierta");
    incoming.setStatus("nuevo");
    incoming.setNotes(notes);
    incoming.setTotal(recalculateOrderTotal(incoming, true));

    Order saved = orderRepo.save(incoming);
    streamService.broadcast("order_created", saved);
    return saved;
  }

  /**
   * Actualiza los platos de una cuenta abierta de mesa (agregar, cambiar cantidad o eliminar platos).
   * Si la lista queda vacía, cancela/libera la cuenta de la mesa.
   */
  public Order updateOpenTableItems(String orderId, List<Order.OrderItem> updatedItems) {
    Order existing = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cuenta no encontrada"));

    if (!"abierta".equalsIgnoreCase(existing.getPaymentStatus())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta cuenta ya fue cerrada y no puede modificarse.");
    }

    if (updatedItems == null || updatedItems.isEmpty()) {
      existing.setItems(new ArrayList<>());
      existing.setTotal(0.0);
      existing.setPaymentStatus("cerrada");
      existing.setStatus("cancelado");
      existing.setUpdatedAt(Instant.now());
      Order saved = orderRepo.save(existing);
      streamService.broadcast("order_updated", saved);
      return saved;
    }

    existing.setItems(updatedItems);
    existing.setTotal(recalculateOrderTotal(existing, false));
    existing.setUpdatedAt(Instant.now());

    Order saved = orderRepo.save(existing);
    streamService.broadcast("order_updated", saved);
    return saved;
  }

  /**
   * Cobra y cierra una cuenta abierta de mesa desde el panel de Administración o POS.
   */
  public Order payAndCloseOrder(
      String orderId, String paymentMethod, double cashReceived, List<Order.OrderItem> updatedItems) {
    Order existing = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cuenta no encontrada"));

    if (updatedItems != null && !updatedItems.isEmpty()) {
      existing.setItems(updatedItems);
    }
    String cleanPay = trimMax(paymentMethod, 60);
    existing.setPaymentMethod(cleanPay.isBlank() ? "Efectivo" : cleanPay);
    existing.setPaymentStatus("pagado");
    existing.setStatus("entregado");
    existing.setCashReceived(cashReceived);
    existing.setTotal(recalculateOrderTotal(existing, false));
    if (existing.getCashReceived() <= 0) {
      existing.setCashReceived(existing.getTotal());
    }
    existing.setUpdatedAt(Instant.now());

    Order saved = orderRepo.save(existing);
    streamService.broadcast("order_updated", saved);
    return saved;
  }

  public Order updateStatus(String orderId, String newStatus) {
    if (newStatus == null || !VALID_STATUSES.contains(newStatus)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado de pedido no permitido: " + newStatus);
    }
    Order existing = orderRepo.findById(orderId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado"));
    if ("cancelado".equalsIgnoreCase(newStatus)
        && "abierta".equalsIgnoreCase(existing.getPaymentStatus())) {
      existing.setPaymentStatus("cerrada");
    }
    existing.setStatus(newStatus);
    existing.setUpdatedAt(Instant.now());
    Order saved = orderRepo.save(existing);
    streamService.broadcast("order_status", saved);
    return saved;
  }
}
