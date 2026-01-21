package com.wayrest.messaging.dto;

import com.wayrest.messaging.ListingType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record SendMessageRequest(
    UUID conversationId,  // If existing conversation
    UUID recipientId,     // If new conversation
    UUID listingId,       // If new conversation
    ListingType listingType, // If new conversation

    @NotBlank(message = "Message content is required")
    @Size(max = 2000, message = "Message cannot exceed 2000 characters")
    String content
) {}
