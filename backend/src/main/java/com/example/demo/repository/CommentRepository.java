package com.example.demo.repository;

import com.example.demo.domain.Comment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

@org.springframework.stereotype.Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findAllByGatheringIdOrderByCreatedAtAsc(Long gatheringId);

    long countByGatheringId(Long gatheringId);

    /** 피드 목록 조회 시 N+1 없이 모임별 댓글 수를 한 번에 집계한다. */
    @org.springframework.data.jpa.repository.Query(
            "SELECT c.gathering.id, COUNT(c) FROM Comment c WHERE c.gathering.id IN :gatheringIds GROUP BY c.gathering.id")
    List<Object[]> countByGatheringIds(@org.springframework.data.repository.query.Param("gatheringIds") Collection<Long> gatheringIds);

    @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true)
    @org.springframework.data.jpa.repository.Query("UPDATE Comment c SET c.deleted = true WHERE c.id = :id")
    void softDeleteById(@org.springframework.data.repository.query.Param("id") Long id);
}
