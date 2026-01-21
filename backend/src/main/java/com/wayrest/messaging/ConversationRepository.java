package com.wayrest.messaging;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    @Query("""
        SELECT c FROM Conversation c
        WHERE (c.participant1.id = :userId OR c.participant2.id = :userId)
        ORDER BY c.lastMessageAt DESC NULLS LAST, c.createdAt DESC
        """)
    List<Conversation> findByParticipant(@Param("userId") UUID userId);

    @Query("""
        SELECT c FROM Conversation c
        WHERE ((c.participant1.id = :user1Id AND c.participant2.id = :user2Id)
            OR (c.participant1.id = :user2Id AND c.participant2.id = :user1Id))
        AND c.listingId = :listingId
        AND c.listingType = :listingType
        """)
    Optional<Conversation> findByParticipantsAndListing(
        @Param("user1Id") UUID user1Id,
        @Param("user2Id") UUID user2Id,
        @Param("listingId") UUID listingId,
        @Param("listingType") ListingType listingType
    );

    @Query("""
        SELECT c FROM Conversation c
        WHERE c.id = :conversationId
        AND (c.participant1.id = :userId OR c.participant2.id = :userId)
        """)
    Optional<Conversation> findByIdAndParticipant(
        @Param("conversationId") UUID conversationId,
        @Param("userId") UUID userId
    );
}
