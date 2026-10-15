package dev.flow.security;
import org.springframework.session.web.http.DefaultCookieSerializer;

public class FlowCookieSerializer extends DefaultCookieSerializer {
    public static final String MAX_AGE = "FLOW_COOKIE_MAX_AGE";
    public FlowCookieSerializer(boolean secure) {
        setCookieName("FLOW_SESSION"); setCookiePath("/");
        setUseHttpOnlyCookie(true); setSameSite("Lax"); setUseSecureCookie(secure);
        setCookieMaxAge(86400);
    }
    @Override public void writeCookieValue(CookieValue value) {
        if (!value.getCookieValue().isEmpty() && value.getRequest().getAttribute(MAX_AGE) instanceof Integer seconds) {
            value.setCookieMaxAge(seconds);
        }
        super.writeCookieValue(value);
    }
}
