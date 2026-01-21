package com.wayrest.messaging;

import com.wayrest.charger.Charger;
import com.wayrest.charger.ChargerRepository;
import com.wayrest.charger.exception.ChargerNotFoundException;
import com.wayrest.common.util.SecurityUtils;
import com.wayrest.messaging.dto.*;
import com.wayrest.messaging.exception.ConversationNotFoundException;
import com.wayrest.space.Space;
import com.wayrest.space.SpaceRepository;
import com.wayrest.space.exception.SpaceNotFoundException;
import com.wayrest.user.User;
import com.wayrest.user.UserRepository;
import com.wayrest.user.exception.UserNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class MessageService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ChargerRepository chargerRepository;
    private final SpaceRepository spaceRepository;
    private final SecurityUtils securityUtils;

    @Transactional(readOnly = true)
    public List<ConversationResponse> getMyConversations() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User currentUser = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        return conversationRepository.findByParticipant(currentUser.getId())
            .stream()
            .map(conv -> toConversationResponse(conv, currentUser))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<MessageResponse> getConversationMessages(UUID conversationId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User currentUser = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        Conversation conversation = conversationRepository.findByIdAndParticipant(conversationId, currentUser.getId())
            .orElseThrow(() -> new ConversationNotFoundException("Conversation not found"));

        return messageRepository.findByConversationId(conversationId)
            .stream()
            .map(msg -> toMessageResponse(msg, currentUser))
            .toList();
    }

    @Transactional
    public MessageResponse sendMessage(SendMessageRequest request) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User sender = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        Conversation conversation;

        if (request.conversationId() != null) {
            // Existing conversation
            conversation = conversationRepository.findByIdAndParticipant(request.conversationId(), sender.getId())
                .orElseThrow(() -> new ConversationNotFoundException("Conversation not found"));
        } else {
            // New conversation - need recipient, listingId, listingType
            if (request.recipientId() == null || request.listingId() == null || request.listingType() == null) {
                throw new IllegalArgumentException("recipientId, listingId, and listingType are required for new conversations");
            }

            User recipient = userRepository.findById(request.recipientId())
                .orElseThrow(() -> new UserNotFoundException("Recipient not found"));

            if (sender.getId().equals(recipient.getId())) {
                throw new IllegalArgumentException("Cannot send message to yourself");
            }

            // Check if conversation already exists
            conversation = conversationRepository.findByParticipantsAndListing(
                sender.getId(), recipient.getId(), request.listingId(), request.listingType()
            ).orElseGet(() -> createNewConversation(sender, recipient, request.listingId(), request.listingType()));
        }

        // Create the message
        Message message = Message.builder()
            .conversation(conversation)
            .sender(sender)
            .content(request.content())
            .isRead(false)
            .build();

        Message savedMessage = messageRepository.save(message);

        // Update conversation's lastMessageAt
        conversation.setLastMessageAt(LocalDateTime.now());
        conversationRepository.save(conversation);

        log.info("Message sent: {} in conversation: {}", savedMessage.getId(), conversation.getId());

        return toMessageResponse(savedMessage, sender);
    }

    @Transactional
    public void markConversationAsRead(UUID conversationId) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User currentUser = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        // Verify user is participant
        conversationRepository.findByIdAndParticipant(conversationId, currentUser.getId())
            .orElseThrow(() -> new ConversationNotFoundException("Conversation not found"));

        int updated = messageRepository.markAsReadByConversationAndUser(conversationId, currentUser.getId());
        log.debug("Marked {} messages as read in conversation: {}", updated, conversationId);
    }

    @Transactional(readOnly = true)
    public int getUnreadCount() {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User currentUser = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        return messageRepository.countTotalUnreadByUser(currentUser.getId());
    }

    @Transactional(readOnly = true)
    public ConversationResponse getOrCreateConversation(UUID recipientId, UUID listingId, ListingType listingType) {
        String keycloakId = securityUtils.getCurrentUserIdOrThrow();
        User currentUser = userRepository.findByKeycloakId(keycloakId)
            .orElseThrow(() -> new UserNotFoundException("User not found"));

        User recipient = userRepository.findById(recipientId)
            .orElseThrow(() -> new UserNotFoundException("Recipient not found"));

        Conversation conversation = conversationRepository.findByParticipantsAndListing(
            currentUser.getId(), recipient.getId(), listingId, listingType
        ).orElse(null);

        if (conversation == null) {
            return null; // No existing conversation
        }

        return toConversationResponse(conversation, currentUser);
    }

    private Conversation createNewConversation(User participant1, User participant2, UUID listingId, ListingType listingType) {
        String listingTitle = getListingTitle(listingId, listingType);

        Conversation conversation = Conversation.builder()
            .participant1(participant1)
            .participant2(participant2)
            .listingId(listingId)
            .listingType(listingType)
            .listingTitle(listingTitle)
            .build();

        Conversation saved = conversationRepository.save(conversation);
        log.info("New conversation created: {} between {} and {} for listing: {}",
            saved.getId(), participant1.getId(), participant2.getId(), listingId);

        return saved;
    }

    private String getListingTitle(UUID listingId, ListingType listingType) {
        if (listingType == ListingType.CHARGER) {
            return chargerRepository.findById(listingId)
                .map(Charger::getTitle)
                .orElseThrow(() -> new ChargerNotFoundException("Charger not found"));
        } else {
            return spaceRepository.findById(listingId)
                .map(Space::getTitle)
                .orElseThrow(() -> new SpaceNotFoundException("Space not found"));
        }
    }

    private ConversationResponse toConversationResponse(Conversation conversation, User currentUser) {
        User otherParticipant = conversation.getParticipant1().getId().equals(currentUser.getId())
            ? conversation.getParticipant2()
            : conversation.getParticipant1();

        String lastMessage = messageRepository.findLastMessageByConversationId(conversation.getId())
            .map(Message::getContent)
            .map(content -> content.length() > 100 ? content.substring(0, 100) + "..." : content)
            .orElse(null);

        int unreadCount = messageRepository.countUnreadByConversationAndUser(conversation.getId(), currentUser.getId());

        return new ConversationResponse(
            conversation.getId(),
            otherParticipant.getId(),
            otherParticipant.getName(),
            conversation.getListingId(),
            conversation.getListingType(),
            conversation.getListingTitle(),
            lastMessage,
            conversation.getLastMessageAt(),
            unreadCount,
            conversation.getCreatedAt()
        );
    }

    private MessageResponse toMessageResponse(Message message, User currentUser) {
        return new MessageResponse(
            message.getId(),
            message.getConversation().getId(),
            message.getSender().getId(),
            message.getSender().getName(),
            message.getContent(),
            message.getIsRead(),
            message.getSender().getId().equals(currentUser.getId()),
            message.getCreatedAt()
        );
    }
}
