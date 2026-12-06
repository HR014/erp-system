package com.erp.repository;

import com.erp.entity.PasswordResetRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PasswordResetRequestRepository extends JpaRepository<PasswordResetRequest, Long> {
    void deleteByUserId(Long userId);
    List<PasswordResetRequest> findByCompanyIdAndStatusOrderByRequestedAtDesc(Long companyId, String status);
    List<PasswordResetRequest> findByCompanyIdOrderByRequestedAtDesc(Long companyId);
}
