package dev.flow.auth;
import jakarta.validation.constraints.*;
import dev.flow.user.Account;
import java.time.Instant;

public final class AuthDtos {
    private AuthDtos() {}
    public record Signup(
        @NotBlank(message="이름을 입력해 주세요") @Size(min=2,max=40,message="이름은 2~40자로 입력해 주세요.") String name,
        @NotBlank(message="이메일을 입력해 주세요.") @Email(message="올바른 이메일 주소를 입력해 주세요.") @Pattern(regexp="^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",message="올바른 이메일 주소를 입력해 주세요.") @Size(max=254,message="이메일은 254자 이내로 입력해 주세요.") String email,
        @NotNull(message="비밀번호를 입력해 주세요.") @Size(min=8,max=128,message="비밀번호는 8~128자로 입력해 주세요.") String password,
        @NotNull(message="비밀번호 확인을 입력해 주세요.") String passwordConfirm
    ) {
        public Signup { if (name != null) name=name.trim(); if (email != null) email=email.trim(); }
    }
    public record Login(
        @NotBlank(message="이메일을 입력해 주세요.") @Email(message="올바른 이메일 주소를 입력해 주세요.") @Pattern(regexp="^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",message="올바른 이메일 주소를 입력해 주세요.") @Size(max=254,message="이메일은 254자 이내로 입력해 주세요.") String email,
        @NotNull(message="비밀번호를 입력해 주세요.") @Size(min=8,max=128,message="비밀번호는 8~128자로 입력해 주세요.") String password,
        Boolean remember
    ) {
        public Login { if (email != null) email=email.trim(); }
    }
    public record UserView(Long id, String name, String email, Instant createdAt) {
        public static UserView from(Account account) {
            return new UserView(account.getId(), account.getName(), account.getEmail(), account.getCreatedAt());
        }
    }
    public record UserResponse(UserView user) {}
    public record CsrfResponse(String token, String headerName) {}
}
