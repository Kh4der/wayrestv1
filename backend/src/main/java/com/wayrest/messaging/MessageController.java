package com.wayrest.messaging;

import com.wayrest.messaging.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/messages")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;

    /**
     * Get all conversations for the current user
     */
    @GetMapping("/conversations")
    public ResponseEntity<List<ConversationResponse>> getMyConversations() {
        return ResponseEntity.ok(messageService.getMyConversations());
    }

    /**
     * Get messages in a specific conversation
     */
    @GetMapping("/conversations/{conversationId}")
    public ResponseEntity<List<MessageResponse>> getConversationMessages(
            @PathVariable UUID conversationId) {
        return ResponseEntity.ok(messageService.getConversationMessages(conversationId));
    }

    /**
     * Send a message (creates conversation if needed)
     */
    @PostMapping
    public ResponseEntity<MessageResponse> sendMessage(@Valid @RequestBody SendMessageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(messageService.sendMessage(request));
    }

    /**
     * Mark all messages in a conversation as read
     */
    @PutMapping("/conversations/{conversationId}/read")
    public ResponseEntity<Void> markConversationAsRead(@PathVariable UUID conversationId) {
        messageService.markConversationAsRead(conversationId);
        return ResponseEntity.noContent().build();
    }

    /**
     * Get unread message count for badge display
     */
    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Integer>> getUnreadCount() {
        int count = messageService.getUnreadCount();
        return ResponseEntity.ok(Map.of("count", count));
    }

    /**
     * Check if a conversation exists for a specific listing
     */
    @GetMapping("/check")
    public ResponseEntity<ConversationResponse> checkConversation(
            @RequestParam UUID recipientId,
            @RequestParam UUID listingId,
            @RequestParam ListingType listingType) {
        ConversationResponse response = messageService.getOrCreateConversation(recipientId, listingId, listingType);
        if (response == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(response);
    }
}
