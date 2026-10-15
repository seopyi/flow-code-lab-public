package dev.flow.security;
import dev.flow.user.AccountRepository;
import dev.flow.auth.AuthService;
import org.springframework.context.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.*;
import org.springframework.security.web.context.*;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.authentication.*;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.session.web.http.*;

@Configuration
public class SecurityConfig {
    @Bean PasswordEncoder passwordEncoder() { return new FlowPasswordEncoder(); }
    @Bean UserDetailsService userDetailsService(AccountRepository accounts) {
        return email -> accounts.findByEmail(AuthService.normalizeEmail(email))
            .map(a -> User.withUsername(a.getEmail()).password(a.getPasswordHash()).roles("USER").build())
            .orElseThrow(() -> new UsernameNotFoundException("Account not found"));
    }
    @Bean AuthenticationManager authenticationManager(UserDetailsService users,PasswordEncoder encoder,PasswordUpgradeService upgrades) {
        var provider = new DaoAuthenticationProvider(users); provider.setPasswordEncoder(encoder);
        provider.setUserDetailsPasswordService(upgrades);
        return new ProviderManager(provider);
    }
    @Bean SecurityContextRepository securityContextRepository() { return new HttpSessionSecurityContextRepository(); }
    @Bean CookieSerializer cookieSerializer(@Value("${app.origin}") String origin) {
        return new FlowCookieSerializer(origin.startsWith("https://"));
    }
    @Bean SecurityFilterChain filterChain(HttpSecurity http,SecurityContextRepository repository,@Value("${app.origin}") String origin) throws Exception {
        http.securityContext(context -> context.securityContextRepository(repository))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/csrf","/api/auth/signup","/api/auth/login","/api/auth/logout").permitAll()
                .requestMatchers("/api/**").authenticated().anyRequest().permitAll())
            .formLogin(form -> form.disable()).httpBasic(basic -> basic.disable()).logout(logout -> logout.disable())
            .exceptionHandling(errors -> errors
                .authenticationEntryPoint((req,res,ex) -> { res.setStatus(401);res.setContentType("application/json;charset=UTF-8");res.getWriter().write("{\"message\":\"로그인이 필요합니다.\"}"); })
                .accessDeniedHandler((req,res,ex) -> { res.setStatus(403);res.setContentType("application/json;charset=UTF-8");res.getWriter().write("{\"message\":\"요청을 확인할 수 없습니다. 새로고침 후 다시 시도해 주세요.\"}"); }))
            .headers(headers -> headers.contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")))
            .addFilterBefore(new RequestProtectionFilter(origin),CsrfFilter.class);
        return http.build();
    }
}
