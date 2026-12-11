package com.mipueblo.api.controller;

import com.mipueblo.api.model.CashShift;
import com.mipueblo.api.model.Order;
import com.mipueblo.api.repository.CashShiftRepository;
import com.mipueblo.api.repository.OrderRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/cash")
public class CashController {
  private final CashShiftRepository shiftRepo;
  private final OrderRepository orderRepo;

  public CashController(CashShiftRepository shiftRepo, OrderRepository orderRepo) {
    this.shiftRepo = shiftRepo;
    this.orderRepo = orderRepo;
  }

  private void recomputeLiveTotals(CashShift shift) {
    Instant from = shift.getOpenedAt() != null ? shift.getOpenedAt() : Instant.EPOCH;
    Instant to = shift.getClosedAt() != null ? shift.getClosedAt() : Instant.now();

    double cashSales = 0.0;
    double transferSales = 0.0;
    double deliverySales = 0.0;
    int count = 0;

    for (Order o : orderRepo.findAllByOrderByCreatedAtDesc()) {
      if ("cancelado".equalsIgnoreCase(o.getStatus())) continue;
      if ("abierta".equalsIgnoreCase(o.getPaymentStatus())) continue;
      Instant ts = o.getUpdatedAt() != null ? o.getUpdatedAt() : o.getCreatedAt();
      if (ts == null || ts.isBefore(from) || ts.isAfter(to)) continue;

      count++;
      String pm = o.getPaymentMethod() != null ? o.getPaymentMethod().toLowerCase() : "";
      if (pm.contains("efectivo")) {
        cashSales += o.getTotal();
      } else {
        transferSales += o.getTotal();
      }
      if ("Delivery".equalsIgnoreCase(o.getServiceType())) {
        deliverySales += o.getTotal();
      }
    }

    double totalExpenses = shift.getExpenses() == null
        ? 0.0
        : shift.getExpenses().stream().mapToDouble(CashShift.Expense::getAmount).sum();

    shift.setCashSales(Math.round(cashSales * 100.0) / 100.0);
    shift.setTransferSales(Math.round(transferSales * 100.0) / 100.0);
    shift.setDeliverySales(Math.round(deliverySales * 100.0) / 100.0);
    shift.setOrdersCount(count);
    shift.setTotalExpenses(Math.round(totalExpenses * 100.0) / 100.0);
    shift.setExpectedCash(Math.round((shift.getOpeningCash() + cashSales - totalExpenses) * 100.0) / 100.0);
  }

  @GetMapping("/current")
  public ResponseEntity<CashShift> getCurrentShift() {
    return shiftRepo.findFirstByStatusOrderByOpenedAtDesc("abierta")
        .map(shift -> {
          recomputeLiveTotals(shift);
          return ResponseEntity.ok(shift);
        })
        .orElseGet(() -> ResponseEntity.noContent().build());
  }

  public record OpenShiftRequest(double openingCash) {}

  @PostMapping("/open")
  public CashShift openShift(@RequestBody OpenShiftRequest req, Authentication auth) {
    if (shiftRepo.findFirstByStatusOrderByOpenedAtDesc("abierta").isPresent()) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un turno de caja abierto.");
    }
    if (req.openingCash() < 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La base inicial no puede ser negativa.");
    }
    CashShift shift = new CashShift();
    shift.setId("CAJA-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
    shift.setStatus("abierta");
    shift.setOpenedAt(Instant.now());
    shift.setOpenedBy(auth != null ? auth.getName() : "Administrador");
    shift.setOpeningCash(req.openingCash());
    shift.setExpectedCash(req.openingCash());
    return shiftRepo.save(shift);
  }

  public record ExpenseRequest(String concept, double amount) {}

  @PostMapping("/expense")
  public CashShift addExpense(@RequestBody ExpenseRequest req, Authentication auth) {
    CashShift shift = shiftRepo.findFirstByStatusOrderByOpenedAtDesc("abierta")
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No hay un turno de caja abierto."));
    if (req.concept() == null || req.concept().isBlank() || req.amount() <= 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingresa concepto y monto válido para el egreso.");
    }
    CashShift.Expense ex = new CashShift.Expense();
    ex.setId("EG-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase());
    ex.setConcept(req.concept().trim());
    ex.setAmount(req.amount());
    ex.setRecordedBy(auth != null ? auth.getName() : "Administrador");
    ex.setCreatedAt(Instant.now());
    shift.getExpenses().add(0, ex);
    recomputeLiveTotals(shift);
    return shiftRepo.save(shift);
  }

  public record CloseShiftRequest(double countedCash, String notes) {}

  @PostMapping("/close")
  public CashShift closeShift(@RequestBody CloseShiftRequest req, Authentication auth) {
    CashShift shift = shiftRepo.findFirstByStatusOrderByOpenedAtDesc("abierta")
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No hay un turno de caja abierto."));
    shift.setClosedAt(Instant.now());
    shift.setClosedBy(auth != null ? auth.getName() : "Administrador");
    recomputeLiveTotals(shift);
    shift.setCountedCash(Math.max(0, req.countedCash()));
    shift.setDifference(Math.round((shift.getCountedCash() - shift.getExpectedCash()) * 100.0) / 100.0);
    shift.setNotes(req.notes() != null ? req.notes().trim() : "");
    shift.setStatus("cerrada");
    return shiftRepo.save(shift);
  }

  @GetMapping("/history")
  public List<CashShift> listHistory() {
    return shiftRepo.findByStatusOrderByClosedAtDesc("cerrada");
  }
}
