package dev.flow.security;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.net.URI;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;

public class RequestProtectionFilter extends OncePerRequestFilter {
    public static final String DEADLINE = "FLOW_AUTH_EXPIRES_AT";
    private record Attempt(int count,long reset) {}
    private final Map<String,Attempt> attempts = new ConcurrentHashMap<>();
    private final Set<String> origins = new HashSet<>();
    public RequestProtectionFilter(String origin) {
        origins.add(origin);
        var uri = URI.create(origin);
        if (uri.getScheme().equals("http") && Set.of("localhost","127.0.0.1").contains(uri.getHost())) {
            origins.add("http://" + (uri.getHost().equals("localhost") ? "127.0.0.1" : "localhost") + (uri.getPort()<0 ? "" : ":"+uri.getPort()));
        }
    }
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws ServletException,IOException {
        var session = req.getSession(false);
        if (session != null && session.getAttribute(DEADLINE) instanceof Long deadline && deadline <= System.currentTimeMillis()) {
            new SecurityContextLogoutHandler().logout(req,res,SecurityContextHolder.getContext().getAuthentication());
        }
        if (Set.of("POST","PUT","PATCH","DELETE").contains(req.getMethod())) {
            if (!origins.contains(req.getHeader("Origin"))) { reject(res,403,"요청 출처를 확인할 수 없습니다. 페이지를 새로고침해 주세요."); return; }
            var path = req.getServletPath();
            if (path.equals("/api/auth/login") || path.equals("/api/auth/signup")) {
                long time=System.currentTimeMillis();
                attempts.entrySet().removeIf(e -> e.getValue().reset()<=time);
                String key=path+":"+req.getRemoteAddr();
                Attempt current=attempts.compute(key,(k,old) -> old==null ? new Attempt(1,time+900000) : new Attempt(old.count()+1,old.reset()));
                if (current.count()>(path.endsWith("signup")?10:20)) {
                    res.setHeader("Retry-After",String.valueOf(Math.max(1,(current.reset()-time)/1000)));
                    reject(res,429,"시도가 너무 많습니다. 15분 후에 다시 시도해 주세요."); return;
                }
                if (attempts.size()>5000) attempts.remove(attempts.keySet().iterator().next());
            }
        }
        chain.doFilter(req,res);
    }
    private void reject(HttpServletResponse res,int status,String message) throws IOException {
        res.setStatus(status); res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"message\":\""+message+"\"}");
    }
}
