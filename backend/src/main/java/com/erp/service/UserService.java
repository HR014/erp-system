package com.erp.service;

import com.erp.dto.SignupRequest;
import com.erp.entity.User;
import com.erp.repository.CompanyRepository;
import com.erp.repository.PasswordResetRequestRepository;
import com.erp.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class UserService {
    private static final Set<String> SUPPORTED_ROLES = Set.of(
            "ROLE_SALES", "ROLE_SERVICE", "ROLE_OPERATIONS_MANAGER", "ROLE_DESIGN", "ROLE_ACCOUNTS", "ROLE_ADMIN");
    private static final Set<String> SUPPORTED_MODULES = Set.of("home", "quotations", "costing", "overview");

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final PasswordResetRequestRepository passwordResetRepository;

    public UserService(UserRepository userRepository, CompanyRepository companyRepository,
                       PasswordResetRequestRepository passwordResetRepository) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.passwordResetRepository = passwordResetRepository;
    }

    static boolean isSupportedRole(String role) {
        return role != null && SUPPORTED_ROLES.contains(role);
    }

    public List<User> getAllUsers(User admin) {
        return userRepository.findByCompanyIdOrderByIdDesc(admin.getCompany().getId());
    }

    public User getUserById(User admin, Long id) {
        return userRepository.findById(id)
                .filter(user -> user.getCompany() != null && user.getCompany().getId().equals(admin.getCompany().getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found in this company."));
    }

    @Transactional
    public User createUser(User admin, SignupRequest input) {
        lockCompany(admin);
        String password = input.getPassword();
        if (password == null || password.trim().length() < 8 || password.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use a password between 8 and 128 characters.");
        }
        User user = new User();
        user.setCompany(admin.getCompany());
        user.setStatus("APPROVED");
        applyProfile(admin, user, input);
        user.setPassword(AccountPasswords.hash(password));
        return userRepository.save(user);
    }

    @Transactional
    public User updateUser(User admin, Long id, SignupRequest input) {
        lockCompany(admin);
        User target = getUserById(admin, id);
        if (id.equals(admin.getId()) && !"ROLE_ADMIN".equals(input.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot remove your own admin role.");
        }
        applyProfile(admin, target, input);
        return userRepository.save(target);
    }

    @Transactional
    public void deleteUser(User admin, Long id) {
        lockCompany(admin);
        if (id.equals(admin.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot delete your own account.");
        }
        User target = getUserById(admin, id);
        passwordResetRepository.deleteByUserId(id);
        passwordResetRepository.flush();
        userRepository.delete(target);
    }

    private void lockCompany(User admin) {
        Long companyId = admin.getCompany().getId();
        companyRepository.findByIdForUpdate(companyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found."));
        boolean authorized = userRepository.findById(admin.getId()).filter(user ->
                "ROLE_ADMIN".equals(user.getRole()) && "APPROVED".equals(user.getStatus())
                && user.getCompany() != null && companyId.equals(user.getCompany().getId())).isPresent();
        if (!authorized) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin access required.");
    }

    private void applyProfile(User admin, User target, SignupRequest input) {
        String name = input.getName() == null ? "" : input.getName().trim();
        String login = input.getLoginId() == null ? "" : input.getLoginId().trim();
        String email = input.getEmail() == null ? "" : input.getEmail().trim().toLowerCase(Locale.ROOT);
        Long companyId = admin.getCompany().getId();
        if (name.isEmpty() || name.length() > 255 || login.isEmpty() || login.length() > 255
                || email.length() > 255 || !isSupportedRole(input.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a name, login ID and valid role.");
        }
        if (userRepository.findByLoginIdIgnoreCaseAndCompanyId(login, companyId)
                    .filter(user -> !user.getId().equals(target.getId())).isPresent()
                || userRepository.findByEmailIgnoreCaseAndCompanyId(login, companyId)
                    .filter(user -> !user.getId().equals(target.getId())).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Login ID is already in use.");
        }
        if (!email.isEmpty() && (userRepository.findByEmailIgnoreCaseAndCompanyId(email, companyId)
                    .filter(user -> !user.getId().equals(target.getId())).isPresent()
                || userRepository.findByLoginIdIgnoreCaseAndCompanyId(email, companyId)
                    .filter(user -> !user.getId().equals(target.getId())).isPresent())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already in use.");
        }

        target.setName(name);
        target.setLoginId(login);
        target.setEmail(email);
        target.setRole(input.getRole());
        if (input.getAllowedModules() != null) {
            String cleaned = java.util.Arrays.stream(input.getAllowedModules().split(","))
                    .map(String::trim)
                    .filter(SUPPORTED_MODULES::contains)
                    .distinct()
                    .collect(java.util.stream.Collectors.joining(","));
            target.setAllowedModules(cleaned);
        }
    }
}
