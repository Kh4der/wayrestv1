package com.wayrest.common.exception;

import java.time.LocalDateTime;
import java.util.Map;

public record ErrorResponse(
    String message,
    String code,
    LocalDateTime timestamp,
    Map<String, String> errors
) {
    public ErrorResponse(String message, String code) {
        this(message, code, LocalDateTime.now(), null);
    }

    public ErrorResponse(String message, String code, Map<String, String> errors) {
        this(message, code, LocalDateTime.now(), errors);
    }
}
