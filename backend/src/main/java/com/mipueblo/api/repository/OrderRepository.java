package com.mipueblo.api.repository;

import com.mipueblo.api.model.Order;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

public interface OrderRepository extends MongoRepository<Order, String> {
  List<Order> findAllByOrderByCreatedAtDesc();
  List<Order> findByServiceTypeOrderByCreatedAtDesc(String serviceType);
  Optional<Order> findFirstByClientTokenAndStatus(String clientToken, String status);

  @Query("{ 'serviceType': ?0, 'tableOrAddress': { $regex: ?1, $options: 'i' }, 'paymentStatus': ?2 }")
  List<Order> findOpenTableOrders(String serviceType, String exactTableRegex, String paymentStatus);

  @Query("{ 'serviceType': ?0, 'paymentStatus': ?1, 'status': { $ne: 'cancelado' } }")
  List<Order> findActiveTableOrders(String serviceType, String paymentStatus);
}
