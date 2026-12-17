import { Image } from 'expo-image';
import { RotateCcw, Sparkles, Star } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AttrIcon, GakumasSkillCardArt, PlanBadge, RankEmblem } from '../components/GakumasBadges';
import { ChipRail, FilterChip, SegmentedControl, UnderlineTabs } from '../components/SegmentedControl';
import { useApp } from '../context/AppContext';
import { pickLangText, resolvePackImage } from '../data/assets';
import { BASE_SKILL_CARDS, CONTEST_SEASONS } from '../data/catalog';
import {
  calcContestPower,
  calcHajimeRank,
  calcHifRank,
  calcLessons,
  calcMemoryOdds,
  calcNiaRank,
  COST_RANGES_BY_RANK,
  HajimeDifficulty,
  LessonDifficulty,
  NiaDifficulty,
  TARGET_RATING_BY_RANK,
} from '../lib/calculators';
import { AttrType } from '../types/gakumas';
import { CalcSubTab, NavigationActions } from '../types/navigation';

const fmt = (n: number) => n.toLocaleString('en-US');

// Realistic exam score cap per difficulty so Regular/Pro don't display physically impossible 3,000,000-pt S5 rows
const HAJIME_DISPLAY_SCORE_CAP: Record<HajimeDifficulty, number> = {
  regular: 65000,
  pro: 95000,
  master: 140000,
  legend: 2000000,
};

