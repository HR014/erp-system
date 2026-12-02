package com.erp.service;

import com.erp.dto.LoginRequest;
import com.erp.dto.LoginResponse;
import com.erp.entity.User;
import com.erp.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public LoginResponse authenticate(LoginRequest request) {
        if (request.getCompanyId() == null) {
            return LoginResponse.failure("Please select a company to continue.");
        }

        if (request.getEmail() == null || request.getEmail().trim().isEmpty()) {
            return LoginResponse.failure("Email address is required.");
        }

        if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
            return LoginResponse.failure("Password is required.");
        }

        // Search for user within the chosen company
        Optional<User> userOpt = userRepository.findByEmailAndCompanyId(
                request.getEmail().trim().toLowerCase(),
                request.getCompanyId()
        );

        if (userOpt.isEmpty()) {
            return LoginResponse.failure("User not found or does not belong to the selected company.");
        }

        User user = userOpt.get();

        // Validate password (plain check for initial setup, can easily be switched to BCrypt)
        if (!user.getPassword().equals(request.getPassword())) {
            return LoginResponse.failure("Invalid credentials. Please verify your password.");
        }

        // Generate demo session / bearer token
        String token = "ERP-TOKEN-" + UUID.randomUUID().toString();

        return LoginResponse.success(
                "Login successful",
                token,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getCompany().getId(),
                user.getCompany().getCode(),
                user.getCompany().getName()
        );
    }
}
