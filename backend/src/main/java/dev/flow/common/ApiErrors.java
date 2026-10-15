package dev.flow.common;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.AuthenticationException;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestControllerAdvice
public class ApiErrors {
    private static final Logger log = LoggerFactory.getLogger(ApiErrors.class);
    @ExceptionHandler(ApiException.class)
    ResponseEntity<?> domain(ApiException ex) {
        return ResponseEntity.status(ex.getStatus()).body(ex.getField()==null ? Map.of("message",ex.getMessage()) : Map.of("message",ex.getMessage(),"field",ex.getField()));
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<?> validation(MethodArgumentNotValidException ex) {
        var field = ex.getBindingResult().getFieldErrors().getFirst();
        return ResponseEntity.badRequest().body(Map.of("message",field.getDefaultMessage(),"field",field.getField()));
    }
    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<?> unauthorized(AuthenticationException ex) {
        return ResponseEntity.status(401).body(Map.of("message","이메일 또는 비밀번호가 올바르지 않습니다."));
    }
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<?> duplicate(DataIntegrityViolationException ex) {
        return ResponseEntity.status(409).body(Map.of("message","이미 가입된 이메일입니다. 로그인해 주세요.","field","email"));
    }
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<?> malformed(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(Map.of("message","입력 내용을 확인해 주세요."));
    }
    @ExceptionHandler(Exception.class)
    ResponseEntity<?> unexpected(Exception ex) {
        // Log only the exception class; request credentials must not appear in logs.
        log.error("Request failed: {}", ex.getClass().getSimpleName());
        return ResponseEntity.internalServerError().body(Map.of("message","잠시 문제가 발생했습니다. 다시 시도해 주세요."));
    }
}
