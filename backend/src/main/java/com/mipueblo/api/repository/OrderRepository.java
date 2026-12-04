package com.mipueblo.api.repository;

import com.mipueblo.api.model.Order;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface OrderRepository extends MongoRepository<Order, String> {
  List<Order> findAllByOrderByCreatedAtDesc();
  List<Order> findByServiceTypeOrderByCreatedAtDesc(String serviceType);
  Optional<Order> findFirstByClientTokenAndStatus(String clientToken, String status);
}
