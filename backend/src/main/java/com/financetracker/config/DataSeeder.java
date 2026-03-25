package com.financetracker.config;

import com.financetracker.entity.User;
import com.financetracker.repository.UserRepository;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {

    @Bean
    ApplicationRunner seedDemoUser(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            if (!userRepository.existsByUsername("demo")) {
                User demo = new User("demo", "demo@example.com", passwordEncoder.encode("demo123"));
                demo.setProvider("local");
                userRepository.save(demo);
            }
        };
    }
}
