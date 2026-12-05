import { describe, it, expect } from 'vitest';
import { getLocalTodayIso, getTripCompletionState } from '../utils/tripStatus';

describe('tripStatus', () => {
  it('formats local date as YYYY-MM-DD', () => {
    const sample = new Date(2026, 9, 5, 1, 30, 0); // 2026-10-05 01:30 local
    expect(getLocalTodayIso(sample)).toBe('2026-10-05');
  });

  it('blocks completion before endDate', () => {
    const state = getTripCompletionState(
      { id: 1, status: 'ONGOING', endDate: '2026-10-10' },
      '2026-10-09'
    );
    expect(state.canComplete).toBe(false);
    expect(state.reason).toBe('before_end_date');
    expect(state.message).toContain('2026-10-10');
  });

  it('allows completion on endDate', () => {
    const state = getTripCompletionState(
      { id: 1, status: 'ONGOING', endDate: '2026-10-10' },
      '2026-10-10'
    );
    expect(state.canComplete).toBe(true);
    expect(state.reason).toBeNull();
  });

  it('allows completion after endDate', () => {
    const state = getTripCompletionState(
      { id: 1, status: 'PLANNING', endDate: '2026-10-10' },
      '2026-10-12'
    );
    expect(state.canComplete).toBe(true);
  });

  it('allows completion when endDate is omitted', () => {
    const state = getTripCompletionState(
      { id: 1, status: 'PLANNING', endDate: null },
      '2026-10-12'
    );
    expect(state.canComplete).toBe(true);
  });

  it('blocks duplicate completion when already COMPLETED', () => {
    const state = getTripCompletionState(
      { id: 1, status: 'COMPLETED', endDate: '2026-10-01' },
      '2026-10-12'
    );
    expect(state.canComplete).toBe(false);
    expect(state.reason).toBe('already_completed');
  });
});
