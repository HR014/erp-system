package com.erp.repository;

import com.erp.entity.RateSheet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RateSheetRepository extends JpaRepository<RateSheet, Long> {
    Optional<RateSheet> findByModuleKey(String moduleKey);
}
