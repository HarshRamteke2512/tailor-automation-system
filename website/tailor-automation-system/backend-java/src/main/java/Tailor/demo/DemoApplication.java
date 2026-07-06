package Tailor.demo;

import Tailor.demo.entity.User;
import Tailor.demo.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class DemoApplication {

    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }

    @Bean
    CommandLineRunner seedUsers(UserRepository userRepository) {
        return args -> {
            if (userRepository.count() == 0) {
                userRepository.save(new User("admin", "admin123", "counter", "Admin"));
                userRepository.save(new User("karigar", "karigar123", "karigar", "Karigar"));
                userRepository.save(new User("counter", "counter123", "counter", "Counter Staff"));
                System.out.println("✅ Seeded 3 demo users: admin/counter/karigar");
            }
        };
    }
}
