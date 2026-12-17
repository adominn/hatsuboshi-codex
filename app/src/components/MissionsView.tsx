import { Image } from 'expo-image';
import { CheckCircle2, Circle, Clock, RotateCcw } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ChipRail, FilterChip, SegmentedControl } from './SegmentedControl';
import { useApp } from '../context/AppContext';
import { pickLangText, resolvePackImage } from '../data/assets';
import { EVENTS, MISSIONS } from '../data/catalog';
import { NavigationActions } from '../types/navigation';

function getNextJstResetCountdown(): string {
  const now = new Date();
  // Next 05:00 JST = 20:00 UTC
  const next = new Date(now);
  next.setUTCHours(20, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setUTCDate(next.getUTCDate() + 1);
  }
  const diffMin = Math.max(1, Math.floor((next.getTime() - now.getTime()) / 60000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return `${hrs}h ${mins}m`;
}

export function MissionsView({ nav }: { nav: NavigationActions }) {
  const { settings, theme, missionChecks, toggleMission, resetMissions } = useApp();
  const [scope, setScope] = useState<'daily' | 'weekly' | 'event'>('daily');
  const [selectedEventId, setSelectedEventId] = useState<string>(() => EVENTS[0]?.id || '');
  const [eventSearch, setEventSearch] = useState('');

  const items = scope === 'daily' ? MISSIONS.daily : MISSIONS.weekly;
  const milestones = scope === 'daily' ? MISSIONS.dailyMilestones : MISSIONS.weeklyMilestones;
  const checkMap = scope === 'daily' ? missionChecks.daily : missionChecks.weekly;

  const { doneCount, earnedPts, maxMilestonePts } = useMemo(() => {
    let done = 0;
    let pts = 0;
    for (const m of items) {
      if (checkMap[m.id]) {
        done += 1;
        pts += m.points || 20;
      }
    }
    const maxPts = milestones.length > 0 ? milestones[milestones.length - 1].points : 100;
    return { doneCount: done, earnedPts: Math.min(pts, maxPts), maxMilestonePts: maxPts };
  }, [items, checkMap, milestones]);

  const pct = maxMilestonePts > 0 ? Math.min(100, Math.round((earnedPts / maxMilestonePts) * 100)) : 0;
  const resetText = useMemo(() => getNextJstResetCountdown(), []);

  // Filtered Story Events for the Event Missions tab
  const selectableEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    if (!q) return EVENTS.slice(0, 12);
    return EVENTS.filter(
      (ev) =>
        ev.nameEn.toLowerCase().includes(q) ||
        ev.nameJp.toLowerCase().includes(q) ||
        ev.type.toLowerCase().includes(q),
    ).slice(0, 16);
  }, [eventSearch]);

  const activeEvent = useMemo(
    () => EVENTS.find((e) => e.id === selectedEventId) || selectableEvents[0] || EVENTS[0],
    [selectedEventId, selectableEvents],
  );
  const eventMissions = activeEvent?.missions || [];
  const eventDoneCount = eventMissions.filter((m) => missionChecks.event[`${activeEvent?.id}:${m.id}`]).length;
  const eventBannerUri = activeEvent ? resolvePackImage(settings.hdPackBaseUrl, activeEvent.hdBannerPath, '') : '';

  return (
    <View style={{ gap: 11 }}>
      {/* Scope Switcher: Daily · Weekly · Event */}
      <SegmentedControl
        value={scope}
        onChange={setScope}
        options={[
          {
            value: 'daily',
            label: `Daily (${MISSIONS.daily.filter((m) => missionChecks.daily[m.id]).length}/${MISSIONS.daily.length})`,
          },
          {
            value: 'weekly',
            label: `Weekly (${MISSIONS.weekly.filter((m) => missionChecks.weekly[m.id]).length}/${MISSIONS.weekly.length})`,
          },
          { value: 'event', label: 'Event' },
        ]}
      />

      {scope === 'event' && activeEvent ? (
        <>
          {/* Pick Event (Current & Past Story Events) */}
          <TextInput
            value={eventSearch}
            onChangeText={setEventSearch}
            placeholder="Search Story Events..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.searchInput,
              { backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
            ]}
          />
          <ChipRail>
            {selectableEvents.map((ev, idx) => {
              const label = pickLangText(settings.lang, ev.nameEn, ev.nameJp);
              return (
                <FilterChip
                  key={ev.id}
                  label={`${idx === 0 && !eventSearch ? 'Latest · ' : ''}${label.slice(0, 22)}${label.length > 22 ? '…' : ''}`}
                  active={ev.id === activeEvent.id}
                  onPress={() => setSelectedEventId(ev.id)}
                />
              );
            })}
          </ChipRail>

          {/* Active Event Header Banner Card */}
          <Pressable
            onPress={() => nav.push({ name: 'event', id: activeEvent.id })}
            style={[styles.eventCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
          >
            {eventBannerUri ? (
              <Image source={{ uri: eventBannerUri }} style={styles.eventBanner} contentFit="cover" cachePolicy="memory-disk" />
            ) : null}
            <View style={{ padding: 12, gap: 4 }}>
              <View style={styles.headRow}>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: '800', color: theme.textPrimary }} numberOfLines={2}>
                  {pickLangText(settings.lang, activeEvent.nameEn, activeEvent.nameJp)}
                </Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>Details →</Text>
              </View>
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                {activeEvent.type} · {eventDoneCount} of {eventMissions.length} missions checked
              </Text>
              <View style={[styles.barTrack, { backgroundColor: theme.surfaceElevated, marginTop: 4 }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${eventMissions.length > 0 ? Math.round((eventDoneCount / eventMissions.length) * 100) : 0}%`,
                      backgroundColor: theme.brand,
                    },
                  ]}
                />
              </View>
            </View>
          </Pressable>

          {/* Interactive Event Mission Checklist */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 0, paddingVertical: 6 }]}>
            <View style={[styles.headRow, { paddingHorizontal: 4, paddingVertical: 6 }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textMuted }}>
                EVENT MISSIONS ({eventMissions.length})
              </Text>
              {eventDoneCount > 0 ? (
                <Pressable onPress={() => resetMissions('event')} style={styles.resetBtn}>
                  <RotateCcw size={12} color={theme.textSecondary} />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textSecondary }}>Clear</Text>
                </Pressable>
              ) : null}
            </View>
            {eventMissions.map((m, idx) => {
              const key = `${activeEvent.id}:${m.id}`;
              const checked = Boolean(missionChecks.event[key]);
              const title = pickLangText(settings.lang, m.titleEn, m.titleJp);
              const subJp = settings.lang === 'both' && m.titleJp && m.titleJp !== m.titleEn ? m.titleJp : null;
              return (
                <Pressable
                  key={key}
                  onPress={() => toggleMission('event', key)}
                  style={[
                    styles.missionRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline },
                  ]}
                >
                  {checked ? <CheckCircle2 size={20} color={theme.pos} /> : <Circle size={20} color={theme.borderControl} />}
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: checked ? theme.textMuted : theme.textPrimary,
                        textDecorationLine: checked ? 'line-through' : 'none',
                      }}
                    >
                      {title}
                    </Text>
                    {subJp ? (
                      <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
                        {subJp}
                      </Text>
                    ) : null}
                  </View>
                  {m.reward ? (
                    <View style={[styles.ptPill, { backgroundColor: checked ? theme.posTint : theme.brandTint, maxWidth: 108 }]}>
                      <Text
                        style={{ fontSize: 10, fontWeight: '800', color: checked ? theme.pos : theme.brandInk }}
                        numberOfLines={1}
                      >
                        {m.reward}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </>
      ) : (
        <>
          {/* Progress & Reset Summary Card (Daily / Weekly) */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.headRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                  {scope === 'daily' ? 'Daily Mission Points' : 'Weekly Mission Points'}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  <Clock size={12} color={theme.textMuted} />
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                    {scope === 'daily'
                      ? `Resets in ${resetText} (05:00 JST)`
                      : 'Resets Monday 05:00 JST'}
                  </Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: theme.brandInk }}>
                  {earnedPts} / {maxMilestonePts}
                </Text>
                <Text style={{ fontSize: 10.5, color: theme.textMuted }}>{doneCount} of {items.length} done</Text>
              </View>
            </View>

            <View style={[styles.barTrack, { backgroundColor: theme.surfaceElevated }]}>
              <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: theme.brand }]} />
            </View>

            {milestones.length > 0 ? (
              <View style={styles.mileRow}>
                {milestones.map((ms) => {
                  const reached = earnedPts >= ms.points;
                  return (
                    <View
                      key={ms.points}
                      style={[
                        styles.mileChip,
                        {
                          backgroundColor: reached ? theme.posTint : theme.surfaceElevated,
                          borderColor: reached ? theme.pos : theme.borderHairline,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 10, fontWeight: '800', color: reached ? theme.pos : theme.textSecondary }}>
                        {ms.points} pt{reached ? ' ✓' : ''}
                      </Text>
                      <Text
                        style={{ fontSize: 10, fontWeight: '600', color: reached ? theme.textPrimary : theme.textMuted }}
                        numberOfLines={1}
                      >
                        {ms.reward}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>

          {/* Interactive Checklist */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 0, paddingVertical: 6 }]}>
            <View style={[styles.headRow, { paddingHorizontal: 4, paddingVertical: 6 }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textMuted }}>
                {scope === 'daily' ? 'DAILY CHECKLIST' : 'WEEKLY CHECKLIST'}
              </Text>
              {doneCount > 0 ? (
                <Pressable onPress={() => resetMissions(scope)} style={styles.resetBtn}>
                  <RotateCcw size={12} color={theme.textSecondary} />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textSecondary }}>Clear</Text>
                </Pressable>
              ) : null}
            </View>

            {items.map((m, idx) => {
              const checked = Boolean(checkMap[m.id]);
              const title = pickLangText(settings.lang, m.titleEn, m.titleJp);
              const subJp = settings.lang === 'both' && m.titleJp && m.titleJp !== m.titleEn ? m.titleJp : null;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => toggleMission(scope, m.id)}
                  style={[
                    styles.missionRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline },
                  ]}
                >
                  {checked ? (
                    <CheckCircle2 size={20} color={theme.pos} />
                  ) : (
                    <Circle size={20} color={theme.borderControl} />
                  )}
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: checked ? theme.textMuted : theme.textPrimary,
                        textDecorationLine: checked ? 'line-through' : 'none',
                      }}
                    >
                      {title}
                    </Text>
                    {subJp ? (
                      <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
                        {subJp}
                      </Text>
                    ) : null}
                  </View>
                  {m.points > 0 ? (
                    <View
                      style={[
                        styles.ptPill,
                        { backgroundColor: checked ? theme.posTint : theme.brandTint },
                      ]}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: checked ? theme.pos : theme.brandInk }}>
                        +{m.points} pt
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchInput: { height: 39, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  eventCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  eventBanner: { width: '100%', aspectRatio: 2.8, backgroundColor: '#1E1D1B' },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  barTrack: { height: 8, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  mileRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  mileChip: {
    flexGrow: 1,
    minWidth: '28%',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 1,
  },
  resetBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 3 },
  missionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  ptPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
});
