import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Maximize2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export interface BannerSlideItem {
  uri: string;
  label: string;
  subtitle?: string;
  contentPosition?: 'top' | 'center';
}

interface SwipeableBannerArtProps {
  accent: string;
  slides: BannerSlideItem[];
  height?: number;
  topLeft?: React.ReactNode;
  topRight?: React.ReactNode;
  title?: string;
  subtitle?: string;
  onPressSlide?: (index: number) => void;
}

/**
 * Full-bleed HD banner visual with smooth horizontal swipe support whenever
 * a banner or hero features 2+ illustrations (e.g., Double Pickup P-Idols,
 * Base + Awakened showcase, or Event Banner + Featured Cards).
 */
export function SwipeableBannerArt({
  accent,
  slides,
  height = 160,
  topLeft,
  topRight,
  title,
  subtitle,
  onPressSlide,
}: SwipeableBannerArtProps) {
  const [boxW, setBoxW] = useState(360);
  const [page, setPage] = useState(0);
  const safeSlides = slides.filter((s) => Boolean(s.uri));
  const multi = safeSlides.length > 1;

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== boxW) setBoxW(w);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, boxW));
    if (idx >= 0 && idx < safeSlides.length) setPage(idx);
  };

  return (
    <View style={[styles.wrap, { height, backgroundColor: '#1E1B1A' }]} onLayout={onLayout}>
      {safeSlides.length === 0 ? (
        <LinearGradient colors={[`${accent}EB`, '#1E1B1A']} style={StyleSheet.absoluteFill} />
      ) : (
        <ScrollView
          horizontal
          pagingEnabled
          nestedScrollEnabled
          scrollEnabled={multi}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          style={StyleSheet.absoluteFill}
        >
          {safeSlides.map((sl, i) => (
            <Pressable
              key={`${sl.uri}-${i}`}
              onPress={() => onPressSlide?.(i)}
              style={{ width: boxW, height, overflow: 'hidden' }}
            >
              <Image
                source={{ uri: sl.uri }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition={sl.contentPosition || 'top'}
                cachePolicy="memory-disk"
                transition={140}
              />
              <LinearGradient
                colors={['rgba(16,14,14,0.34)', 'rgba(16,14,14,0.06)', 'rgba(16,14,14,0.84)']}
                locations={[0, 0.42, 1]}
                style={StyleSheet.absoluteFill}
              />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* Top Overlay Badges */}
      <View style={styles.topRow} pointerEvents="box-none">
        <View style={styles.rowGroup} pointerEvents="box-none">
          {topLeft}
        </View>
        <View style={styles.rowGroup} pointerEvents="box-none">
          {topRight}
          {multi ? (
            <View style={styles.slideCounter}>
              <Text style={styles.slideCounterText}>
                Swipe · {page + 1}/{safeSlides.length}
              </Text>
            </View>
          ) : (
            <Pressable onPress={() => onPressSlide?.(page)} style={styles.zoomChip}>
              <Maximize2 size={11} color="#FFF" />
            </Pressable>
          )}
        </View>
      </View>

      {/* Bottom Title + Active Slide Caption + Page Dots */}
      <View style={styles.bottomWrap} pointerEvents="none">
        <View style={{ flex: 1 }}>
          {title ? (
            <Text style={styles.title} numberOfLines={2}>
              {title}
            </Text>
          ) : null}
          {subtitle || safeSlides[page]?.label ? (
            <Text style={styles.sub} numberOfLines={1}>
              {subtitle ? `${subtitle} · ` : ''}
              {safeSlides[page]?.label}
            </Text>
          ) : null}
        </View>
        {multi ? (
          <View style={styles.dotsRow}>
            {safeSlides.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === page ? { width: 16, backgroundColor: '#FFFFFF' } : { width: 6, backgroundColor: 'rgba(255,255,255,0.42)' },
                ]}
              />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  topRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  rowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  slideCounter: {
    backgroundColor: 'rgba(18,17,16,0.72)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  slideCounterText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  zoomChip: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(18,17,16,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomWrap: {
    position: 'absolute',
    left: 11,
    right: 11,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  sub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingBottom: 3,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
});
