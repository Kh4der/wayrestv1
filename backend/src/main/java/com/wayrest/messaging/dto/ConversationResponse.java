package com.wayrest.messaging.dto;

import com.wayrest.messaging.ListingType;

import java.time.LocalDateTime;
import java.util.UUID;

public record ConversationResponse(
    UUID id,
    UUID otherParticipantId,
    String otherParticipantName,
    UUID listingId,
    ListingType listingType,
    String listingTitle,
    String lastMessage,
    LocalDateTime lastMessageAt,
    int unreadCount,
    LocalDateTime createdAt
) {}
