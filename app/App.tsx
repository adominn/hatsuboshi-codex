import { StatusBar } from 'expo-status-bar';
import { BookOpen, Calculator, Calendar, Compass, Home, Settings } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ImageLightbox } from './src/components/ImageLightbox';
import { ContestPrepTarget } from './src/components/RunAssistantView';
import { AppProvider, useApp } from './src/context/AppContext';
import { CalcScreen } from './src/screens/CalcScreen';
import {
  BannerDetailScreen,
  EventDetailScreen,
  PIdolDetailScreen,
  SkillDetailScreen,
  SupportDetailScreen,
} from './src/screens/DetailScreens';
import { DexScreen } from './src/screens/DexScreen';
import { EventsScreen } from './src/screens/EventsScreen';
import { GuideScreen } from './src/screens/GuideScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import {
  CalcSubTab,
  DetailRoute,
  DexSubTab,
  EventsSubTab,
  GuideSubTab,
  MainTab,
  NavigationActions,
  ToolsSubTab,
} from './src/types/navigation';

function HatsuboshiAppShell() {
  const { theme, lightbox, closeLightbox, dataRevision } = useApp();
  const [tab, setTab] = useState<MainTab>('home');
  const [dexSub, setDexSub] = useState<DexSubTab>('pidols');
  const [guideSub, setGuideSub] = useState<GuideSubTab>('run');
  const [tipsSub, setTipsSub] = useState<ToolsSubTab>('choices');
  const [buildPIdolId, setBuildPIdolId] = useState<number | undefined>(undefined);
  const [calcSub, setCalcSub] = useState<CalcSubTab>('rank');
  const [eventsSub, setEventsSub] = useState<EventsSubTab>('events');
  const [contestSlotIdx, setContestSlotIdx] = useState(0);
  const [contestPrep, setContestPrep] = useState<ContestPrepTarget | null>(null);
  const [compareSupportId, setCompareSupportId] = useState<string | undefined>(undefined);
  const [stack, setStack] = useState<DetailRoute[]>([]);

  const nav = useMemo<NavigationActions>(
    () => ({
      switchTab: (nextTab, sub) => {
        setTab(nextTab);
        if (sub) {
          if (nextTab === 'dex') setDexSub(sub as DexSubTab);
          if (nextTab === 'guide') {
            if (sub === 'glossary') {
              setGuideSub('learn');
            } else if (sub === 'choices' || sub === 'compare' || sub === 'memories') {
              setGuideSub('tips');
              setTipsSub(sub as ToolsSubTab);
            } else {
              setGuideSub(sub as GuideSubTab);
            }
          }
          if (nextTab === 'calc') setCalcSub(sub as CalcSubTab);
          if (nextTab === 'events') setEventsSub(sub as EventsSubTab);
        }
        setStack([]);
      },
      push: (route) => setStack((prev) => [...prev, route]),
      pop: () => setStack((prev) => prev.slice(0, -1)),
      openContestSim: (idx) => {
        setContestSlotIdx(idx);
        setTab('calc');
        setCalcSub('contest');
        setStack([]);
      },
      openCompareWith: (supportId) => {
        setCompareSupportId(supportId);
        setTab('guide');
        setGuideSub('tips');
        setTipsSub('compare');
        setStack([]);
      },
      openBuildForPIdol: (pIdolId) => {
        setBuildPIdolId(pIdolId);
        setTab('guide');
        setGuideSub('builds');
        setStack([]);
      },
      openRunForContest: (plan, criteria, label) => {
        setContestPrep({ plan, criteria, label });
        setTab('guide');
        setGuideSub('run');
        setStack([]);
      },
    }),
    [],
  );

  const topRoute = stack[stack.length - 1];

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (lightbox) {
        closeLightbox();
        return true;
      }
      if (stack.length > 0) {
        setStack((prev) => prev.slice(0, -1));
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [lightbox, closeLightbox, stack.length, tab]);

  const renderContent = () => {
    if (topRoute) {
      if (topRoute.name === 'pIdol') return <PIdolDetailScreen id={topRoute.id} nav={nav} />;
      if (topRoute.name === 'support') return <SupportDetailScreen id={topRoute.id} nav={nav} />;
      if (topRoute.name === 'skill') return <SkillDetailScreen id={topRoute.id} nav={nav} />;
      if (topRoute.name === 'event') return <EventDetailScreen id={topRoute.id} nav={nav} />;
      if (topRoute.name === 'banner') return <BannerDetailScreen id={topRoute.id} nav={nav} />;
      if (topRoute.name === 'settings') return <SettingsScreen nav={nav} showBack />;
    }
    if (tab === 'home') return <HomeScreen nav={nav} />;
    if (tab === 'dex') return <DexScreen subTab={dexSub} onChangeSubTab={setDexSub} nav={nav} />;
    if (tab === 'guide') {
      return (
        <GuideScreen
          subTab={guideSub}
          onChangeSubTab={setGuideSub}
          initialBuildPIdolId={buildPIdolId}
          initialTipsTab={tipsSub}
          initialCompareA={compareSupportId}
          contestTarget={contestPrep}
          onDismissContestTarget={() => setContestPrep(null)}
          nav={nav}
        />
      );
    }
    if (tab === 'calc') {
      return (
        <CalcScreen
          subTab={calcSub}
          onChangeSubTab={setCalcSub}
          initialContestSlotIdx={contestSlotIdx}
          nav={nav}
        />
      );
    }
    if (tab === 'settings') return <SettingsScreen nav={nav} />;
    return <EventsScreen subTab={eventsSub} onChangeSubTab={setEventsSub} nav={nav} />;
  };

  const navTabs: Array<{ id: MainTab; label: string; Icon: typeof Home }> = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'dex', label: 'Dex', Icon: BookOpen },
    { id: 'guide', label: 'Guide', Icon: Compass },
    { id: 'calc', label: 'Calc', Icon: Calculator },
    { id: 'events', label: 'Events', Icon: Calendar },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bgCanvas }]} edges={['top', 'bottom']}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <View key={`rev-${dataRevision}`} style={styles.content}>{renderContent()}</View>

      <View
        style={[
          styles.bottomBar,
          { backgroundColor: theme.surfaceCard, borderTopColor: theme.borderHairline },
        ]}
      >
        {navTabs.map(({ id, label, Icon }) => {
          const active = (!topRoute && tab === id) || (topRoute?.name === 'settings' && id === 'settings');
          return (
            <Pressable
              key={id}
              onPress={() => nav.switchTab(id)}
              style={styles.tabBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <View style={[styles.tabPill, active && { backgroundColor: theme.brandTint }]}>
                <Icon size={18} color={active ? theme.brand : theme.textMuted} />
              </View>
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, { color: active ? theme.brand : theme.textMuted }]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ImageLightbox />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <HatsuboshiAppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1 },
  bottomBar: {
    height: 64,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabPill: {
    width: 40,
    height: 27,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
});
