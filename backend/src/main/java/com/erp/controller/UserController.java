package com.erp.controller;

import com.erp.entity.User;
import com.erp.service.UserService;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping
    public User createUser(@RequestBody User user) {
        return userService.createUser(user);
    }

    @GetMapping
    public List<User> getAllUsers() {
        return userService.getAllUsers();
    }


    @PutMapping("/{id}")
public ResponseEntity<User> updateUser(
        @PathVariable Long id,
        @RequestBody User user) {

    User updatedUser = userService.updateUser(id, user);

    if (updatedUser == null) {
        return ResponseEntity.notFound().build();
    }

    return ResponseEntity.ok(updatedUser);
}
   @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable Long id) {

        User user = userService.getUserById(id);


        

        if (user == null) {
        return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(user);
    }
}