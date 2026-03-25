package com.financetracker.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Component
public class OAuth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    private static final Logger log = LoggerFactory.getLogger(OAuth2AuthenticationSuccessHandler.class);

    private final JwtUtil jwtUtil;

    public OAuth2AuthenticationSuccessHandler(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();

        log.info("Success handler — principal type: {}, attribute keys: {}",
                oAuth2User.getClass().getSimpleName(), oAuth2User.getAttributes().keySet());

        Number userIdAttr = oAuth2User.getAttribute("_appUserId");
        String username = oAuth2User.getAttribute("_appUsername");
        String email = oAuth2User.getAttribute("_appEmail");

        log.info("Success handler — _appUserId: {}, _appUsername: {}", userIdAttr, username);

        if (userIdAttr == null || username == null) {
            log.error("Missing app user attributes in OAuth2User — redirecting to error");
            response.sendRedirect("http://localhost:5174/login?error=oauth_failed");
            return;
        }

        String jwt = jwtUtil.generateToken(username, userIdAttr.longValue());

        String redirectUrl = "http://localhost:5174/oauth2/callback"
                + "?token=" + URLEncoder.encode(jwt, StandardCharsets.UTF_8)
                + "&id=" + userIdAttr.longValue()
                + "&username=" + URLEncoder.encode(username, StandardCharsets.UTF_8)
                + "&email=" + URLEncoder.encode(email != null ? email : "", StandardCharsets.UTF_8);

        log.info("Redirecting to: {}", redirectUrl.substring(0, Math.min(redirectUrl.length(), 100)));
        response.sendRedirect(redirectUrl);
    }
}
