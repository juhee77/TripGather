package com.example.demo.service;

import com.example.demo.domain.PointTransaction;
import com.example.demo.domain.Stamp;
import com.example.demo.domain.User;
import com.example.demo.repository.PointTransactionRepository;
import com.example.demo.repository.StampRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.exception.CustomException;
import com.example.demo.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PointService {

    private final UserRepository userRepository;
    private final PointTransactionRepository pointTransactionRepository;
    private final StampRepository stampRepository;

    /** 스탬프 없이 포인트만 적립·차감한다. */
    @Transactional
    public void addPoints(Long userId, int amount, int stampsToAdd, String description) {
        addPoints(userId, amount, stampsToAdd, description, null);
    }

    @Transactional
    public void addPoints(Long userId, int amount, int stampsToAdd, String description, StampGrant stampGrant) {
        if (userId == null) {
            throw new CustomException(ErrorCode.USER_NOT_FOUND, "사용자 ID가 올바르지 않습니다.");
        }
        User user = userRepository.findByIdWithPessimisticLock(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND, "사용자를 찾을 수 없습니다."));

        if (amount == 0 && stampsToAdd == 0) {
            throw new CustomException(ErrorCode.INVALID_INPUT_VALUE, "적립 또는 차감할 포인트/스탬프를 입력해주세요.");
        }
        if (user.getPoints() + amount < 0) {
            throw new CustomException(ErrorCode.INVALID_INPUT_VALUE, "잔액이 부족합니다.");
        }
        String txDescription = (description != null && !description.isBlank()) ? description.trim() : "포인트 내역";

        user.setPoints(user.getPoints() + amount);
        if (stampsToAdd > 0) {
            user.setStampsCount(user.getStampsCount() + stampsToAdd);

            Stamp stamp = Stamp.builder()
                    .user(user)
                    .gatheringId(stampGrant != null ? stampGrant.gatheringId() : null)
                    .itineraryId(stampGrant != null ? stampGrant.itineraryId() : null)
                    .tripId(stampGrant != null ? stampGrant.tripId() : null)
                    .occurrenceDate(stampGrant != null ? stampGrant.occurrenceDate() : null)
                    .title(txDescription)
                    .stampImageUrl(stampGrant != null ? stampGrant.imageUrl() : null)
                    .build();
            stampRepository.save(stamp);
        }

        if (amount != 0) {
            PointTransaction tx = PointTransaction.of(user, amount, txDescription);
            pointTransactionRepository.save(tx);
        }
    }

    @Transactional(readOnly = true)
    public java.util.List<com.example.demo.dto.PointTransactionResponse> getUserPointTransactions(String userEmail) {
        return getUserPointTransactions(userEmail, null);
    }

    @Transactional(readOnly = true)
    public java.util.List<com.example.demo.dto.PointTransactionResponse> getUserPointTransactions(String userEmail, String type) {
        if (userEmail == null || userEmail.isBlank()) {
            throw new CustomException(ErrorCode.INVALID_INPUT_VALUE, "유저 이메일 정보가 올바르지 않습니다.");
        }
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new CustomException(ErrorCode.USER_NOT_FOUND, "사용자를 찾을 수 없습니다."));

        java.util.List<PointTransaction> transactions;
        if ("EARN".equalsIgnoreCase(type)) {
            transactions = pointTransactionRepository.findByUserIdAndTransactionTypeOrderByCreatedAtDesc(user.getId(), "EARN");
        } else if ("USE".equalsIgnoreCase(type)) {
            transactions = pointTransactionRepository.findByUserIdAndTransactionTypeOrderByCreatedAtDesc(user.getId(), "USE");
        } else {
            transactions = pointTransactionRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        }

        return transactions.stream()
                .map(com.example.demo.dto.PointTransactionResponse::from)
                .collect(java.util.stream.Collectors.toList());
    }
}
