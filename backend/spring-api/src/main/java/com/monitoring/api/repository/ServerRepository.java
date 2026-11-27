package com.monitoring.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.monitoring.api.entity.Server;

public interface ServerRepository extends JpaRepository<Server, Long> {
    
}
