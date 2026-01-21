package com.wayrest.messaging;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MessageRepository extends JpaRepository<Message, UUID> {

    @Query("""
        SELECT m FROM Message m
        WHERE m.conversation.id = :conversationId
        ORDER BY m.createdAt ASC
        """)
    List<Message> findByConversationId(@Param("conversationId") UUID conversationId);

    @Query("""
        SELECT m FROM Message m
        WHERE m.conversation.id = :conversationId
        ORDER BY m.createdAt DESC
        LIMIT 1
        """)
    Optional<Message> findLastMessageByConversationId(@Param("conversationId") UUID conversationId);

    @Query("""
        SELECT COUNT(m) FROM Message m
        WHERE m.conversation.id = :conversationId
        AND m.sender.id != :userId
        AND m.isRead = false
        """)
    int countUnreadByConversationAndUser(
        @Param("conversationId") UUID conversationId,
        @Param("userId") UUID userId
    );

    @Query("""
        SELECT COUNT(m) FROM Message m
        WHERE (m.conversation.participant1.id = :userId OR m.conversation.participant2.id = :userId)
        AND m.sender.id != :userId
        AND m.isRead = false
        """)
    int countTotalUnreadByUser(@Param("userId") UUID userId);

    @Modifying
    @Query("""
        UPDATE Message m
        SET m.isRead = true
        WHERE m.conversation.id = :conversationId
        AND m.sender.id != :userId
        AND m.isRead = false
        """)
    int markAsReadByConversationAndUser(
        @Param("conversationId") UUID conversationId,
        @Param("userId") UUID userId
    );
}
