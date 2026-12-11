package com.mipueblo.api.repository;

import com.mipueblo.api.model.CashShift;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface CashShiftRepository extends MongoRepository<CashShift, String> {
  Optional<CashShift> findFirstByStatusOrderByOpenedAtDesc(String status);
  List<CashShift> findByStatusOrderByClosedAtDesc(String status);
}
