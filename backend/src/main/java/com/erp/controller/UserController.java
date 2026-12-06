package com.erp.controller;

import com.erp.dto.SignupRequest;
import com.erp.entity.User;
import com.erp.service.AuthService;
import com.erp.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final AuthService authService;
    private final UserService userService;

    public UserController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public User create(@RequestHeader(value = "Authorization", required = false) String authorization,
                       @RequestBody SignupRequest input) {
        return userService.createUser(authService.requireAdmin(authorization), input);
    }

    @GetMapping
    public List<User> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userService.getAllUsers(authService.requireAdmin(authorization));
    }

    @GetMapping("/{id}")
    public User get(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable Long id) {
        return userService.getUserById(authService.requireAdmin(authorization), id);
    }

    @PutMapping("/{id}")
    public User update(@RequestHeader(value = "Authorization", required = false) String authorization,
                       @PathVariable Long id, @RequestBody SignupRequest input) {
        return userService.updateUser(authService.requireAdmin(authorization), id, input);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(value = "Authorization", required = false) String authorization, @PathVariable Long id) {
        userService.deleteUser(authService.requireAdmin(authorization), id);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> error(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message", ex.getReason()));
    }
}
