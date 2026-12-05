package com.example.demo.dto;

import com.example.demo.domain.Trip;
import lombok.*;
import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripResponse {
    private Long id;
    private String title;
    private String destination;
    private String country;
    private LocalDate startDate;
    private LocalDate endDate;
    private String bgImageUrl;
    private String status;
    private UserResponse owner;
    private Long itineraryId;
    private int itineraryCount;
    private int packingProgress;
    private int reviewCount;

    public static TripResponse from(Trip trip) {
        if (trip == null) return null;
        int totalPacking = trip.getPackingItems() != null ? trip.getPackingItems().size() : 0;
        int checkedPacking = trip.getPackingItems() != null ?
                (int) trip.getPackingItems().stream().filter(p -> p.isChecked()).count() : 0;

        // 여행 생애주기(Lifecycle) 계산:
        // COMPLETED 는 사용자가 직접 "여행 완료"를 눌러 도장을 발급받은 상태만 인정한다.
        // 종료일이 지나더라도 자동으로 완료 처리하지 않는다.
        String calculatedStatus = trip.getStatus() != null ? trip.getStatus().name() : "PLANNING";
        if (trip.getStatus() != com.example.demo.domain.TripStatus.COMPLETED && trip.getStartDate() != null) {
            LocalDate today = LocalDate.now();
            calculatedStatus = today.isBefore(trip.getStartDate()) ? "PLANNING" : "ONGOING";
        }

        return TripResponse.builder()
                .id(trip.getId())
                .title(trip.getTitle())
                .destination(trip.getDestination())
                .country(trip.getCountry())
                .startDate(trip.getStartDate())
                .endDate(trip.getEndDate())
                .bgImageUrl(trip.getBgImageUrl())
                .status(calculatedStatus)
                .owner(UserResponse.from(trip.getOwner()))
                .itineraryId(trip.getItinerary() != null ? trip.getItinerary().getId() : null)
                .itineraryCount(trip.getItinerary() != null && trip.getItinerary().getRoutePoints() != null ?
                        trip.getItinerary().getRoutePoints().size() : 0)
                .packingProgress(totalPacking > 0 ? (checkedPacking * 100 / totalPacking) : 0)
                .reviewCount(trip.getReviews() != null ? trip.getReviews().size() : 0)
                .build();
    }
}
