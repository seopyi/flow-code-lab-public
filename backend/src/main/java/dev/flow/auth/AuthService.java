package dev.flow.auth;
import dev.flow.user.*;
import dev.flow.common.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Locale;

@Service
public class AuthService {
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    public AuthService(AccountRepository accounts, PasswordEncoder passwords) { this.accounts=accounts; this.passwords=passwords; }
    public static String normalizeEmail(String email) { return email.trim().toLowerCase(Locale.ROOT); }
    @Transactional
    public Account signup(AuthDtos.Signup input) {
        String name = input.name().trim();
        if (name.length()<2 || name.length()>40) throw new ApiException(400,"이름은 2~40자로 입력해 주세요.","name");
        if (!input.password().equals(input.passwordConfirm())) throw new ApiException(400,"비밀번호가 일치하지 않습니다.","passwordConfirm");
        String email = normalizeEmail(input.email());
        if (accounts.existsByEmail(email)) throw new ApiException(409,"이미 가입된 이메일입니다. 로그인해 주세요.","email");
        return accounts.saveAndFlush(new Account(name,email,passwords.encode(input.password())));
    }
    @Transactional(readOnly=true)
    public Account account(String email) {
        return accounts.findByEmail(email).orElseThrow(() -> new ApiException(401,"로그인이 필요합니다.",null));
    }
}
