package com.financetracker.security;

import com.financetracker.entity.User;
import com.financetracker.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;

@Service
public class CustomOAuth2UserService extends DefaultOAuth2UserService {

    private static final Logger log = LoggerFactory.getLogger(CustomOAuth2UserService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public CustomOAuth2UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public OAuth2User loadUser(OAuth2UserRequest request) throws OAuth2AuthenticationException {
        OAuth2User oAuth2User = super.loadUser(request);
        String provider = request.getClientRegistration().getRegistrationId();
        log.info("OAuth2 login — provider: {}, attributes: {}", provider, oAuth2User.getAttributes().keySet());

        String providerId, email, displayName;
        String nameAttributeKey;

        if ("google".equals(provider)) {
            providerId = oAuth2User.getAttribute("sub");
            email = oAuth2User.getAttribute("email");
            displayName = oAuth2User.getAttribute("name");
            nameAttributeKey = "sub";
        } else {
            // GitHub
            Object idAttr = oAuth2User.getAttribute("id");
            providerId = idAttr != null ? String.valueOf(idAttr) : "unknown";
            email = oAuth2User.getAttribute("email");
            displayName = oAuth2User.getAttribute("login");
            nameAttributeKey = "id";
        }

        User user = userRepository.findByProviderAndProviderId(provider, providerId)
                .orElseGet(() -> {
                    // Try to link by email if account already exists
                    if (email != null) {
                        Optional<User> byEmail = userRepository.findByEmail(email);
                        if (byEmail.isPresent()) {
                            User existing = byEmail.get();
                            existing.setProvider(provider);
                            existing.setProviderId(providerId);
                            return userRepository.save(existing);
                        }
                    }
                    // Create new user
                    String username = generateUniqueUsername(displayName != null ? displayName : provider);
                    String userEmail = email != null ? email : provider + "_" + providerId + "@noemail.placeholder";
                    User newUser = new User(username, userEmail, passwordEncoder.encode(UUID.randomUUID().toString()));
                    newUser.setProvider(provider);
                    newUser.setProviderId(providerId);
                    return userRepository.save(newUser);
                });

        // Inject app-level user info into attributes so the success handler can read them
        Map<String, Object> attrs = new HashMap<>(oAuth2User.getAttributes());
        attrs.put("_appUserId", user.getId());
        attrs.put("_appUsername", user.getUsername());
        attrs.put("_appEmail", user.getEmail());

        return new DefaultOAuth2User(
                Collections.singleton(new SimpleGrantedAuthority("ROLE_USER")),
                attrs,
                nameAttributeKey
        );
    }

    private String generateUniqueUsername(String base) {
        String cleaned = base.replaceAll("[^a-zA-Z0-9_]", "").toLowerCase();
        if (cleaned.length() < 2) cleaned = "user" + cleaned;
        if (cleaned.length() > 20) cleaned = cleaned.substring(0, 20);
        String candidate = cleaned;
        int i = 1;
        while (userRepository.existsByUsername(candidate)) {
            candidate = cleaned + i++;
        }
        return candidate;
    }
}
