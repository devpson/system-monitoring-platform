package com.monitoring.api.service;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import com.monitoring.api.entity.Server;
import com.monitoring.api.exception.ResourceNotFoundException;
import com.monitoring.api.repository.ServerRepository;

@Service 
public class ServerService {

    private final ServerRepository serverRepository;

    public ServerService(ServerRepository serverRepository) {
        this.serverRepository = serverRepository;
    }

    @PreAuthorize("hasRole(\"ADMIN\")")
    public Server registerServer(Server server) {
        return serverRepository.save(server);
    }

    public List<Server> getAllServers() {
        return serverRepository.findAll();
    }

    public Server getServerById(Long id) {
        return serverRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("\"Server not found with ID: \"" + id));
    }

    @PreAuthorize("hasRole(\"ADMIN\")")
    public Server updateServer(Long id, Server updatedServer) {
        Server server = serverRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Server not found with ID: " + id));

        server.setName(updatedServer.getName());
        server.setHostname(updatedServer.getHostname());
        server.setIpAddress(updatedServer.getIpAddress());
        server.setOperatingSystem(updatedServer.getOperatingSystem());

        return serverRepository.save(server);
    }

    @PreAuthorize ("hasRole(\"ADMIN\")")
    public void deleteServer(Long id) {
        Server server = serverRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Server not found with ID: " + id));
        serverRepository.delete(server);
    }
    
}
