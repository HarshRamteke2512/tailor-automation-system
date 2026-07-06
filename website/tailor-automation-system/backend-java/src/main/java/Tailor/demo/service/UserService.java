package Tailor.demo.service;

import Tailor.demo.entity.User;
import Tailor.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserService {

    private final UserRepository userRepository;

    @Autowired
    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User authenticate(String username, String password) {
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            throw new RuntimeException("Invalid username or password.");
        }
        User user = userOpt.get();
        if (!user.getActive()) {
            throw new RuntimeException("Account is disabled.");
        }
        if (!user.getPassword().equals(password)) {
            throw new RuntimeException("Invalid username or password.");
        }
        return user;
    }

    public User createUser(String username, String password, String role, String name) {
        User user = new User(username, password, role, name);
        return userRepository.save(user);
    }

    public Optional<User> findByUsername(String username) {
        return userRepository.findByUsername(username);
    }
}
