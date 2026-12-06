package com.erp.service;

import com.erp.dto.ForgotPasswordRequest;
import com.erp.dto.LoginRequest;
import com.erp.dto.LoginResponse;
import com.erp.dto.SignupRequest;
import com.erp.entity.Company;
import com.erp.entity.PasswordResetRequest;
import com.erp.entity.User;
import com.erp.repository.CompanyRepository;
import com.erp.repository.PasswordResetRequestRepository;
import com.erp.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final PasswordResetRequestRepository passwordResetRepository;

    public AuthService(UserRepository userRepository,
                       CompanyRepository companyRepository,
                       PasswordResetRequestRepository passwordResetRepository) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.passwordResetRepository = passwordResetRepository;
    }

    private Optional<User> findUserInCompany(String identifier, Long companyId) {
        String key = identifier.trim();
        Optional<User> byLogin = userRepository.findByLoginIdIgnoreCaseAndCompanyId(key, companyId);
        if (byLogin.isPresent()) {
            return byLogin;
        }
        return userRepository.findByEmailIgnoreCaseAndCompanyId(key, companyId);
    }

    public LoginResponse authenticate(LoginRequest request) {
        if (request.getCompanyId() == null) {
            return LoginResponse.failure("Please select a company to continue.");
        }

        String identifier = (request.getLoginId() != null && !request.getLoginId().trim().isEmpty())
                ? request.getLoginId().trim()
                : (request.getEmail() != null ? request.getEmail().trim() : "");

        if (identifier.isEmpty()) {
            return LoginResponse.failure("Login ID or Email is required.");
        }

        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            return LoginResponse.failure("Password is required.");
        }

        Optional<User> userOpt = findUserInCompany(identifier, request.getCompanyId());
        if (userOpt.isEmpty()) {
            return LoginResponse.failure("User ID not found or does not belong to the selected company.");
        }

        User user = userOpt.get();
        String status = user.getStatus() != null ? user.getStatus().toUpperCase() : "APPROVED";

        if ("PENDING".equals(status)) {
            return LoginResponse.failure("Your account is waiting for Admin approval. Please contact your ERP Admin.");
        }
        if ("REJECTED".equals(status)) {
            return LoginResponse.failure("Your account request was declined by Admin.");
        }

        if (!user.getPassword().equals(request.getPassword())) {
            return LoginResponse.failure("Invalid credentials. Please verify your password.");
        }

        String token = "ERP-TOKEN-" + UUID.randomUUID().toString();
        String resolvedLoginId = (user.getLoginId() != null && !user.getLoginId().isEmpty())
                ? user.getLoginId()
                : user.getEmail();

        return LoginResponse.success(
                "Login successful",
                token,
                user.getId(),
                user.getName(),
                resolvedLoginId,
                user.getEmail(),
                user.getRole(),
                user.getCompany().getId(),
                user.getCompany().getCode(),
                user.getCompany().getName()
        );
    }

    public Map<String, Object> signup(SignupRequest request) {
        Map<String, Object> res = new HashMap<>();
        if (request.getCompanyId() == null) {
            res.put("success", false);
            res.put("message", "Please select a company.");
            return res;
        }
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            res.put("success", false);
            res.put("message", "Full name is required.");
            return res;
        }
        if (request.getLoginId() == null || request.getLoginId().trim().isEmpty()) {
            res.put("success", false);
            res.put("message", "Login ID is required.");
            return res;
        }
        if (request.getPassword() == null || request.getPassword().trim().length() < 4) {
            res.put("success", false);
            res.put("message", "Password must be at least 4 characters.");
            return res;
        }

        Optional<Company> companyOpt = companyRepository.findById(request.getCompanyId());
        if (companyOpt.isEmpty()) {
            res.put("success", false);
            res.put("message", "Selected company not found.");
            return res;
        }

        String loginId = request.getLoginId().trim();
        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";

        if (userRepository.findByLoginIdIgnoreCaseAndCompanyId(loginId, request.getCompanyId()).isPresent()) {
            res.put("success", false);
            res.put("message", "Login ID '" + loginId + "' is already taken in this company.");
            return res;
        }
        if (!email.isEmpty() && userRepository.findByEmailIgnoreCaseAndCompanyId(email, request.getCompanyId()).isPresent()) {
            res.put("success", false);
            res.put("message", "Work email '" + email + "' is already registered in this company.");
            return res;
        }

        String requestedRole = (request.getRole() != null && !request.getRole().trim().isEmpty())
                ? request.getRole().trim()
                : "ROLE_SALES";
        if ("ROLE_ADMIN".equalsIgnoreCase(requestedRole)) {
            requestedRole = "ROLE_OPERATIONS_MANAGER";
        }

        User user = new User(
                request.getName().trim(),
                loginId,
                email,
                request.getPassword(),
                requestedRole,
                "PENDING",
                companyOpt.get()
        );
        userRepository.save(user);

        res.put("success", true);
        res.put("message", "Sign up submitted! Your Login ID '" + loginId + "' requires Admin approval before you can sign in.");
        return res;
    }

    public Map<String, Object> requestPasswordReset(ForgotPasswordRequest request) {
        Map<String, Object> res = new HashMap<>();
        if (request.getCompanyId() == null || request.getLoginId() == null || request.getLoginId().trim().isEmpty()) {
            res.put("success", false);
            res.put("message", "Company and Login ID / Email are required.");
            return res;
        }
        if (request.getNewPassword() == null || request.getNewPassword().trim().length() < 4) {
            res.put("success", false);
            res.put("message", "New password must be at least 4 characters.");
            return res;
        }

        Optional<User> userOpt = findUserInCompany(request.getLoginId(), request.getCompanyId());
        if (userOpt.isEmpty()) {
            res.put("success", false);
            res.put("message", "No account found with that Login ID / Email in the selected company.");
            return res;
        }

        User user = userOpt.get();
        if (!"APPROVED".equalsIgnoreCase(user.getStatus())) {
            res.put("success", false);
            res.put("message", "Your account is not active yet. Please wait for Admin approval.");
            return res;
        }

        PasswordResetRequest resetReq = new PasswordResetRequest();
        resetReq.setUser(user);
        resetReq.setCompany(user.getCompany());
        resetReq.setRequestedPassword(request.getNewPassword());
        resetReq.setReason(request.getReason() != null ? request.getReason().trim() : "User requested password reset");
        resetReq.setStatus("PENDING");
        resetReq.setRequestedAt(LocalDateTime.now());
        passwordResetRepository.save(resetReq);

        res.put("success", true);
        res.put("message", "Password reset request sent to Admin. Once approved, you can sign in with your new password.");
        return res;
    }

    private boolean isAdminUser(Long adminUserId, Long companyId) {
        if (adminUserId == null) return false;
        Optional<User> adminOpt = userRepository.findById(adminUserId);
        if (adminOpt.isEmpty()) return false;
        User admin = adminOpt.get();
        return "ROLE_ADMIN".equalsIgnoreCase(admin.getRole())
                && "APPROVED".equalsIgnoreCase(admin.getStatus())
                && admin.getCompany() != null
                && admin.getCompany().getId().equals(companyId);
    }

    public Map<String, Object> getAdminOverview(Long companyId, Long adminUserId) {
        Map<String, Object> res = new HashMap<>();
        if (!isAdminUser(adminUserId, companyId)) {
            res.put("success", false);
            res.put("message", "Admin access required.");
            return res;
        }

        List<Map<String, Object>> users = userRepository.findByCompanyIdOrderByIdDesc(companyId)
                .stream()
                .map(u -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("id", u.getId());
                    m.put("name", u.getName());
                    m.put("loginId", u.getLoginId());
                    m.put("email", u.getEmail());
                    m.put("role", u.getRole());
                    m.put("status", u.getStatus() != null ? u.getStatus() : "APPROVED");
                    m.put("createdAt", u.getCreatedAt() != null ? u.getCreatedAt().toString() : null);
                    return m;
                })
                .collect(Collectors.toList());

        List<Map<String, Object>> resets = passwordResetRepository.findByCompanyIdOrderByRequestedAtDesc(companyId)
                .stream()
                .map(r -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("id", r.getId());
                    m.put("userId", r.getUser().getId());
                    m.put("userName", r.getUser().getName());
                    m.put("loginId", r.getUser().getLoginId());
                    m.put("email", r.getUser().getEmail());
                    m.put("reason", r.getReason());
                    m.put("status", r.getStatus());
                    m.put("requestedAt", r.getRequestedAt() != null ? r.getRequestedAt().toString() : null);
                    m.put("resolvedBy", r.getResolvedBy());
                    return m;
                })
                .collect(Collectors.toList());

        res.put("success", true);
        res.put("users", users);
        res.put("passwordResets", resets);
        return res;
    }

    public Map<String, Object> resolveUserApproval(Long targetUserId, Long adminUserId, boolean approve, String roleOverride) {
        Map<String, Object> res = new HashMap<>();
        Optional<User> targetOpt = userRepository.findById(targetUserId);
        if (targetOpt.isEmpty()) {
            res.put("success", false);
            res.put("message", "User not found.");
            return res;
        }
        User target = targetOpt.get();
        if (!isAdminUser(adminUserId, target.getCompany().getId())) {
            res.put("success", false);
            res.put("message", "Admin access required.");
            return res;
        }

        target.setStatus(approve ? "APPROVED" : "REJECTED");
        if (approve && roleOverride != null && !roleOverride.trim().isEmpty()) {
            target.setRole(roleOverride.trim());
        }
        userRepository.save(target);

        res.put("success", true);
        res.put("message", approve ? "User approved and activated." : "User request rejected.");
        return res;
    }

    public Map<String, Object> resolvePasswordReset(Long requestId, Long adminUserId, boolean approve, String overridePassword) {
        Map<String, Object> res = new HashMap<>();
        Optional<PasswordResetRequest> reqOpt = passwordResetRepository.findById(requestId);
        if (reqOpt.isEmpty()) {
            res.put("success", false);
            res.put("message", "Password reset request not found.");
            return res;
        }
        PasswordResetRequest resetReq = reqOpt.get();
        if (!isAdminUser(adminUserId, resetReq.getCompany().getId())) {
            res.put("success", false);
            res.put("message", "Admin access required.");
            return res;
        }

        User admin = userRepository.findById(adminUserId).orElse(null);
        if (approve) {
            User target = resetReq.getUser();
            String finalPassword = (overridePassword != null && !overridePassword.trim().isEmpty())
                    ? overridePassword.trim()
                    : resetReq.getRequestedPassword();
            target.setPassword(finalPassword);
            userRepository.save(target);
            resetReq.setStatus("APPROVED");
        } else {
            resetReq.setStatus("REJECTED");
        }
        resetReq.setResolvedAt(LocalDateTime.now());
        resetReq.setResolvedBy(admin != null ? admin.getName() : "Admin");
        passwordResetRepository.save(resetReq);

        res.put("success", true);
        res.put("message", approve ? "Password reset approved and updated." : "Password reset request rejected.");
        return res;
    }
}