export function CalcScreen({
  subTab,
  onChangeSubTab,
  initialContestSlotIdx = 0,
  nav,
}: {
  subTab: CalcSubTab;
  onChangeSubTab: (s: CalcSubTab) => void;
  initialContestSlotIdx?: number;
  nav: NavigationActions;
}) {
  const { settings, theme } = useApp();

  // Rank state (defaults empty so nothing falsely shows "Reached ✓" before entering your stats!)
  const [scenario, setScenario] = useState<'hajime' | 'nia' | 'hif'>(settings.defaultScenario);
  const [hajimeDiff, setHajimeDiff] = useState<HajimeDifficulty>(settings.defaultHajimeDiff);
  const [hajimePlace, setHajimePlace] = useState<1 | 2 | 3 | 4>(1);
  const [hVo, setHVo] = useState('');
  const [hDa, setHDa] = useState('');
  const [hVi, setHVi] = useState('');
  const [hMid, setHMid] = useState('');
  const [hAct, setHAct] = useState('');

  const [niaDiff, setNiaDiff] = useState<NiaDifficulty>('master');
  const [nVo, setNVo] = useState('');
  const [nDa, setNDa] = useState('');
  const [nVi, setNVi] = useState('');
  const [nVotes, setNVotes] = useState('');
  const [nAff, setNAff] = useState('10');

  const [fVo, setFVo] = useState('');
  const [fDa, setFDa] = useState('');
  const [fVi, setFVi] = useState('');
  const [fStar, setFStar] = useState('');
  const [fR1, setFR1] = useState('');
  const [fR2, setFR2] = useState('');

  useEffect(() => {
    setScenario(settings.defaultScenario);
  }, [settings.defaultScenario]);

  useEffect(() => {
    setHajimeDiff(settings.defaultHajimeDiff);
  }, [settings.defaultHajimeDiff]);

  const loadHajimeSample = () => {
    if (hajimeDiff === 'legend') {
      setHVo('2100');
      setHDa('1700');
      setHVi('1100');
      setHMid('32000');
      setHAct('350000');
    } else if (hajimeDiff === 'master') {
      setHVo('1450');
      setHDa('1180');
      setHVi('720');
      setHMid('');
      setHAct('28000');
    } else {
      setHVo('950');
      setHDa('780');
      setHVi('540');
      setHMid('');
      setHAct('18000');
    }
  };
  const clearHajime = () => {
    setHVo('');
    setHDa('');
    setHVi('');
    setHMid('');
    setHAct('');
  };
  const loadNiaSample = () => {
    setNVo('1750');
    setNDa('1420');
    setNVi('920');
    setNVotes('85000');
    setNAff('20');
  };
  const clearNia = () => {
    setNVo('');
    setNDa('');
    setNVi('');
    setNVotes('');
    setNAff('10');
  };
  const loadHifSample = () => {
    setFVo('2200');
    setFDa('1850');
    setFVi('1300');
    setFStar('720');
    setFR1('760000');
    setFR2('1120000');
  };
  const clearHif = () => {
    setFVo('');
    setFDa('');
    setFVi('');
    setFStar('');
    setFR1('');
    setFR2('');
  };

  const hasHajimeStats = Number(hVo) > 0 || Number(hDa) > 0 || Number(hVi) > 0;
  const hasNiaStats = Number(nVo) > 0 || Number(nDa) > 0 || Number(nVi) > 0 || Number(nVotes) > 0;
  const hasHifStats = Number(fVo) > 0 || Number(fDa) > 0 || Number(fVi) > 0;

  // Lesson state
  const [lessonDiff, setLessonDiff] = useState<LessonDifficulty>('master');
  const [lessonBonus, setLessonBonus] = useState('42.5');
  const [lessonCh, setLessonCh] = useState('10');

  // Memory Odds state (using real produce/support skill cards from synced catalog!)
  const eligibleLottery = useMemo(
    () => BASE_SKILL_CARDS.filter((c) => (c.sourceType === 'produce' || c.sourceType === 'support') && c.contestPower >= 96).slice(0, 14),
    [],
  );
  const [memRank, setMemRank] = useState('S+');
  const [memPoolIds, setMemPoolIds] = useState<number[]>(() => eligibleLottery.slice(0, 6).map((c) => c.id));
  const [memTargetIds, setMemTargetIds] = useState<number[]>(() => eligibleLottery.slice(0, 2).map((c) => c.id));

  // Contest Power state (using latest real season from stages.json!)
  const latestSeason = CONTEST_SEASONS[0];
  const [slotIdx, setSlotIdx] = useState(initialContestSlotIdx);
  const [simVo, setSimVo] = useState('1650');
  const [simDa, setSimDa] = useState('1380');
  const [simVi, setSimVi] = useState('960');
  const [simStam, setSimStam] = useState('42');
  const [simCustoms, setSimCustoms] = useState('2');

  const hajimeRes = useMemo(
    () =>
      calcHajimeRank({
        difficulty: hajimeDiff,
        place: hajimePlace,
        params: [Number(hVo) || 0, Number(hDa) || 0, Number(hVi) || 0],
        midtermScore: Number(hMid) || 0,
        actualScore: Number(hAct) || 0,
      }),
    [hajimeDiff, hajimePlace, hVo, hDa, hVi, hMid, hAct],
  );

  const niaRes = useMemo(
    () =>
      calcNiaRank({
        difficulty: niaDiff,
        params: [Number(nVo) || 0, Number(nDa) || 0, Number(nVi) || 0],
        votes: Number(nVotes) || 0,
        affection: Number(nAff) || 10,
      }),
    [niaDiff, nVo, nDa, nVi, nVotes, nAff],
  );

  const hifRes = useMemo(
    () =>
      calcHifRank({
        params: [Number(fVo) || 0, Number(fDa) || 0, Number(fVi) || 0],
        preRound2Star: Number(fStar) || 0,
        round1Score: Number(fR1) || 0,
        round2Score: Number(fR2) || 0,
      }),
    [fVo, fDa, fVi, fStar, fR1, fR2],
  );

  const lessonRes = useMemo(
    () => calcLessons({ difficulty: lessonDiff, bonusPct: Number(lessonBonus) || 0, challengeBonusPct: Number(lessonCh) || 0 }),
    [lessonDiff, lessonBonus, lessonCh],
  );

  const memRes = useMemo(
    () =>
      calcMemoryOdds({
        rank: memRank,
        poolCards: eligibleLottery.filter((c) => memPoolIds.includes(c.id)),
        targetIds: memTargetIds.filter((id) => memPoolIds.includes(id)),
      }),
    [memRank, eligibleLottery, memPoolIds, memTargetIds],
  );

  const activeStage = latestSeason?.stages[slotIdx] || latestSeason?.stages[0];
  const contestRes = useMemo(
    () =>
      calcContestPower({
        params: [Number(simVo) || 0, Number(simDa) || 0, Number(simVi) || 0, Number(simStam) || 0],
        pItemPower: 300,
        skillPower: 690,
        customCount: Number(simCustoms) || 0,
        trend: activeStage?.criteria || [60, 25, 15],
        turns: activeStage?.totalTurns || 12,
      }),
    [simVo, simDa, simVi, simStam, simCustoms, activeStage],
  );

  const hajimeVisibleRows = useMemo(() => {
    const cap = HAJIME_DISPLAY_SCORE_CAP[hajimeDiff];
    const realistic = hajimeRes.targets.filter(
      (t) => !t.unreachable && (t.score === null || t.score <= cap),
    );
    return (realistic.length > 0 ? realistic : hajimeRes.targets.filter((t) => !t.unreachable)).slice(0, 9);
  }, [hajimeRes.targets, hajimeDiff]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      <View style={[styles.stickyHead, { backgroundColor: theme.bgCanvas }]}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>Calculators</Text>
      </View>

      <UnderlineTabs<CalcSubTab>
        value={subTab}
        onChange={onChangeSubTab}
        options={[
          { value: 'rank', label: 'Rank' },
          { value: 'lesson', label: 'Lesson' },
          { value: 'memory', label: 'Memory' },
          { value: 'contest', label: 'Contest' },
        ]}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >

      {subTab === 'rank' ? (
        <>
          <SegmentedControl
            value={scenario}
            onChange={setScenario}
            options={[
              { value: 'hajime', label: 'Hajime' },
              { value: 'nia', label: 'N.I.A' },
              { value: 'hif', label: 'H.I.F' },
            ]}
          />

          {scenario === 'hajime' ? (
            <>
              <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                <View style={styles.inputHead}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>Pre-Final Stats</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable onPress={loadHajimeSample} style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
                      <Sparkles size={11} color={theme.brandInk} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>Sample</Text>
                    </Pressable>
                    <Pressable
                      onPress={clearHajime}
                      style={[styles.miniPill, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline, borderWidth: 1 }]}
                    >
                      <RotateCcw size={11} color={theme.textSecondary} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>Reset</Text>
                    </Pressable>
                  </View>
                </View>

                {/* Inline Difficulty Pills (cleanly distinct from outer tabs!) */}
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(
                    [
                      ['regular', 'Regular'],
                      ['pro', 'Pro'],
                      ['master', 'Master'],
                      ['legend', 'Legend'],
                    ] as Array<[HajimeDifficulty, string]>
                  ).map(([val, lbl]) => {
                    const active = hajimeDiff === val;
                    return (
                      <Pressable
                        key={val}
                        onPress={() => setHajimeDiff(val)}
                        style={[
                          styles.diffPill,
                          {
                            backgroundColor: active ? theme.brandTint : theme.surfaceElevated,
                            borderColor: active ? theme.brand : theme.borderHairline,
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? theme.brandInk : theme.textSecondary }}>
                          {lbl}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.row3}>
                  <StatField attr="Vocal" label={`Vocal`} cap={hajimeRes.maxParams} color={theme.vo} ink={theme.voInk} value={hVo} onChange={setHVo} placeholder="0" />
                  <StatField attr="Dance" label={`Dance`} cap={hajimeRes.maxParams} color={theme.da} ink={theme.daInk} value={hDa} onChange={setHDa} placeholder="0" />
                  <StatField attr="Visual" label={`Visual`} cap={hajimeRes.maxParams} color={theme.vi} ink={theme.viInk} value={hVi} onChange={setHVi} placeholder="0" />
                </View>
                <View style={styles.row2}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>Final Place</Text>
                    <View style={{ flexDirection: 'row', gap: 5 }}>
                      {([1, 2, 3, 4] as const).map((pl) => {
                        const active = hajimePlace === pl;
                        return (
                          <Pressable
                            key={pl}
                            onPress={() => setHajimePlace(pl)}
                            style={[
                              styles.placePill,
                              {
                                backgroundColor: active ? theme.brandTint : theme.surfaceElevated,
                                borderColor: active ? theme.brand : theme.borderHairline,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: active ? theme.brandInk : theme.textSecondary }}>
                              {pl === 1 ? '1st' : pl === 2 ? '2nd' : pl === 3 ? '3rd' : '4th'}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                  <StatField label="Final Score (Optional)" color={theme.borderControl} ink={theme.textSecondary} value={hAct} onChange={setHAct} placeholder="0" />
                </View>
                {hajimeDiff === 'legend' ? (
                  <StatField
                    label={`Midterm Score (+${fmt(hajimeRes.midtermRating)} pts)`}
                    color={theme.brand}
                    ink={theme.brandInk}
                    value={hMid}
                    onChange={setHMid}
                    placeholder="0"
                  />
                ) : null}
              </View>

              <View style={[styles.heroCard, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.brandInk, letterSpacing: 0.4 }}>
                    PROJECTED RANK
                  </Text>
                  <Text style={[styles.heroNum, { color: theme.textPrimary }]}>
                    {hasHajimeStats || Number(hAct) > 0 ? `${fmt(hajimeRes.actualRating)} pts` : '—'}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                    {hasHajimeStats || Number(hAct) > 0
                      ? `Pre-Exam ${fmt(hajimeRes.ratingExExam)} · Cap ${fmt(hajimeRes.maxParams)}`
                      : `Enter Vo / Da / Vi stats above (or tap Sample)`}
                  </Text>
                </View>
                <RankEmblem rank={hasHajimeStats || Number(hAct) > 0 ? hajimeRes.actualRank : 'D'} size="lg" />
              </View>

              <RankScoreTable
                title="Final Exam Score Needed"
                rightLabel={`Place #${hajimePlace}`}
                colRight="Final Exam"
                hint={
                  hasHajimeStats
                    ? 'Highlighted row is your next achievable target.'
                    : `Showing achievable ${hajimeDiff.charAt(0).toUpperCase() + hajimeDiff.slice(1)} targets — enter stats above to personalize.`
                }
                rows={hajimeVisibleRows}
              />
            </>
          ) : null}

          {scenario === 'nia' ? (
            <>
              <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                <View style={styles.inputHead}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>N.I.A Run Stats</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable onPress={loadNiaSample} style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
                      <Sparkles size={11} color={theme.brandInk} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>Sample</Text>
                    </Pressable>
                    <Pressable
                      onPress={clearNia}
                      style={[styles.miniPill, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline, borderWidth: 1 }]}
                    >
                      <RotateCcw size={11} color={theme.textSecondary} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>Clear</Text>
                    </Pressable>
                  </View>
                </View>
                <SegmentedControl
                  value={niaDiff}
                  onChange={setNiaDiff}
                  options={[
                    { value: 'pro', label: 'N.I.A Pro (2000)' },
                    { value: 'master', label: 'N.I.A Master (2600)' },
                  ]}
                />
                <View style={styles.row3}>
                  <StatField attr="Vocal" label="Vocal" color={theme.vo} ink={theme.voInk} value={nVo} onChange={setNVo} placeholder="0" />
                  <StatField attr="Dance" label="Dance" color={theme.da} ink={theme.daInk} value={nDa} onChange={setNDa} placeholder="0" />
                  <StatField attr="Visual" label="Visual" color={theme.vi} ink={theme.viInk} value={nVi} onChange={setNVi} placeholder="0" />
                </View>
                <View style={styles.row2}>
                  <StatField label="Fan Votes" color={theme.borderControl} ink={theme.textSecondary} value={nVotes} onChange={setNVotes} placeholder="0" />
                  <StatField label="Affection Lv" color={theme.borderControl} ink={theme.textSecondary} value={nAff} onChange={setNAff} placeholder="10" />
                </View>
              </View>

              <View style={[styles.heroCard, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>N.I.A RATING · VOTE RANK {niaRes.voteRank}</Text>
                  <Text style={[styles.heroNum, { color: theme.textPrimary }]}>{fmt(niaRes.totalRating)} pts</Text>
                  <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                    {hasNiaStats
                      ? `Params ${fmt(niaRes.paramRating)} + Votes ${fmt(niaRes.voteRating)}`
                      : 'Enter your N.I.A stats & votes above (or tap Sample)'}
                  </Text>
                </View>
                <RankEmblem rank={niaRes.currentRank} size="lg" />
              </View>

              <RankScoreTable
                title="Finale Rank Thresholds"
                rightLabel={`Cap ${fmt(niaRes.maxParams)}`}
                colRight="Est. Finale Score"
                hint={
                  hasNiaStats
                    ? 'Green "Reached ✓" means your current stats & votes already hit that rank.'
                    : 'Enter your stats above to see exact Finale score targets.'
                }
                rows={niaRes.targets.slice(0, 8)}
              />
            </>
          ) : null}

          {scenario === 'hif' ? (
            <>
              <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                <View style={styles.inputHead}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>H.I.F Run Stats</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable onPress={loadHifSample} style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
                      <Sparkles size={11} color={theme.brandInk} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>Sample</Text>
                    </Pressable>
                    <Pressable
                      onPress={clearHif}
                      style={[styles.miniPill, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline, borderWidth: 1 }]}
                    >
                      <RotateCcw size={11} color={theme.textSecondary} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>Clear</Text>
                    </Pressable>
                  </View>
                </View>
                <View style={styles.row3}>
                  <StatField attr="Vocal" label="Vocal" color={theme.vo} ink={theme.voInk} value={fVo} onChange={setFVo} placeholder="0" />
                  <StatField attr="Dance" label="Dance" color={theme.da} ink={theme.daInk} value={fDa} onChange={setFDa} placeholder="0" />
                  <StatField attr="Visual" label="Visual" color={theme.vi} ink={theme.viInk} value={fVi} onChange={setFVi} placeholder="0" />
                </View>
                <View style={styles.row3}>
                  <StatField label="Pre-R2 Stars" color={theme.borderControl} ink={theme.textSecondary} value={fStar} onChange={setFStar} placeholder="0" />
                  <StatField label="Round 1" color={theme.borderControl} ink={theme.textSecondary} value={fR1} onChange={setFR1} placeholder="0" />
                  <StatField label="Round 2" color={theme.borderControl} ink={theme.textSecondary} value={fR2} onChange={setFR2} placeholder="0" />
                </View>
              </View>

              <View style={[styles.heroCard, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>H.I.F PROJECTED RANK</Text>
                  <Text style={[styles.heroNum, { color: theme.textPrimary }]}>{fmt(hifRes.currentRating)} pts</Text>
                  <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                    {hasHifStats
                      ? `Stats ${fmt(hifRes.totalStats)} · R1 Rating +${fmt(hifRes.r1Rating)}`
                      : 'Enter your H.I.F stats & Round 1 score above (or tap Sample)'}
                  </Text>
                </View>
                <RankEmblem rank={hifRes.currentRank} size="lg" />
              </View>

              <RankScoreTable
                title="Required Round 2 Score"
                rightLabel="Exact Binary Search"
                colRight="Round 2 Needed"
                hint={
                  hasHifStats
                    ? 'Green "Reached ✓" means your pre-Round 2 rating already hits that rank.'
                    : 'Enter your stats above to calculate exact Round 2 targets.'
                }
                rows={hifRes.targets.filter((t) => !t.unreachable).slice(0, 9)}
              />
            </>
          ) : null}
        </>
      ) : null}

      {subTab === 'lesson' ? (
        <>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <SegmentedControl
              value={lessonDiff}
              onChange={setLessonDiff}
              options={[
                { value: 'regular', label: 'Regular' },
                { value: 'pro', label: 'Pro' },
                { value: 'master', label: 'Master' },
              ]}
            />
            <View style={styles.row2}>
              <StatField label="Lesson Bonus %" color={theme.borderControl} ink={theme.textSecondary} value={lessonBonus} onChange={setLessonBonus} />
              <StatField label="Challenge Item %" color={theme.borderControl} ink={theme.textSecondary} value={lessonCh} onChange={setLessonCh} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                Multiplier: <Text style={{ fontWeight: '800', color: theme.brandInk }}>x{lessonRes.mult.toFixed(3)}</Text>
              </Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                All-SP Sum: <Text style={{ fontWeight: '800', color: theme.pos }}>+{fmt(lessonRes.totalAllSp)}</Text> / {fmt(lessonRes.cap)}
              </Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Week-by-Week Parameter Gains</Text>
            <View style={[styles.tHead, { borderBottomColor: theme.borderHairline }]}>
              <Text style={[styles.tCell, { flex: 0.7, color: theme.textMuted }]}>Week</Text>
              <Text style={[styles.tCell, styles.tRight, { color: theme.textMuted }]}>Normal</Text>
              <Text style={[styles.tCell, styles.tRight, { color: theme.textMuted }]}>SP</Text>
              <Text style={[styles.tCell, styles.tRight, { flex: 1.4, color: theme.textMuted }]}>Catch-Up</Text>
            </View>
            {lessonRes.rows.map((r) => (
              <View key={r.week} style={[styles.tRow, { borderBottomColor: theme.borderHairline }]}>
                <Text style={[styles.tCell, { flex: 0.7, fontWeight: '700', color: theme.textPrimary }]}>W{r.week}</Text>
                <Text style={[styles.tCell, styles.tRight, { color: theme.textSecondary }]}>{r.normalGain ? `+${r.normalGain}` : '—'}</Text>
                <Text style={[styles.tCell, styles.tRight, { fontWeight: '700', color: theme.brandInk }]}>{r.spGain ? `+${r.spGain}` : '—'}</Text>
                <Text style={[styles.tCell, styles.tRight, { flex: 1.4, color: theme.textPrimary }]}>
                  {r.oikomiMain ? `+${r.oikomiMain} / +${r.oikomiSub}` : '—'}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {subTab === 'memory' ? (
        <>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Target Produce Rank</Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>
                Cost {memRes.range.min}–{memRes.range.max}
              </Text>
            </View>
            <ChipRail>
              {Object.keys(COST_RANGES_BY_RANK).slice(0, 8).map((rk) => (
                <FilterChip key={rk} label={rk} active={memRank === rk} onPress={() => setMemRank(rk)} />
              ))}
            </ChipRail>
          </View>

          <View style={[styles.heroCard, { backgroundColor: theme.brandTint, borderColor: theme.brand, flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.brandInk }}>ON-TARGET MEMORY ODDS</Text>
              <Text style={{ fontSize: 22, fontWeight: '800', color: theme.brandInk }}>{(memRes.onTargetProb * 100).toFixed(1)}%</Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: theme.surfaceCard }]}>
              <View style={[styles.barFill, { width: `${Math.round(memRes.onTargetProb * 100)}%`, backgroundColor: theme.brand }]} />
            </View>
            <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
              {memRes.onTargetCount} of {memRes.totalCombos} valid memory rolls hit targets · {memPoolIds.length} cards in pool
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Produce Deck Pool (Tap = In Pool · ★ = Target)</Text>
            {eligibleLottery.map((c) => {
              const inPool = memPoolIds.includes(c.id);
              const isTarget = inPool && memTargetIds.includes(c.id);
              return (
                <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Pressable
                    onPress={() =>
                      setMemPoolIds((prev) => (prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]))
                    }
                    style={[
                      styles.poolRow,
                      {
                        backgroundColor: inPool ? theme.brandTint : theme.surfaceElevated,
                        borderColor: inPool ? theme.brand : theme.borderHairline,
                      },
                    ]}
                  >
                    <GakumasSkillCardArt
                      skill={c}
                      uri={resolvePackImage(
                        settings.hdPackBaseUrl,
                        c.hdAsset ? `skills/${c.hdAsset}.webp` : undefined,
                        c.iconUrl,
                      )}
                      size={44}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                        {pickLangText(settings.lang, c.nameEn, c.nameJp)}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        {c.sourceType} · Cost {c.contestPower}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    disabled={!inPool}
                    onPress={() =>
                      setMemTargetIds((prev) => (prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]))
                    }
                    style={[
                      styles.starBtn,
                      {
                        opacity: inPool ? 1 : 0.35,
                        backgroundColor: isTarget ? theme.brandTint : theme.surfaceCard,
                        borderColor: isTarget ? theme.brand : theme.borderHairline,
                      },
                    ]}
                  >
                    <Star size={16} color={isTarget ? theme.brand : theme.textMuted} fill={isTarget ? theme.brand : 'none'} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      {subTab === 'contest' && latestSeason ? (
        <>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Contest Season {latestSeason.season}</Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>{activeStage?.totalTurns ?? 12} Turns</Text>
            </View>
            <SegmentedControl
              value={String(slotIdx)}
              onChange={(v) => setSlotIdx(Number(v))}
              options={latestSeason.stages.slice(0, 3).map((st, idx) => ({
                value: String(idx),
                label: `Slot ${st.stage ?? idx + 1} (${st.plan})`,
              }))}
            />
            {activeStage ? (
              <>
                <View style={styles.trendBar}>
                  <View style={{ flex: activeStage.criteria[0], backgroundColor: theme.vo }} />
                  <View style={{ flex: activeStage.criteria[1], backgroundColor: theme.da }} />
                  <View style={{ flex: activeStage.criteria[2], backgroundColor: theme.vi }} />
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                  Vo {activeStage.criteria[0]}% / Da {activeStage.criteria[1]}% / Vi {activeStage.criteria[2]}%
                </Text>
              </>
            ) : null}
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.row3}>
              <StatField label="Vocal" color={theme.vo} ink={theme.voInk} value={simVo} onChange={setSimVo} />
              <StatField label="Dance" color={theme.da} ink={theme.daInk} value={simDa} onChange={setSimDa} />
              <StatField label="Visual" color={theme.vi} ink={theme.viInk} value={simVi} onChange={setSimVi} />
            </View>
            <View style={styles.row2}>
              <StatField label="Stamina (x24)" color={theme.borderControl} ink={theme.textSecondary} value={simStam} onChange={setSimStam} />
              <StatField label="Customizations (x36)" color={theme.borderControl} ink={theme.textSecondary} value={simCustoms} onChange={setSimCustoms} />
            </View>
          </View>

          <View style={[styles.heroCard, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>EXACT CONTEST POWER</Text>
              <Text style={[styles.heroNum, { color: theme.textPrimary }]}>{fmt(contestRes.total)}</Text>
              <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                Params {fmt(contestRes.paramPower)} + Cards {fmt(contestRes.skillPower)} + Custom {fmt(contestRes.customizationPower)}
              </Text>
            </View>
            {activeStage ? <PlanBadge plan={activeStage.plan} /> : null}
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Projected Stage Score</Text>
            <View style={[styles.matrix3, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
              <View style={styles.matBox}>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>Min</Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>{fmt(contestRes.minScore)}</Text>
              </View>
              <View style={[styles.matBox, { borderLeftWidth: 1, borderLeftColor: theme.borderHairline }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>Expected Avg</Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: theme.brandInk }}>{fmt(contestRes.avgScore)}</Text>
              </View>
              <View style={[styles.matBox, { borderLeftWidth: 1, borderLeftColor: theme.borderHairline }]}>
                <Text style={{ fontSize: 11, color: theme.pos }}>Highroll</Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>{fmt(contestRes.maxScore)}</Text>
              </View>
            </View>
          </View>
        </>
      ) : null}
      </ScrollView>
    </View>
  );
}

function StatField({
  label,
  attr,
  cap,
  color,
  ink,
  value,
  onChange,
  placeholder = '0',
}: {
  label: string;
  attr?: AttrType;
  cap?: number;
  color: string;
  ink: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const { theme } = useApp();
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 }}>
          {attr ? <AttrIcon type={attr} color={color} size={12} /> : null}
          <Text style={[styles.fieldLbl, { color: ink }]} numberOfLines={1}>
            {label}
          </Text>
        </View>
        {cap ? <Text style={{ fontSize: 9.5, color: theme.textMuted }}>/{cap}</Text> : null}
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        keyboardType="numeric"
        style={[
          styles.numInput,
          { borderColor: color, backgroundColor: theme.surfaceCard, color: theme.textPrimary },
        ]}
      />
    </View>
  );
}

function RankScoreTable({
  title,
  rightLabel,
  colRight,
  hint,
  rows,
}: {
  title: string;
  rightLabel: string;
  colRight: string;
  hint?: string;
  rows: Array<{ rank: string; score: number | null }>;
}) {
  const { theme } = useApp();
  // Highlight the lowest-rating row that still needs > 0 exam points (the user's next target rank!)
  const nextTargetRank = useMemo(() => {
    const needed = rows.filter((r) => r.score != null && r.score > 0);
    return needed.length > 0 ? needed[needed.length - 1].rank : null;
  }, [rows]);

  return (
    <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={[styles.secTitle, { color: theme.textPrimary }]}>{title}</Text>
        <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{rightLabel}</Text>
      </View>
      {hint ? <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: -4 }}>{hint}</Text> : null}
      <View style={[styles.tHead, { borderBottomColor: theme.borderHairline }]}>
        <Text style={[styles.tCell, { color: theme.textMuted }]}>Rank</Text>
        <Text style={[styles.tCell, styles.tRight, { color: theme.textMuted }]}>Rating</Text>
        <Text style={[styles.tCell, styles.tRight, { flex: 1.3, color: theme.textMuted }]}>{colRight}</Text>
      </View>
      {rows.map((r) => {
        const isNext = r.rank === nextTargetRank;
        return (
          <View
            key={r.rank}
            style={[
              styles.tRow,
              {
                borderBottomColor: theme.borderHairline,
                backgroundColor: isNext ? theme.brandTint : 'transparent',
                marginHorizontal: isNext ? -6 : 0,
                paddingHorizontal: isNext ? 6 : 0,
                borderRadius: isNext ? 9 : 0,
              },
            ]}
          >
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <RankEmblem rank={r.rank} size="sm" />
              {isNext ? (
                <Text style={{ fontSize: 9.5, fontWeight: '800', color: theme.brandInk }}>NEXT</Text>
              ) : null}
            </View>
            <Text style={[styles.tCell, styles.tRight, { color: theme.textSecondary }]}>
              {fmt(TARGET_RATING_BY_RANK[r.rank] || 0)}
            </Text>
            <Text
              style={[
                styles.tCell,
                styles.tRight,
                {
                  flex: 1.3,
                  fontWeight: '700',
                  color: r.score === 0 ? theme.pos : isNext ? theme.brandInk : theme.textPrimary,
                },
              ]}
            >
              {r.score === 0 ? 'Cleared ✓' : r.score != null ? fmt(r.score) : '—'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stickyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
  },
  container: { padding: 14, paddingBottom: 28, gap: 11 },
  inputHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  miniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  diffPill: {
    flex: 1,
    height: 31,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placePill: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 10 },
  row3: { flexDirection: 'row', gap: 8 },
  row2: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  fieldLbl: { fontSize: 11, fontWeight: '700' },
  numInput: { height: 38, borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 10, fontSize: 14, fontWeight: '700' },
  heroCard: { borderRadius: 16, borderWidth: 1, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroNum: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  secTitle: { fontSize: 13.5, fontWeight: '700' },
  tHead: { flexDirection: 'row', paddingBottom: 6, borderBottomWidth: 1 },
  tRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderBottomWidth: 1 },
  tCell: { flex: 1, fontSize: 12.5 },
  tRight: { textAlign: 'right' },
  barTrack: { height: 10, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  poolRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 7, borderRadius: 11, borderWidth: 1 },
  starBtn: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  trendBar: { flexDirection: 'row', height: 9, borderRadius: 999, overflow: 'hidden' },
  matrix3: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  matBox: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 2 },
});
