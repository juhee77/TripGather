import React from 'react';
import { MapPin, Calendar, CheckCircle, Star, ChevronRight, Award, Lock } from 'lucide-react';
import { TRIP_STATUS_LABELS, TRIP_STATUS_COLORS, getTripCompletionState } from '../utils/tripStatus';

const TripCard = ({ trip, onClick, onComplete, completing = false }) => {
  const statusLabel = TRIP_STATUS_LABELS[trip.status] || trip.status;
  const statusColor = TRIP_STATUS_COLORS[trip.status] || '#94a3b8';
  const completionState = getTripCompletionState(trip);

  const handleCompleteClick = (e) => {
    e.stopPropagation();
    if (!completionState.canComplete || completing || !onComplete) return;
    onComplete(trip);
  };

  return (
    <div
      onClick={onClick}
      style={{
        background: 'white',
        borderRadius: '20px',
        overflow: 'hidden',
        border: '1px solid var(--border-color)',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
      }}
      className="animate-fade"
      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
    >
      {/* Cover Image */}
      <div style={{
        height: '120px',
        background: trip.bgImageUrl
          ? `url(${trip.bgImageUrl}) center/cover`
          : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        position: 'relative'
      }}>
        <span style={{
          position: 'absolute', top: '12px', left: '12px',
          background: statusColor, color: 'white',
          padding: '4px 12px', borderRadius: '20px',
          fontSize: '11px', fontWeight: 800
        }}>
          {statusLabel}
        </span>
      </div>

      {/* Content */}
      <div style={{ padding: '16px 20px' }}>
        <h3 style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-primary)', marginBottom: '8px' }}>
          {trip.title}
        </h3>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
          {trip.destination && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>
              <MapPin size={14} /> {trip.destination}
            </span>
          )}
          {trip.startDate && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>
              <Calendar size={14} /> {trip.startDate}{trip.endDate ? ` ~ ${trip.endDate}` : ''}
            </span>
          )}
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary-orange)' }}>
            📋 일정 {trip.itineraryCount || 0}개
          </span>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#10b981' }}>
            <CheckCircle size={12} style={{ marginRight: '2px' }} />
            준비물 {trip.packingProgress || 0}%
          </span>
          {trip.reviewCount > 0 && (
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>
              <Star size={12} style={{ marginRight: '2px' }} />
              리뷰 {trip.reviewCount}
            </span>
          )}
          <ChevronRight size={16} color="var(--text-sub)" style={{ marginLeft: 'auto' }} />
        </div>

        {/* Completion Action / Stamp Status */}
        {(onComplete || trip.status === 'COMPLETED') && (
          <div style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px dashed var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}>
            {trip.status === 'COMPLETED' ? (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontWeight: 800,
                color: '#059669',
              }}>
                <Award size={15} />
                여권 도장 발급 완료
              </span>
            ) : (
              <>
                <span style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}>
                  {!completionState.canComplete && <Lock size={13} />}
                  {completionState.message}
                </span>
                <button
                  type="button"
                  onClick={handleCompleteClick}
                  disabled={!completionState.canComplete || completing}
                  style={{
                    background: completionState.canComplete ? 'var(--primary-gradient)' : '#e2e8f0',
                    color: completionState.canComplete ? 'white' : '#94a3b8',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '7px 12px',
                    fontSize: '12px',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: completionState.canComplete && !completing ? 'pointer' : 'not-allowed',
                    flexShrink: 0,
                  }}
                >
                  <Award size={14} />
                  {completing ? '처리 중...' : '여행 완료'}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TripCard;
