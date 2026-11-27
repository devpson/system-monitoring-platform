package com.monitoring.api.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;


@RestController 
@RequestMapping ("/api/admin")
public class AdminController {

    @GetMapping("/test")
    public Map<String, String> testAdminAccess() {
        return Map.of("message", "Admin access granted!");
    }
    

}