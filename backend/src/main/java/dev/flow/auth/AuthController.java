package dev.flow.auth;
import dev.flow.security.RequestProtectionFilter;
import dev.flow.security.FlowCookieSerializer;
import dev.flow.user.Account;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.*;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.*;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService service;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository contexts;
    public AuthController(AuthService service,AuthenticationManager authenticationManager,SecurityContextRepository contexts) {
        this.service=service;this.authenticationManager=authenticationManager;this.contexts=contexts;
    }
    @GetMapping("/csrf") public AuthDtos.CsrfResponse csrf(CsrfToken token) { return new AuthDtos.CsrfResponse(token.getToken(),token.getHeaderName()); }
    @PostMapping("/signup") public ResponseEntity<AuthDtos.UserResponse> signup(@Valid @RequestBody AuthDtos.Signup input,HttpServletRequest req,HttpServletResponse res) {
        var account=service.signup(input);
        establish(account.getEmail(),input.password(),false,req,res);
        return ResponseEntity.status(201).body(new AuthDtos.UserResponse(AuthDtos.UserView.from(account)));
    }
    @PostMapping("/login") public AuthDtos.UserResponse login(@Valid @RequestBody AuthDtos.Login input,HttpServletRequest req,HttpServletResponse res) {
        establish(AuthService.normalizeEmail(input.email()),input.password(),Boolean.TRUE.equals(input.remember()),req,res);
        return new AuthDtos.UserResponse(AuthDtos.UserView.from(service.account(AuthService.normalizeEmail(input.email()))));
    }
    @GetMapping("/me") public AuthDtos.UserResponse me(Authentication auth) {
        return new AuthDtos.UserResponse(AuthDtos.UserView.from(service.account(auth.getName())));
    }
    @PostMapping("/logout") public Map<String,Boolean> logout(HttpServletRequest req,HttpServletResponse res,Authentication auth) {
        new SecurityContextLogoutHandler().logout(req,res,auth);
        new HttpSessionCsrfTokenRepository().saveToken(null,req,res);
        return Map.of("ok",true);
    }
    private void establish(String email,String password,boolean remember,HttpServletRequest req,HttpServletResponse res) {
        Authentication auth=authenticationManager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(email,password));
        req.getSession();req.changeSessionId();
        int seconds=remember?7*86400:86400;
        req.setAttribute(FlowCookieSerializer.MAX_AGE,seconds);
        req.getSession().setMaxInactiveInterval(seconds);
        req.getSession().setAttribute(RequestProtectionFilter.DEADLINE,System.currentTimeMillis()+seconds*1000L);
        // Rotate the CSRF token together with the authenticated session.
        new HttpSessionCsrfTokenRepository().saveToken(null,req,res);
        var context=SecurityContextHolder.createEmptyContext();context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);contexts.saveContext(context,req,res);
    }
}
