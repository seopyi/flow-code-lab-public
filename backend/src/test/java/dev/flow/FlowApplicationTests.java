package dev.flow;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;
import java.net.*;
import java.net.http.*;
import java.util.UUID;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.time.Instant;
import dev.flow.security.PasswordUpgradeService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.scrypt.SCryptPasswordEncoder;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.core.userdetails.User;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
class FlowApplicationTests {
    @Autowired Environment environment;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder passwords;
    @Autowired PasswordUpgradeService upgrades;
    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient client = HttpClient.newBuilder().cookieHandler(new CookieManager(null,CookiePolicy.ACCEPT_ALL)).build();
    private String url(String path) { return "http://127.0.0.1:"+environment.getProperty("local.server.port")+"/api/auth/"+path; }
    private HttpResponse<String> get(String path) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url(path))).GET().build(),HttpResponse.BodyHandlers.ofString());
    }
    private HttpResponse<String> post(String path,String json,String origin,boolean csrf) throws Exception {
        var builder=HttpRequest.newBuilder(URI.create(url(path))).header("Content-Type","application/json").header("Origin",origin);
        if (csrf) {
            JsonNode token=mapper.readTree(get("csrf").body());
            builder.header(token.get("headerName").asText(),token.get("token").asText());
        }
        return client.send(builder.POST(HttpRequest.BodyPublishers.ofString(json)).build(),HttpResponse.BodyHandlers.ofString());
    }
    @Test void authenticationLifecycleOnMySql() throws Exception {
        assertTrue(environment.getProperty("spring.datasource.url").contains("/flow_test"),"Tests must use the isolated MySQL database");
        String email="auth-"+UUID.randomUUID()+"@example.test";
        String credentials="{\"email\":\""+email+"\",\"password\":\"Flow-test-2026!\"}";
        String signup="{\"name\":\"테스트 사용자\",\"email\":\""+email+"\",\"password\":\"Flow-test-2026!\",\"passwordConfirm\":\"Flow-test-2026!\"}";
        try {
            assertEquals(401,get("me").statusCode());
            assertEquals(403,post("signup",signup,"https://other.example",true).statusCode());
            assertEquals(403,post("signup",signup,"http://localhost:2005",false).statusCode());
            var created=post("signup",signup,"http://localhost:2005",true);
            assertEquals(201,created.statusCode(),created.body());
            assertTrue(created.headers().allValues("Set-Cookie").stream().anyMatch(v -> v.contains("HttpOnly") && v.contains("Max-Age=86400")));
            assertEquals("테스트 사용자",mapper.readTree(created.body()).get("user").get("name").asText());
            assertFalse(created.body().contains("password"));
            assertEquals(200,get("me").statusCode());
            assertEquals(409,post("signup",signup,"http://localhost:2005",true).statusCode());
            assertEquals(200,post("logout","{}","http://localhost:2005",true).statusCode());
            assertEquals(401,get("me").statusCode());
            assertEquals(401,post("login",credentials.replace("Flow-test-2026!","wrong-password"),"http://localhost:2005",true).statusCode());
            assertEquals(200,post("login",credentials,"http://localhost:2005",true).statusCode());
            assertEquals(200,get("me").statusCode());
            var remembered=post("login",credentials.substring(0,credentials.length()-1)+",\"remember\":true}","http://localhost:2005",true);
            assertEquals(200,remembered.statusCode());
            assertTrue(remembered.headers().allValues("Set-Cookie").stream().anyMatch(v -> v.contains("Max-Age=604800")));
            assertEquals(200,post("logout","{}","http://localhost:2005",true).statusCode());
            assertEquals(401,get("me").statusCode());
            assertEquals(1,jdbc.queryForObject("SELECT count(*) FROM users WHERE email=?",Integer.class,email));
        } finally {
            jdbc.update("DELETE FROM SPRING_SESSION WHERE PRINCIPAL_NAME=?",email);
            jdbc.update("DELETE FROM users WHERE email=?",email);
        }
    }

    @Test void legacyLoginUpgradesOnlyAfterSuccessfulAuthentication() throws Exception {
        assertTrue(environment.getProperty("spring.datasource.url").contains("/flow_test"));
        String legacy=Files.readString(Path.of("src/test/resources/node-scrypt-fixture.txt")).trim();
        String olderStandard="{scrypt}"+new SCryptPasswordEncoder(16384,8,1,64,16).encode("Flow-test-2026!");
        for (String stored : new String[] {legacy,"{flow-scrypt}"+legacy,olderStandard}) {
            String email="upgrade-"+UUID.randomUUID()+"@example.test";
            String credentials="{\"email\":\""+email+"\",\"password\":\"Flow-test-2026!\"}";
            try {
                jdbc.update("INSERT INTO users(name,email,password_hash,created_at) VALUES(?,?,?,?)",
                        "이전 검증",email,stored,Timestamp.from(Instant.now()));
                assertEquals(401,post("login",credentials.replace("Flow-test-2026!","wrong-password"),"http://localhost:2005",true).statusCode());
                assertEquals(stored,jdbc.queryForObject("SELECT password_hash FROM users WHERE email=?",String.class,email));
                var loggedIn=post("login",credentials,"http://localhost:2005",true);
                assertEquals(200,loggedIn.statusCode(),loggedIn.body());
                String upgraded=jdbc.queryForObject("SELECT password_hash FROM users WHERE email=?",String.class,email);
                assertTrue(upgraded.startsWith("{scrypt}$f0803$"));
                assertTrue(passwords.matches("Flow-test-2026!",upgraded));
                assertFalse(loggedIn.body().contains("password"));
                assertEquals(200,get("me").statusCode());
                assertEquals(200,post("logout","{}","http://localhost:2005",true).statusCode());
                assertEquals(200,post("login",credentials,"http://localhost:2005",true).statusCode());
                assertEquals(upgraded,jdbc.queryForObject("SELECT password_hash FROM users WHERE email=?",String.class,email),
                        "Current hashes must not be rehashed on every login");
                assertEquals(200,post("logout","{}","http://localhost:2005",true).statusCode());
            } finally {
                jdbc.update("DELETE FROM SPRING_SESSION WHERE PRINCIPAL_NAME=?",email);
                jdbc.update("DELETE FROM users WHERE email=?",email);
            }
        }
    }

    @Test void passwordUpgradeDoesNotOverwriteConcurrentPasswordChanges() throws Exception {
        assertTrue(environment.getProperty("spring.datasource.url").contains("/flow_test"));
        String email="race-"+UUID.randomUUID()+"@example.test";
        String original=Files.readString(Path.of("src/test/resources/node-scrypt-fixture.txt")).trim();
        String replacement=passwords.encode("replacement-test-password");
        try {
            jdbc.update("INSERT INTO users(name,email,password_hash,created_at) VALUES(?,?,?,?)",
                    "동시 변경 검증",email,original,Timestamp.from(Instant.now()));
            var stale=User.withUsername(email).password(original).roles("USER").build();
            jdbc.update("UPDATE users SET password_hash=? WHERE email=?",replacement,email);
            assertThrows(CredentialsExpiredException.class,() -> upgrades.updatePassword(stale,passwords.encode("Flow-test-2026!")));
            assertEquals(replacement,jdbc.queryForObject("SELECT password_hash FROM users WHERE email=?",String.class,email));
            // A case-only mismatch must not pass under MySQL's default case-insensitive collation.
            String caseChanged=original.toUpperCase(java.util.Locale.ROOT);
            jdbc.update("UPDATE users SET password_hash=? WHERE email=?",caseChanged,email);
            assertThrows(CredentialsExpiredException.class,() -> upgrades.updatePassword(stale,replacement));
            assertEquals(caseChanged,jdbc.queryForObject("SELECT password_hash FROM users WHERE email=?",String.class,email));
        } finally {
            jdbc.update("DELETE FROM users WHERE email=?",email);
        }
    }
}
