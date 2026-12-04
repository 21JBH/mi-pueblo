package com.mipueblo.api.repository;

import com.mipueblo.api.model.Product;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProductRepository extends MongoRepository<Product, String> {
  List<Product> findByAvailableTrue();
}
