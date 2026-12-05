import React, { useState, useEffect } from 'react';
import FeedCard from '../components/FeedCard';
import TicketCard from '../components/TicketCard';
import TripCard from '../components/TripCard';
import ChatTab from '../components/ChatTab';
import ProfileTab from '../components/ProfileTab';
import TravelInsightWidget from '../components/TravelInsightWidget';
import TicketContainer from '../components/UI/TicketContainer';
import Card from '../components/UI/Card';
import PrimaryButton from '../components/UI/PrimaryButton';
import { useUser } from '../contexts/UserContext';
import { useGatheringsViewModel } from '../viewmodels/useGatheringsViewModel';
import { useItinerariesViewModel } from '../viewmodels/useItinerariesViewModel';
import { Search, Map as MapIcon, Plus, MessageCircle, Plane } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MemberStatus } from '../constants/enums';
import { authFetch } from '../api/client';
import { completeTrip } from '../api/trips';

const Home = () => {
  const navigate = useNavigate();
  const { user: currentUser, refetch: refetchUser } = useUser();
  const {
    gatherings,
    selectedRegion,
    searchQuery,
    availableOnly,
    isLoading,
    isLoadingMore,
    hasMore,
    actions: { handleRegionChange, handleSearchQueryChange, handleAvailableOnlyChange, likeGathering, loadMoreGatherings }
  } = useGatheringsViewModel();

  // 탭 개편: '라운지' + '여행 피드' -> '둘러보기' 로 통합.
  // 이전 세션에 저장된 값이 남아 있을 수 있어 매핑해 준다.
  const [activeTab, setActiveTab] = useState(() => {
    const saved = sessionStorage.getItem('tg_activeTab');
    if (saved === '라운지' || saved === '여행 피드') return '둘러보기';
    return saved || '둘러보기';
  });
  // 둘러보기 안에서 무엇을 볼지: 전체 / 모임 / 코스
  const [discoverFilter, setDiscoverFilter] = useState('전체');

  useEffect(() => {
    sessionStorage.setItem('tg_activeTab', activeTab);
  }, [activeTab]);

  const [showOnlyHosted, setShowOnlyHosted] = useState(false);
  const regions = ['전체', '강남구', '서초구', '송파구', '마포구', '용산구', '성동구', '종로구', '부산 해운대구', '제주도'];
  const [trips, setTrips] = useState([]);
  const [completingTripId, setCompletingTripId] = useState(null);
  const [tripFeedback, setTripFeedback] = useState(null);
  const { itineraries: publicItineraries, isLoading: itinerariesLoading } = useItinerariesViewModel();
  // '내 여행' 탭은 내 것만 모아 보여준다.
  const [myItineraries, setMyItineraries] = useState([]);
  const [joinedGatherings, setJoinedGatherings] = useState([]);

  useEffect(() => {
    if (!currentUser?.email) return;
    const loadTrips = async () => {
      try {
        const res = await authFetch('/api/trips');
        if (res.ok) setTrips(await res.json());
      } catch (err) {
        console.error('Failed to fetch trips:', err);
      }
    };
    
    const loadMine = async () => {
      try {
        const [itRes, joinedRes] = await Promise.all([
          authFetch('/api/my-trips'),
          authFetch('/api/gatherings/my/joined'),
        ]);
        if (itRes.ok) setMyItineraries(await itRes.json());
        if (joinedRes.ok) setJoinedGatherings(await joinedRes.json());
      } catch (err) {
        console.error('Failed to fetch my items:', err);
      }
    };

    const refreshData = () => {
      loadTrips();
      loadMine();
      refetchUser().catch((err) => console.error('Failed to refetch user:', err));
    };
    
    refreshData();

    // Refetch when window regains focus (e.g. after coming back from edit/detail)
    window.addEventListener('focus', refreshData);
    return () => window.removeEventListener('focus', refreshData);
  }, [currentUser?.email, refetchUser]);

  const handleCompleteTrip = async (targetTrip) => {
    if (!targetTrip || completingTripId !== null) return;
    setCompletingTripId(targetTrip.id);
    setTripFeedback(null);
    try {
      const updated = await completeTrip(targetTrip.id);
      setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      await refetchUser().catch((err) => console.error('Failed to refetch user:', err));
      setTripFeedback({
        type: 'success',
        message: `'${updated.title}' 여행이 완료되어 여권에 도장이 찍혔습니다!`,
      });
    } catch (err) {
      setTripFeedback({
        type: 'error',
        message: err.message || '여행 완료 처리에 실패했습니다.',
      });
    } finally {
      setCompletingTripId(null);
    }
  };

  return (
    <div className="animate-fade" style={{ background: 'var(--bg-lite)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Premium Header with Boarding Pass Aesthetic */}
      <header className="glass home-header">
        <div className="home-header-title">
          <span className="label-orange">GATHERING TERMINAL</span>
          <h1 className="heading-l" style={{ 
            marginTop: '4px',
            wordBreak: 'keep-all',
            whiteSpace: 'nowrap',
            fontSize: 'clamp(1.5rem, 5vw, 2rem)'
          }}>{activeTab}</h1>
        </div>
        <div className="home-header-filters">
          <input 
            type="text" 
            placeholder="모임 검색..." 
            value={searchQuery || ''}
            onChange={(e) => handleSearchQueryChange(e.target.value)}
            style={{ 
              background: 'white', padding: '12px 14px', borderRadius: '16px', fontSize: '13px',
              border: '1px solid var(--border-color)', outline: 'none', flex: '1 1 100px',
              maxWidth: '150px',
              fontWeight: 600,
              color: 'var(--text-primary)'
            }}
          />
          <select 
            value={selectedRegion} 
            onChange={(e) => handleRegionChange(e.target.value)}
            style={{ 
              background: 'white', 
              padding: '12px 14px', 
              borderRadius: '16px', 
              fontSize: '13px', 
              fontWeight: 800,
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
            }}
          >
            {regions.map(r => (
              <option key={r} value={r}>{r === '전체' ? '📍 전체' : r.substring(0, 4)}</option>
            ))}
          </select>
          <button 
            title="모집 중 모임만 보기"
            onClick={() => handleAvailableOnlyChange(!availableOnly)}
            className="icon-circle" 
            style={{ 
              width: '40px', height: '40px',
              flexShrink: 0,
              background: availableOnly ? 'var(--primary-gradient)' : 'white',
              border: '1px solid var(--border-color)',
              color: availableOnly ? 'white' : 'var(--text-primary)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              transition: 'all 0.3s'
            }}
          >
            <Search size={18} />
          </button>
          <button 
            title="내가 호스트인 모임만 보기"
            onClick={() => setShowOnlyHosted(!showOnlyHosted)}
            className="icon-circle" 
            style={{ 
              width: '40px', height: '40px',
              flexShrink: 0,
              background: showOnlyHosted ? 'var(--primary-gradient)' : 'white',
              border: '1px solid var(--border-color)',
              color: showOnlyHosted ? 'white' : 'var(--text-primary)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
            }}
          >
            <Plus size={20} style={{ transform: showOnlyHosted ? 'rotate(45deg)' : 'none', transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)' }} />
          </button>
        </div>
      </header>

      {/* Primary Boarding Pass Dashboard (Light Mode) */}
      {currentUser && (
        <div style={{ padding: '0 20px', marginTop: '20px' }}>
          {(() => {
            const myUpcoming = gatherings
              .filter(g => {
                const isHost = (g.host && (typeof g.host === 'string' ? g.host === currentUser?.name : g.host?.email === currentUser?.email)) ||
                               (!g.host && g.linkedItinerary?.authorEmail === currentUser?.email);
                const isApproved = g.members?.some(m => m.user.email === currentUser?.email && (m.status === MemberStatus.APPROVED));
                return (isHost || isApproved);
              })
              .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0];

            if (!myUpcoming) return null;

            return (
              <TicketContainer
                glass={false}
                onClick={() => navigate(`/gathering/${myUpcoming.id}`)}
                topSection={
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ 
                      background: 'var(--primary-gradient)', 
                      padding: '14px 24px', 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center' 
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <MapIcon size={16} color="white" />
                        <span style={{ color: 'white', fontSize: '11px', fontWeight: 900, letterSpacing: '1.2px' }}>UPCOMING BOARDING</span>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '6px' }}>
                        <span style={{ color: 'white', fontSize: '10px', fontWeight: 900 }}>GATE {myUpcoming.id.toString().substring(0, 2)}</span>
                      </div>
                    </div>

                    <div style={{ padding: '24px 24px 0 24px' }}>
                      <div className="flex-between" style={{ gap: '10px' }}>
                        <div style={{ flex: '1 1 0%', minWidth: 0 }}>
                          <span className="label-muted">DEPARTURE</span>
                          <div style={{ 
                            fontSize: 'clamp(18px, 4vw, 24px)', 
                            fontWeight: 900, 
                            color: 'var(--text-primary)', 
                            marginTop: '4px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>SEOUL</div>
                        </div>
                        <div style={{ flex: '0 0 60px', textAlign: 'center', position: 'relative' }}>
                          <div style={{ 
                            position: 'absolute', top: '-11px', left: '50%', transform: 'translateX(-50%)',
                            background: 'white', padding: '0 6px'
                          }}>
                            <MapIcon size={18} color="var(--primary-orange)" />
                          </div>
                          <div style={{ borderTop: '2px solid #F1F5F9', marginTop: '2px' }} />
                        </div>
                        <div style={{ flex: '1 1 0%', textAlign: 'right', minWidth: 0 }}>
                          <span className="label-muted">DESTINATION</span>
                          <div style={{ 
                            fontSize: 'clamp(18px, 4vw, 24px)', 
                            fontWeight: 900, 
                            color: 'var(--text-primary)', 
                            marginTop: '4px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {myUpcoming.location?.split(' ')[0].toUpperCase() || 'TRIP'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                }
                bottomSection={
                  <div className="flex-between" style={{ paddingTop: '8px' }}>
                    <div>
                      <span className="label-muted">PASSENGER / FLIGHT</span>
                      <p className="info-value" style={{ fontSize: '16px' }}>{currentUser.name} • {myUpcoming.title}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="label-muted">BOARDING DATE</span>
                      <p className="info-value" style={{ fontSize: '16px', color: 'var(--primary-orange)' }}>
                        {myUpcoming.startDate ? new Date(myUpcoming.startDate).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </div>
                }
              />
            );
          })()}
          
          {/* AI Travel Insight Widget */}
          <div style={{ marginTop: '20px' }}>
            <TravelInsightWidget user={currentUser} />
          </div>
        </div>
      )}

      {/* Premium Navigation Tabs (Light Mode) */}
      <div style={{ 
        padding: '0 20px', 
        marginTop: '28px',
        marginBottom: '28px'
      }}>
        <nav style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '4px' }} className="hide-scrollbar">
          {/* 탭 이름만으로는 남의 것인지 내 것인지 알 수 없어 부제를 함께 보여준다. */}
          {[
            { name: '둘러보기', sub: '모두의 모임·코스' },
            { name: '내 여행', sub: '나만 보는 기록' },
            { name: '내 여권', sub: '내 스탬프' },
          ].map(({ name, sub }) => (
            <PrimaryButton
              key={name}
              onClick={() => setActiveTab(name)}
              variant={activeTab === name ? 'primary' : 'secondary'}
              style={{
                padding: '10px 20px',
                borderRadius: '16px',
                background: activeTab === name ? 'var(--text-primary)' : 'white',
                color: activeTab === name ? 'white' : 'var(--text-secondary)',
                fontWeight: 800,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                border: '1px solid var(--border-color)',
                boxShadow: activeTab === name ? '0 8px 20px rgba(15, 23, 42, 0.15)' : 'none',
                transition: 'all 0.3s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '2px',
                lineHeight: 1.2
              }}
            >
              <span style={{ fontSize: '15px' }}>{name}</span>
              <span style={{
                fontSize: '10px',
                fontWeight: 700,
                opacity: activeTab === name ? 0.75 : 0.6
              }}>{sub}</span>
            </PrimaryButton>
          ))}
        </nav>
      </div>

      <div style={{ padding: '0 20px', flex: 1 }}>
        {activeTab === '둘러보기' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* 모임과 공개 코스는 사용자 입장에서 모두 "둘러보는" 행동이라 한 피드에 담고,
                무엇을 볼지는 칩으로 고른다. */}
            <div style={{ display: 'flex', gap: '8px' }}>
              {['전체', '모임', '코스'].map(f => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDiscoverFilter(f)}
                  style={{
                    padding: '7px 16px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    border: '1px solid var(--border-color)',
                    background: discoverFilter === f ? 'var(--primary-gradient)' : 'white',
                    color: discoverFilter === f ? 'white' : 'var(--text-secondary)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {f === '모임' ? '🎫 모임' : f === '코스' ? '🗺️ 코스' : '전체'}
                </button>
              ))}
            </div>

            {isLoading ? (
              // Skeleton UI
              [...Array(3)].map((_, idx) => (
                <div key={`skeleton-${idx}`} className="ticket-skeleton" style={{ animationDelay: `${idx * 0.15}s` }} />
              ))
            ) : (() => {
              const filteredPublicItineraries = publicItineraries.filter(it => {
                const regionKey = selectedRegion === '전체' ? '' : selectedRegion.replace(/도$/, '');
                const matchesRegion = selectedRegion === '전체'
                  || (it.location && (it.location.includes(selectedRegion) || (regionKey && it.location.includes(regionKey))))
                  || (it.title && (it.title.includes(selectedRegion) || (regionKey && it.title.includes(regionKey))))
                  || (it.description && (it.description.includes(selectedRegion) || (regionKey && it.description.includes(regionKey))));
                const q = (searchQuery || '').trim().toLowerCase();
                const matchesQuery = !q
                  || (it.title || '').toLowerCase().includes(q)
                  || (it.description || '').toLowerCase().includes(q)
                  || (it.location || '').toLowerCase().includes(q);
                return matchesRegion && matchesQuery;
              });
              const matchingGatheringsCount = gatherings.filter(
                g => selectedRegion === '전체' || (g.location && g.location.includes(selectedRegion))
              ).length;

              return (
              <>
                {discoverFilter !== '코스' && gatherings.filter(g => {
                  // The QueryDSL backend already handles location, searchQuery, and availableOnly.
                  // We only apply the showOnlyHosted filter on the client side since it strictly checks current user matching.
                  const hostMatch = !showOnlyHosted || (
                    currentUser && (
                      (g.host && (
                        (typeof g.host === 'string' && g.host === currentUser.name) ||
                        (g.host.email === currentUser.email)
                      )) ||
                      (!g.host && g.linkedItinerary?.authorEmail === currentUser.email)
                    )
                  );
                  return hostMatch;
                }).map((g, idx) => (
                  <div 
                    key={g.id} 
                    onClick={() => navigate(`/gathering/${g.id}`)} 
                    style={{ cursor: 'pointer', animationDelay: `${idx * 0.1}s` }}
                    className="animate-fade"
                  >
                    <FeedCard
                      title={g.title}
                      host={typeof g.host === 'string' ? g.host : g.host?.name}
                      date={g.startDate ? `${g.startDate}${g.endDate ? ' ~ ' + g.endDate : ''}` : ''}
                      location={g.location}
                      joining={`${g.currentJoining}/${g.maxJoining}`}
                      bgImage={g.bgImageUrl}
                      pendingCount={
                        (currentUser && g.host && (
                          (typeof g.host === 'string' && g.host === currentUser.name) ||
                          (g.host.email === currentUser.email)
                        )) ? g.members?.filter(m => m.status === MemberStatus.PENDING).length || 0 : 0
                      }
                      likedByCurrentUser={g.likedByCurrentUser}
                      commentCount={g.commentCount ?? 0}
                      onLike={() => likeGathering(g.id)}
                      isStandby={!g.linkedItinerary}
                      recurrenceRule={g.recurrenceRule}
                      recurrenceDayOfWeek={g.recurrenceDayOfWeek}
                      nextOccurrence={g.nextOccurrence}
                    />

                  </div>
                ))}

                {/* 서버는 페이지 단위로 내려주므로, 그 이후 모임은 여기서 이어서 불러온다. */}
                {discoverFilter !== '코스' && gatherings.length > 0 && hasMore && (
                  <button
                    type="button"
                    onClick={loadMoreGatherings}
                    disabled={isLoadingMore}
                    style={{
                      alignSelf: 'center',
                      margin: '4px auto 12px',
                      padding: '10px 24px',
                      fontSize: '13px',
                      fontWeight: 700,
                      borderRadius: 'var(--radius-full)',
                      border: '1px solid var(--border-color)',
                      background: 'white',
                      color: 'var(--text-secondary)',
                      cursor: isLoadingMore ? 'default' : 'pointer'
                    }}
                  >
                    {isLoadingMore ? '불러오는 중...' : '더 보기'}
                  </button>
                )}

                {/* 공개 코스 — 다른 여행자들이 공개한 여정 */}
                {discoverFilter !== '모임' && filteredPublicItineraries.map((it, idx) => (
                  <div key={`it-${it.id}`} className="animate-fade" style={{ animationDelay: `${idx * 0.06}s` }}>
                    <TicketCard
                      itinerary={it}
                      onViewRoute={() => navigate(`/itinerary/${it.id}`)}
                      onEdit={() => navigate(`/itinerary/edit/${it.id}`)}
                    />
                  </div>
                ))}

                {discoverFilter === '코스' && !itinerariesLoading && filteredPublicItineraries.length === 0 && (
                  <Card glass={false} animate={true} style={{
                    textAlign: 'center', padding: '60px 24px',
                    border: '1px dashed var(--border-color)', background: 'var(--surface)'
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>🗺️</div>
                    <p style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      아직 공개된 코스가 없습니다.
                      <br />
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        내 여정을 공개하면 여기에 나타납니다.
                      </span>
                    </p>
                  </Card>
                )}

                {/* Empty State */}
                {discoverFilter !== '코스' && matchingGatheringsCount === 0 && (discoverFilter === '모임' || filteredPublicItineraries.length === 0) && (
                  <Card 
                    glass={false}
                    animate={true}
                    style={{ 
                      textAlign: 'center', 
                      padding: '80px 24px',
                      border: '1px dashed var(--border-color)',
                      marginTop: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      background: 'var(--surface)'
                    }}
                  >
                    <div style={{ 
                      width: '80px', height: '80px', 
                      margin: '0 auto 16px auto', 
                      background: 'rgba(255, 92, 0, 0.1)',
                      borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <Plane size={40} color="var(--primary-orange)" />
                    </div>
                    <h3 style={{ fontSize: '18px', fontWeight: 900, color: 'var(--text-primary)', marginBottom: '8px' }}>탑승할 항공편이 없습니다</h3>
                    <p className="text-s" style={{ color: 'var(--text-secondary)' }}>선택하신 지역에 예정된 일정이 없네요.<br/>새로운 여정을 개설해 보는 건 어떨까요?</p>
                  </Card>
                )}
              </>
              );
            })()}
          </div>
        )}

        {activeTab === '내 여행' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 900 }}>나의 여행 허브</h2>
              <PrimaryButton 
                variant="primary"
                onClick={() => navigate('/trip/create')}
                style={{ 
                  background: 'var(--text-primary)', color: 'white', 
                  padding: '8px 12px', borderRadius: '12px',
                  fontWeight: 800, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px',
                  boxShadow: 'none'
                }}>
                <Plus size={16} /> 새 여행
              </PrimaryButton>
            </div>

            {tripFeedback && (
              <div style={{
                padding: '12px 14px',
                borderRadius: '14px',
                fontSize: '13px',
                fontWeight: 700,
                background: tripFeedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
                color: tripFeedback.type === 'success' ? '#047857' : '#b91c1c',
                border: `1px solid ${tripFeedback.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}>
                <span>{tripFeedback.message}</span>
                {tripFeedback.type === 'success' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('내 여권')}
                    style={{
                      background: '#059669', color: 'white', border: 'none',
                      padding: '5px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 800,
                      cursor: 'pointer', flexShrink: 0
                    }}
                  >
                    여권 보기
                  </button>
                )}
              </div>
            )}

            {trips.map((trip) => (
              <TripCard 
                key={trip.id} 
                trip={trip} 
                onClick={() => navigate(`/trip/${trip.id}`)} 
                onComplete={handleCompleteTrip}
                completing={completingTripId === trip.id}
              />
            ))}

            {trips.length === 0 && (
              <Card 
                glass={true} 
                animate={true}
                style={{
                  textAlign: 'center', padding: '60px 24px', borderRadius: 'var(--radius-lg)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px',
                  background: 'white', border: '1px solid var(--border-color)'
                }}
              >
                <div style={{ fontSize: '48px' }}>✈️</div>
                <p style={{ fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center' }}>
                  아직 계획된 여행이 없습니다.<br />
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    새로운 여행을 만들고 일정을 채워보세요!
                  </span>
                </p>
                <PrimaryButton variant="primary" onClick={() => navigate('/trip/create')}>새 여행 만들기</PrimaryButton>
              </Card>
            )}

            {/* 내가 만든 코스 — 공개/비공개 모두 여기 모인다 */}
            {myItineraries.length > 0 && (
              <>
                <h2 style={{ fontSize: '18px', fontWeight: 900, marginTop: '12px' }}>내 코스</h2>
                {myItineraries.map(it => (
                  <TicketCard
                    key={`mine-${it.id}`}
                    itinerary={it}
                    onViewRoute={() => navigate(`/itinerary/${it.id}`)}
                    onEdit={() => navigate(`/itinerary/edit/${it.id}`)}
                  />
                ))}
              </>
            )}

            {/* 참여 중인 모임 — 승인받아 크루로 합류한 모임 */}
            {joinedGatherings.length > 0 && (
              <>
                <h2 style={{ fontSize: '18px', fontWeight: 900, marginTop: '12px' }}>참여 중인 모임</h2>
                {joinedGatherings.map(g => (
                  <div
                    key={`joined-${g.id}`}
                    onClick={() => navigate(`/gathering/${g.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <FeedCard
                      title={g.title}
                      host={typeof g.host === 'string' ? g.host : g.host?.name}
                      date={g.startDate ? `${g.startDate}${g.endDate ? ' ~ ' + g.endDate : ''}` : ''}
                      location={g.location}
                      joining={`${g.currentJoining}/${g.maxJoining}`}
                      bgImage={g.bgImageUrl}
                      likedByCurrentUser={g.likedByCurrentUser}
                      commentCount={g.commentCount ?? 0}
                      isStandby={!g.linkedItinerary}
                      recurrenceRule={g.recurrenceRule}
                      recurrenceDayOfWeek={g.recurrenceDayOfWeek}
                      nextOccurrence={g.nextOccurrence}
                    />
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {activeTab === '내 여권' && (
          <ProfileTab />
        )}
      </div>

      {activeTab === '둘러보기' && (
        <div style={{ 
          position: 'fixed', 
          bottom: '100px', 
          right: '24px', 
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          padding: '10px'
        }}>
          <PrimaryButton
            onClick={() => {
              // 무엇을 보고 있었는지에 따라 만들 대상을 정한다.
              navigate(discoverFilter === '코스' ? '/itinerary/create' : '/create');
            }}
            variant="primary"
            className="fab-button"
            style={{
              width: '64px',
              height: '64px', 
              borderRadius: '50%', 
              padding: 0,
              boxShadow: '0 12px 24px rgba(255, 92, 0, 0.4)',
              zIndex: 90,
            }}
          >
            <Plus size={32} strokeWidth={3} />
          </PrimaryButton>
        </div>
      )}

    </div>
  );
};

export default Home;
