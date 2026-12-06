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
        LoginResponse response = authService.authenticate(request);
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

    @GetMapping("/admin/overview")
    public ResponseEntity<Map<String, Object>> adminOverview(@RequestParam Long companyId,
                                                             @RequestParam Long adminUserId) {
        Map<String, Object> result = authService.getAdminOverview(companyId, adminUserId);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/users/{userId}/approve")
    public ResponseEntity<Map<String, Object>> approveUser(@PathVariable Long userId,
                                                           @RequestBody Map<String, Object> body) {
        Long adminUserId = body.get("adminUserId") != null ? Long.valueOf(String.valueOf(body.get("adminUserId"))) : null;
        String role = body.get("role") != null ? String.valueOf(body.get("role")) : null;
        Map<String, Object> result = authService.resolveUserApproval(userId, adminUserId, true, role);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/users/{userId}/reject")
    public ResponseEntity<Map<String, Object>> rejectUser(@PathVariable Long userId,
                                                          @RequestBody Map<String, Object> body) {
        Long adminUserId = body.get("adminUserId") != null ? Long.valueOf(String.valueOf(body.get("adminUserId"))) : null;
        Map<String, Object> result = authService.resolveUserApproval(userId, adminUserId, false, null);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/password-resets/{requestId}/approve")
    public ResponseEntity<Map<String, Object>> approvePasswordReset(@PathVariable Long requestId,
                                                                    @RequestBody Map<String, Object> body) {
        Long adminUserId = body.get("adminUserId") != null ? Long.valueOf(String.valueOf(body.get("adminUserId"))) : null;
        String overridePassword = body.get("newPassword") != null ? String.valueOf(body.get("newPassword")) : null;
        Map<String, Object> result = authService.resolvePasswordReset(requestId, adminUserId, true, overridePassword);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/admin/password-resets/{requestId}/reject")
    public ResponseEntity<Map<String, Object>> rejectPasswordReset(@PathVariable Long requestId,
                                                                   @RequestBody Map<String, Object> body) {
        Long adminUserId = body.get("adminUserId") != null ? Long.valueOf(String.valueOf(body.get("adminUserId"))) : null;
        Map<String, Object> result = authService.resolvePasswordReset(requestId, adminUserId, false, null);
        if (!Boolean.TRUE.equals(result.get("success"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }
}
