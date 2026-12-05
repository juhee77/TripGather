package com.example.demo.repository;

import com.example.demo.config.QueryDslConfig;
import com.example.demo.domain.Comment;
import com.example.demo.domain.Gathering;
import com.example.demo.domain.User;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.context.annotation.Import;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@Import(QueryDslConfig.class)
class CommentRepositoryTest {

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private CommentRepository commentRepository;

    @Test
    @DisplayName("모임별 댓글 수를 배치 집계할 때 삭제된 댓글은 제외된다")
    void countByGatheringIds_ExcludesSoftDeletedComments() {
        User host = User.builder().name("Host").email("host@test.com").password("pass").build();
        entityManager.persist(host);

        Gathering g1 = Gathering.builder().title("G1").location("Seoul").host(host).build();
        Gathering g2 = Gathering.builder().title("G2").location("Busan").host(host).build();
        Gathering g3 = Gathering.builder().title("G3").location("Jeju").host(host).build();
        entityManager.persist(g1);
        entityManager.persist(g2);
        entityManager.persist(g3);

        Comment c1 = Comment.builder().gathering(g1).author("User1").content("댓글 1").build();
        Comment c2 = Comment.builder().gathering(g1).author("User2").content("댓글 2").build();
        Comment c3Deleted = Comment.builder().gathering(g1).author("User3").content("삭제될 댓글").build();
        Comment c4 = Comment.builder().gathering(g2).author("User1").content("G2 댓글").build();
        entityManager.persist(c1);
        entityManager.persist(c2);
        entityManager.persist(c3Deleted);
        entityManager.persist(c4);
        entityManager.flush();

        commentRepository.softDeleteById(c3Deleted.getId());
        entityManager.clear();

        List<Object[]> rows = commentRepository.countByGatheringIds(List.of(g1.getId(), g2.getId(), g3.getId()));
        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : rows) {
            counts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }

        assertThat(counts.getOrDefault(g1.getId(), 0L)).isEqualTo(2L);
        assertThat(counts.getOrDefault(g2.getId(), 0L)).isEqualTo(1L);
        assertThat(counts.getOrDefault(g3.getId(), 0L)).isEqualTo(0L);
        assertThat(commentRepository.countByGatheringId(g1.getId())).isEqualTo(2L);
    }
}
