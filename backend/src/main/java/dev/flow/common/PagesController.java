package dev.flow.common;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
@Controller
public class PagesController {
    @GetMapping({"/","/login","/signup","/app"})
    public String page() { return "forward:/index.html"; }
}
