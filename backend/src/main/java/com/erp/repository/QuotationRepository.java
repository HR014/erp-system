package com.erp.repository;

import com.erp.entity.Quotation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface QuotationRepository extends JpaRepository<Quotation, Long> {
    List<Quotation> findByCompanyIdOrderByIdDesc(Long companyId);
    Optional<Quotation> findByIdAndCompanyId(Long id, Long companyId);
    Optional<Quotation> findFirstByCompanyIdAndQuoteNumberIgnoreCaseOrderByIdDesc(Long companyId, String quoteNumber);
    long countByCompanyId(Long companyId);
}
