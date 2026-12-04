package com.mipueblo.api.repository;

import com.mipueblo.api.model.BusinessConfig;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface BusinessConfigRepository extends MongoRepository<BusinessConfig, String> {}
