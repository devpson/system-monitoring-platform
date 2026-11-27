package com.monitoring.api.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.monitoring.api.entity.Server;
import com.monitoring.api.service.ServerService;

import jakarta.validation.Valid;


@RestController 
@RequestMapping ("/api/servers")
public class ServerController {

    private final ServerService serverService;

    public ServerController(ServerService serverService) {
        this.serverService = serverService;
    }

    @PostMapping 
    public Server registerServer(@Valid @RequestBody Server server) {
        return serverService.registerServer(server);
    }
    
    @GetMapping 
    public List<Server> getAllServers() {
        return serverService.getAllServers();
    }

    @GetMapping ("/{id}")
    public ResponseEntity<Server> getServerById(@PathVariable Long id) {
        return ResponseEntity.ok(serverService.getServerById(id));
    }

    @PutMapping ("/{id}")
    public ResponseEntity<Server> updateServer(@PathVariable Long id, @Valid @RequestBody Server updatedServer) {
        return ResponseEntity.ok(serverService.updateServer(id, updatedServer));
    }

    @DeleteMapping ("/{id}")
    public ResponseEntity<Void> deleteServer(@PathVariable Long id) {
        serverService.deleteServer(id);
        return ResponseEntity.noContent().build();  // return HTTP 204 No Content (empty response body).
    }

    @GetMapping("/test-error")
    public void testError() {
        throw new RuntimeException("Testing internal error");
    }
}
