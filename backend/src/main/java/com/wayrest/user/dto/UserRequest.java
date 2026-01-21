package com.wayrest.user.dto;

import com.wayrest.user.UserRole;
import jakarta.validation.constraints.*;

public record UserRequest(
    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name must be less than 100 characters")
    String name,

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    String email,

    @Pattern(regexp = "^[0-9]{10}$", message = "Phone must be 10 digits")
    String phone,

    UserRole role
) {}
