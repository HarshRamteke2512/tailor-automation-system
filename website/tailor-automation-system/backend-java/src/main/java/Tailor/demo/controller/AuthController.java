package Tailor.demo.controller;

import Tailor.demo.entity.User;
import Tailor.demo.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        try {
            String username = body.get("username");
            String password = body.get("password");
            String role = body.get("role");

            if (username == null || password == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Username and password are required."));
            }

            User user = userService.authenticate(username, password);

            if (role != null && !user.getRole().equals(role)) {
                return ResponseEntity.status(403).body(Map.of("error", "Invalid role for this user."));
            }

            String token = UUID.randomUUID().toString();

            Map<String, Object> response = new HashMap<>();
            response.put("token", token);
            response.put("accessToken", token);
            response.put("access_token", token);
            response.put("username", user.getUsername());
            response.put("role", user.getRole());
            response.put("name", user.getName());

            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        }
    }
}
