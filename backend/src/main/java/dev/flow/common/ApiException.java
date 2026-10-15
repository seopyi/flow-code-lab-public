package dev.flow.common;
public class ApiException extends RuntimeException {
    private final int status;
    private final String field;
    public ApiException(int status, String message, String field) { super(message); this.status=status; this.field=field; }
    public int getStatus() { return status; }
    public String getField() { return field; }
}
