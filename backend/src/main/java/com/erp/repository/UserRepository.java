package com.erp.repository;

import com.erp.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByEmailAndCompanyId(String email, Long companyId);
    Optional<User> findByEmailIgnoreCaseAndCompanyId(String email, Long companyId);
    Optional<User> findByLoginIdIgnoreCaseAndCompanyId(String loginId, Long companyId);
    List<User> findByLoginIdIgnoreCaseOrEmailIgnoreCase(String loginId, String email);
    List<User> findByCompanyIdAndRoleOrderByIdAsc(Long companyId, String role);
    List<User> findByCompanyIdOrderByIdDesc(Long companyId);
    List<User> findByCompanyIdAndStatusOrderByIdDesc(Long companyId, String status);
}
