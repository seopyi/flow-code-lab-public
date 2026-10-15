package dev.flow.user;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
public interface AccountRepository extends JpaRepository<Account, Long> {
    Optional<Account> findByEmail(String email);
    boolean existsByEmail(String email);
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE users SET password_hash=:nextHash WHERE email=:email "
            + "AND CAST(password_hash AS BINARY)=CAST(:previousHash AS BINARY)", nativeQuery = true)
    int updatePasswordHashIfUnchanged(@Param("email") String email,
            @Param("previousHash") String previousHash, @Param("nextHash") String nextHash);
}
