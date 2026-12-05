// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import TripCard from '../components/TripCard';

describe('TripCard — 여행 완료 버튼 및 도장 상태', () => {
  afterEach(() => {
    cleanup();
  });

  it('종료일 이전 여행은 여행 완료 버튼이 비활성화된다', () => {
    const onComplete = vi.fn();
    render(
      <TripCard
        trip={{
          id: 1,
          title: '미래 제주 여행',
          destination: '제주',
          startDate: '2099-05-01',
          endDate: '2099-05-05',
          status: 'PLANNING',
        }}
        onClick={vi.fn()}
        onComplete={onComplete}
      />
    );

    const button = screen.getByRole('button', { name: /여행 완료/ });
    expect(button.disabled).toBe(true);
    expect(screen.getByText(/종료일\(2099-05-05\)부터 완료할 수 있어요/)).toBeTruthy();

    fireEvent.click(button);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('종료일이 지난 여행은 여행 완료 버튼 클릭 시 카드 이동 없이 onComplete를 호출한다', () => {
    const onClick = vi.fn();
    const onComplete = vi.fn();
    const trip = {
      id: 2,
      title: '지난 부산 여행',
      destination: '부산',
      startDate: '2020-05-01',
      endDate: '2020-05-03',
      status: 'ONGOING',
    };

    render(<TripCard trip={trip} onClick={onClick} onComplete={onComplete} />);

    const button = screen.getByRole('button', { name: /여행 완료/ });
    expect(button.disabled).toBe(false);

    fireEvent.click(button);
    expect(onComplete).toHaveBeenCalledWith(trip);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('이미 완료된 여행은 도장 발급 완료 상태를 표시하고 완료 버튼을 숨긴다', () => {
    render(
      <TripCard
        trip={{
          id: 3,
          title: '완료된 교토 여행',
          destination: '교토',
          startDate: '2020-05-01',
          endDate: '2020-05-05',
          status: 'COMPLETED',
        }}
        onClick={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    expect(screen.getByText('완료')).toBeTruthy();
    expect(screen.getByText(/여권 도장 발급 완료/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /여행 완료/ })).toBeNull();
  });
});
