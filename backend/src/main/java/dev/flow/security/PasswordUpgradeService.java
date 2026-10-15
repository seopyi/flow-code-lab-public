package dev.flow.security;

import dev.flow.user.AccountRepository;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsPasswordService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PasswordUpgradeService implements UserDetailsPasswordService {
    private final AccountRepository accounts;

    public PasswordUpgradeService(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @Override
    @Transactional
    public UserDetails updatePassword(UserDetails user, String newPassword) {
        // The provider already verified the raw password and encoded the replacement.
        // Compare the exact previous hash so a concurrent password change is preserved.
        int updated = accounts.updatePasswordHashIfUnchanged(
                user.getUsername(), user.getPassword(), newPassword);
        if (updated != 1) {
            throw new CredentialsExpiredException("Credentials changed during authentication; retry login");
        }
        return User.withUserDetails(user).password(newPassword).build();
    }
}
