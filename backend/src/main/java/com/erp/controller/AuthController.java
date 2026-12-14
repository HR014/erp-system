package com.erp.controller;

import com.erp.dto.ForgotPasswordRequest;
import com.erp.dto.LoginRequest;
import com.erp.dto.LoginResponse;
import com.erp.dto.SignupRequest;
import com.erp.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/auth/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        return loginResponse(authService.authenticate(request));
    }

    private ResponseEntity<LoginResponse> loginResponse(LoginResponse response) {
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/auth/signup")
    public ResponseEntity<Map<String, Object>> signup(@RequestBody SignupRequest request) {
        Map<String, Object> result = authService.signup(request);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/auth/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        Map<String, Object> result = authService.requestPasswordReset(request);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/auth/change-password")
    public ResponseEntity<Map<String, Object>> changePassword(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody Map<String, Object> body) {
        String currentPassword = body.get("currentPassword") != null ? String.valueOf(body.get("currentPassword")) : "";
        String newPassword = body.get("newPassword") != null ? String.valueOf(body.get("newPassword")) : "";
        Map<String, Object> result = authService.changeOwnPassword(authorization, currentPassword, newPassword);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/auth/me")
    public ResponseEntity<Map<String, Object>> currentSession(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        var user = authService.requireTenantSession(authorization);
        Map<String, Object> res = new java.util.HashMap<>();
        res.put("success", true);
        res.put("userId", user.getId());
        res.put("role", user.getRole());
        res.put("allowedModules", user.getAllowedModules());
        return ResponseEntity.ok(res);
    }

    @GetMapping("/admin/overview")
    public ResponseEntity<Map<String, Object>> adminOverview(@RequestParam Long companyId,
                                                             @RequestHeader(value = "Authorization", required = false) String authorization) {
        Map<String, Object> result = authService.getAdminOverview(companyId, authService.requireAdmin(authorization).getId());
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/users/{userId}/approve")
    public ResponseEntity<Map<String, Object>> approveUser(@PathVariable Long userId,
                                                           @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody Map<String, Object> body) {
        Long adminUserId = authService.requireAdmin(authorization).getId();
        String role = body.get("role") != null ? String.valueOf(body.get("role")) : null;
        Map<String, Object> result = authService.resolveUserApproval(userId, adminUserId, true, role);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/users/{userId}/reject")
    public ResponseEntity<Map<String, Object>> rejectUser(@PathVariable Long userId,
                                                          @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody Map<String, Object> body) {
        Long adminUserId = authService.requireAdmin(authorization).getId();
        Map<String, Object> result = authService.resolveUserApproval(userId, adminUserId, false, null);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/password-resets/{requestId}/approve")
    public ResponseEntity<Map<String, Object>> approvePasswordReset(@PathVariable Long requestId,
                                                                    @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody Map<String, Object> body) {
        Long adminUserId = authService.requireAdmin(authorization).getId();
        String overridePassword = body.get("newPassword") != null ? String.valueOf(body.get("newPassword")) : null;
        Map<String, Object> result = authService.resolvePasswordReset(requestId, adminUserId, true, overridePassword);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/password-resets/{requestId}/reject")
    public ResponseEntity<Map<String, Object>> rejectPasswordReset(@PathVariable Long requestId,
                                                                   @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody Map<String, Object> body) {
        Long adminUserId = authService.requireAdmin(authorization).getId();
        Map<String, Object> result = authService.resolvePasswordReset(requestId, adminUserId, false, null);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }
}
