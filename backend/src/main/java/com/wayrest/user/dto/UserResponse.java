package com.wayrest.user.dto;

import com.wayrest.user.UserRole;
import java.time.LocalDateTime;
import java.util.UUID;

public record UserResponse(
    UUID id,
    String keycloakId,
    String name,
    String email,
    String phone,
    UserRole role,
    LocalDateTime createdAt
) {}
