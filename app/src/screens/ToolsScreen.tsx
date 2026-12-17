import { Settings } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AttrBadge, IdolAvatar, RankEmblem, RarityBadge } from '../components/GakumasBadges';
import { RubyText } from '../components/RubyText';
import { SegmentedControl } from '../components/SegmentedControl';
import { useApp } from '../context/AppContext';
import { pickLangText } from '../data/assets';
import { idolById, IDOLS, pIdolById, P_IDOLS, skillById, SUPPORT_CARDS, supportById } from '../data/catalog';
import { DEFAULT_MEMORIES, EVENT_CHOICES, GLOSSARY, SCENARIOS } from '../data/curated';
import { NavigationActions, ToolsSubTab } from '../types/navigation';

export function ToolsScreen({
  subTab,
  onChangeSubTab,
  initialCompareA,
  nav,
}: {
  subTab: ToolsSubTab;
  onChangeSubTab: (s: ToolsSubTab) => void;
  initialCompareA?: string;
  nav: NavigationActions;
}) {
  const { settings, theme, pinnedDeck, togglePinDeck } = useApp();

  // Compare state (works across ALL 220 real Support Cards!)
  const [cmpA, setCmpA] = useState(initialCompareA || SUPPORT_CARDS[0]?.id || '');
  const [cmpB, setCmpB] = useState(SUPPORT_CARDS[1]?.id || SUPPORT_CARDS[0]?.id || '');
  const [lbA, setLbA] = useState(4);
  const [lbB, setLbB] = useState(4);
  const [pickSlot, setPickSlot] = useState<'A' | 'B' | null>(null);
  const [pickQuery, setPickQuery] = useState('');

  // Choices state
  const [choiceQuery, setChoiceQuery] = useState('');
  const [onlyDeck, setOnlyDeck] = useState(false);
  const [deckModalOpen, setDeckModalOpen] = useState(false);

  // Glossary state
  const [glossaryQuery, setGlossaryQuery] = useState('');

  const cardA = supportById.get(cmpA) || SUPPORT_CARDS[0];
  const cardB = supportById.get(cmpB) || SUPPORT_CARDS[1] || SUPPORT_CARDS[0];

  const filteredPickerSupports = useMemo(() => {
    const q = pickQuery.trim().toLowerCase();
    if (!q) return SUPPORT_CARDS.slice(0, 50);
    return SUPPORT_CARDS.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(q) ||
        s.nameJp.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        s.metaTags.some((t) => t.toLowerCase().includes(q)),
    ).slice(0, 50);
  }, [pickQuery]);

  // Combine curated Produce choices + real Support Card events from MasterDB!
  const allEventEntries = useMemo(() => {
    const scEvents = SUPPORT_CARDS.flatMap((s) =>
      (s.events || [])
        .filter((ev) => ev.effectEn)
        .map((ev) => ({
          id: `${s.id}-ev-${ev.number}`,
          sourceId: s.id,
          sourceName: pickLangText(settings.lang, s.nameEn, s.nameJp),
          title: ev.titleEn,
          choices: [{ label: `Event ${ev.number} (Lv.${ev.unlockLv})`, out: ev.effectEn }],
        })),
    );
    const curated = EVENT_CHOICES.map((ev) => ({
      id: ev.id,
      sourceId: ev.sourceId,
      sourceName: ev.sourceName,
      title: ev.titleEn,
      choices: ev.choices.map((c, idx) => ({ label: `Choice ${idx + 1}: ${c.en}`, out: c.out })),
    }));
    return [...curated, ...scEvents];
  }, [settings.lang]);

  const filteredChoices = useMemo(() => {
    const q = choiceQuery.trim().toLowerCase();
    return allEventEntries
      .filter((ev) => {
        if (onlyDeck && !pinnedDeck.includes(ev.sourceId)) return false;
        if (q && !(ev.title.toLowerCase().includes(q) || ev.sourceName.toLowerCase().includes(q))) return false;
        return true;
      })
      .slice(0, 60);
  }, [allEventEntries, choiceQuery, onlyDeck, pinnedDeck]);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return GLOSSARY.filter((g) => !q || g.title.toLowerCase().includes(q) || g.body.toLowerCase().includes(q));
  }, [glossaryQuery]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bgCanvas }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <View>
          <Text style={[styles.title, { color: theme.textPrimary }]}>Producer Tools</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>Compare 220 Supports, Events, Memories & PlayRun Guide</Text>
        </View>
        <Pressable
          onPress={() => nav.push({ name: 'settings' })}
          style={[styles.gearBtn, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
        >
          <Settings size={18} color={theme.textSecondary} />
        </Pressable>
      </View>

      <SegmentedControl
        value={subTab}
        onChange={onChangeSubTab}
        options={[
          { value: 'compare', label: 'Compare' },
          { value: 'choices', label: 'Choices' },
          { value: 'memories', label: 'Memories' },
          { value: 'glossary', label: 'Glossary' },
        ]}
      />

      {/* 1. COMPARE ANY 2 OF THE 220 REAL SUPPORT CARDS */}
      {subTab === 'compare' && cardA && cardB ? (
        <>
          <View style={styles.row2}>
            <Pressable
              onPress={() => {
                setPickQuery('');
                setPickSlot('A');
              }}
              style={[styles.pickCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <AttrBadge type={cardA.type} />
                <RarityBadge rarity={cardA.rarity} />
              </View>
              <Text style={[styles.pickName, { color: theme.textPrimary }]} numberOfLines={2}>
                {pickLangText(settings.lang, cardA.nameEn, cardA.nameJp)}
              </Text>
              <Text style={{ fontSize: 11, color: theme.brandInk, fontWeight: '700' }}>
                LB{lbA} (Lv.{cardA.lbLevels[lbA]}) · Swap ▾
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setPickQuery('');
                setPickSlot('B');
              }}
              style={[styles.pickCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <AttrBadge type={cardB.type} />
                <RarityBadge rarity={cardB.rarity} />
              </View>
              <Text style={[styles.pickName, { color: theme.textPrimary }]} numberOfLines={2}>
                {pickLangText(settings.lang, cardB.nameEn, cardB.nameJp)}
              </Text>
              <Text style={{ fontSize: 11, color: theme.brandInk, fontWeight: '700' }}>
                LB{lbB} (Lv.{cardB.lbLevels[lbB]}) · Swap ▾
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>CARD A LIMIT BREAK</Text>
            <View style={styles.lbRow}>
              {[0, 1, 2, 3, 4].map((x) => (
                <Pressable
                  key={x}
                  onPress={() => setLbA(x)}
                  style={[
                    styles.lbBtn,
                    {
                      backgroundColor: lbA === x ? theme.brand : theme.surfaceCard,
                      borderColor: lbA === x ? theme.brand : theme.borderControl,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: lbA === x ? '#FFF' : theme.textPrimary }}>LB{x}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginTop: 4 }}>CARD B LIMIT BREAK</Text>
            <View style={styles.lbRow}>
              {[0, 1, 2, 3, 4].map((x) => (
                <Pressable
                  key={x}
                  onPress={() => setLbB(x)}
                  style={[
                    styles.lbBtn,
                    {
                      backgroundColor: lbB === x ? theme.brand : theme.surfaceCard,
                      borderColor: lbB === x ? theme.brand : theme.borderControl,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: lbB === x ? '#FFF' : theme.textPrimary }}>LB{x}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Side-by-Side Real Passives Comparison */}
          <View style={styles.row2}>
            {[
              { c: cardA, lb: lbA, tag: 'Card A' },
              { c: cardB, lb: lbB, tag: 'Card B' },
            ].map(({ c, lb, tag }) => (
              <View
                key={tag}
                style={[styles.card, { flex: 1, backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, padding: 10 }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>
                  {tag} · {c.plan} · {c.availability}
                </Text>
                {c.passives.map((ps, i) => {
                  const val = ps.vals[lb];
                  const unlocked = val !== 'Locked';
                  return (
                    <Text
                      key={i}
                      style={{
                        fontSize: 11,
                        color: unlocked ? theme.textPrimary : theme.textMuted,
                        lineHeight: 15,
                      }}
                    >
                      • {unlocked ? val : `Locked (LB${ps.reqLb})`}
                    </Text>
                  );
                })}
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* 2. EVENT CHOICES & SUPPORT EVENTS */}
      {subTab === 'choices' ? (
        <>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={choiceQuery}
              onChangeText={setChoiceQuery}
              placeholder="Search Produce / Support event..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                { flex: 1, backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
              ]}
            />
            <Pressable
              onPress={() => setDeckModalOpen(true)}
              style={[styles.deckBtn, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brandInk }}>Deck ({pinnedDeck.length})</Text>
            </Pressable>
          </View>
          <SegmentedControl
            value={onlyDeck ? 'deck' : 'all'}
            onChange={(v) => setOnlyDeck(v === 'deck')}
            options={[
              { value: 'deck', label: 'Active Deck Only' },
              { value: 'all', label: `All Events (${allEventEntries.length})` },
            ]}
          />
          {filteredChoices.map((ev) => (
            <View key={ev.id} style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 7 }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>{ev.sourceName}</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{ev.title}</Text>
              {ev.choices.map((ch, idx) => (
                <View key={idx} style={[styles.choiceBox, { backgroundColor: theme.surfaceElevated }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>{ch.label}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.pos, marginTop: 2 }}>{ch.out}</Text>
                </View>
              ))}
            </View>
          ))}
        </>
      ) : null}

      {/* 3. MEMORIES & TRUE END */}
      {subTab === 'memories' ? (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Saved Memories</Text>
            <Pressable onPress={() => nav.switchTab('calc', 'memory')}>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.brandInk }}>Memory Odds →</Text>
            </Pressable>
          </View>
          {DEFAULT_MEMORIES.map((m) => {
            const p = pIdolById.get(m.pIdolId);
            const idol = p ? idolById.get(p.idolId) : undefined;
            return (
              <View
                key={m.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.surfaceCard,
                    borderColor: theme.borderHairline,
                    borderLeftWidth: 4,
                    borderLeftColor: idol?.color || theme.brand,
                    gap: 8,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                    {idol ? <IdolAvatar idolId={idol.id} color={idol.color} size={38} /> : null}
                    <View>
                      <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>{m.label}</Text>
                      <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                        {m.inheritance} · Cost {m.cost} · {m.customCount} Custom
                      </Text>
                    </View>
                  </View>
                  <RankEmblem rank={m.rank} size="md" />
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>{m.passives.join(' · ')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {m.skillCardIds.map((sid) => {
                    const sk = skillById.get(sid);
                    return sk ? (
                      <Pressable
                        key={sid}
                        onPress={() => nav.push({ name: 'skill', id: sk.id })}
                        style={[styles.skillPill, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                      >
                        <Text style={{ fontSize: 11.5, fontWeight: '600', color: theme.textPrimary }}>
                          {pickLangText(settings.lang, sk.nameEn, sk.nameJp)}
                        </Text>
                      </Pressable>
                    ) : null;
                  })}
                </View>
              </View>
            );
          })}

          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginTop: 4 }}>True End Quick Tracker</Text>
          <View style={[styles.cardTight, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            {IDOLS.filter((i) => i.id !== 14).map((idl, i) => {
              const firstPIdol = P_IDOLS.find((p) => p.idolId === idl.id);
              return (
                <Pressable
                  key={idl.id}
                  onPress={() => firstPIdol && nav.push({ name: 'pIdol', id: firstPIdol.id })}
                  style={[styles.rowItem, i > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
                >
                  <IdolAvatar idolId={idl.id} color={idl.color} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>
                      {pickLangText(settings.lang, idl.en, idl.nameJp)}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                      {idl.trueEnd.stat} · {idl.trueEnd.mission}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}

      {/* 4. PLAYRUN GUIDE GLOSSARY */}
      {subTab === 'glossary' ? (
        <>
          <TextInput
            value={glossaryQuery}
            onChangeText={setGlossaryQuery}
            placeholder="Search Anomaly, Rest Meta, Legend, True End..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.searchInput,
              { backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
            ]}
          />
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Produce Scenarios & Stat Caps</Text>
          <View style={[styles.cardTight, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            {SCENARIOS.map((sc, i) => (
              <View
                key={sc.id}
                style={[{ padding: 12, gap: 4 }, i > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{sc.name}</Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>Cap {sc.cap}</Text>
                </View>
                <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>{sc.highlights}</Text>
              </View>
            ))}
          </View>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>PlayRun Mechanics Glossary</Text>
          {filteredGlossary.map((g) => (
            <View key={g.id} style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 6 }]}>
              <RubyText en={g.title} ruby={g.ruby} style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }} />
              <Text style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 18 }}>{g.body}</Text>
            </View>
          ))}
        </>
      ) : null}

      {/* Searchable 220 Support Card Picker Modal */}
      <Modal visible={pickSlot !== null} transparent animationType="slide" onRequestClose={() => setPickSlot(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setPickSlot(null)}>
          <Pressable style={[styles.sheetBody, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
              Pick Support Card {pickSlot} ({SUPPORT_CARDS.length} total)
            </Text>
            <TextInput
              value={pickQuery}
              onChangeText={setPickQuery}
              placeholder="Filter by name, type, or tag..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
              ]}
            />
            <FlatList
              data={filteredPickerSupports}
              keyExtractor={(s) => s.id}
              renderItem={({ item: s }) => (
                <Pressable
                  onPress={() => {
                    if (pickSlot === 'A') setCmpA(s.id);
                    else setCmpB(s.id);
                    setPickSlot(null);
                  }}
                  style={[styles.rowItem, { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
                >
                  <AttrBadge type={s.type} />
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                    {pickLangText(settings.lang, s.nameEn, s.nameJp)}
                  </Text>
                  <RarityBadge rarity={s.rarity} />
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Deck Pinner Modal */}
      <Modal visible={deckModalOpen} transparent animationType="slide" onRequestClose={() => setDeckModalOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setDeckModalOpen(false)}>
          <Pressable style={[styles.sheetBody, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>Active Produce Deck</Text>
            <FlatList
              data={[
                { id: 'pidol:66', label: 'Saki · Campus mode!!' },
                ...SUPPORT_CARDS.slice(0, 60).map((s) => ({
                  id: s.id,
                  label: `${s.rarity} · ${pickLangText(settings.lang, s.nameEn, s.nameJp)}`,
                })),
              ]}
              keyExtractor={(item) => item.id}
              ItemSeparatorComponent={() => <View style={{ height: 7 }} />}
              renderItem={({ item }) => {
                const on = pinnedDeck.includes(item.id);
                return (
                  <Pressable
                    onPress={() => togglePinDeck(item.id)}
                    style={[
                      styles.deckRow,
                      {
                        backgroundColor: on ? theme.brandTint : theme.surfaceElevated,
                        borderColor: on ? theme.brand : theme.borderHairline,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: on ? theme.brandInk : theme.textPrimary }}>
                      {on ? '✓ ' : '○ '}
                      {item.label}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 28, gap: 11 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontSize: 11.5, marginTop: 1 },
  gearBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row2: { flexDirection: 'row', gap: 9 },
  pickCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 11, gap: 6 },
  pickName: { fontSize: 12.5, fontWeight: '700', lineHeight: 16 },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 8 },
  cardTight: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  lbRow: { flexDirection: 'row', gap: 6 },
  lbBtn: { flex: 1, height: 34, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchInput: { height: 39, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  deckBtn: { height: 39, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, justifyContent: 'center' },
  choiceBox: { borderRadius: 11, padding: 10 },
  skillPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheetBody: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, gap: 10, maxHeight: '78%' },
  deckRow: { padding: 12, borderRadius: 12, borderWidth: 1 },
});
