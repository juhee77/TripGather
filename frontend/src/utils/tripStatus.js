export const TRIP_STATUS_LABELS = {
  PLANNING: '계획 중',
  ONGOING: '여행 중',
  COMPLETED: '완료',
};

export const TRIP_STATUS_COLORS = {
  PLANNING: '#3b82f6',
  ONGOING: '#f59e0b',
  COMPLETED: '#10b981',
};

/**
 * 브라우저 로컬 타임존 기준 오늘 날짜(YYYY-MM-DD)를 반환한다.
 * toISOString()은 UTC 기준이라 한국(UTC+9) 오전 시간대에 전날로 밀릴 수 있어 로컬 연·월·일을 직접 조합한다.
 */
export function getLocalTodayIso(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 여행 완료 버튼의 활성화 여부와 차단 사유를 계산한다.
 * - 이미 COMPLETED 상태이면 완료 불가
 * - 종료일(endDate)이 설정되어 있고 오늘보다 미래이면 완료 불가
 */
export function getTripCompletionState(trip, todayIso = getLocalTodayIso()) {
  if (!trip) {
    return { canComplete: false, reason: 'missing_trip', message: '' };
  }
  if (trip.status === 'COMPLETED') {
    return {
      canComplete: false,
      reason: 'already_completed',
      message: '여행 완료 · 여권 도장 발급됨',
    };
  }
  if (trip.endDate && todayIso < trip.endDate) {
    return {
      canComplete: false,
      reason: 'before_end_date',
      message: `종료일(${trip.endDate})부터 완료할 수 있어요`,
    };
  }
  return {
    canComplete: true,
    reason: null,
    message: '여행을 마치고 여권 도장을 받아보세요',
  };
}
