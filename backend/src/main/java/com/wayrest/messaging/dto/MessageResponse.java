package com.wayrest.messaging.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record MessageResponse(
    UUID id,
    UUID conversationId,
    UUID senderId,
    String senderName,
    String content,
    Boolean isRead,
    Boolean isOwnMessage,
    LocalDateTime createdAt
) {}
