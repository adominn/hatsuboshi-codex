import { Image, ImageLoadEventData } from 'expo-image';
import { ImageOff } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { LightboxImageItem } from '../types/gakumas';

function PinchZoomImage({
  item,
  maxW,
  maxH,
  failed,
  onError,
  onZoomChange,
}: {
  item: LightboxImageItem;
  maxW: number;
  maxH: number;
  failed: boolean;
  onError: () => void;
  onZoomChange: (zoomed: boolean) => void;
}) {
  const [naturalRatio, setNaturalRatio] = useState<number | null>(null);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const txAnim = useRef(new Animated.Value(0)).current;
  const tyAnim = useRef(new Animated.Value(0)).current;

  const scaleRef = useRef(1);
  const txRef = useRef(0);
  const tyRef = useRef(0);
  const pinchBaseDist = useRef<number | null>(null);
  const pinchBaseScale = useRef(1);
  const prevTouchCount = useRef(0);
  const lastSingleX = useRef(0);
  const lastSingleY = useRef(0);
  const lastTapRef = useRef(0);

  // Compute tight frame matching the artwork's real aspect ratio so rounded corners hug the image
  // and tapping anywhere outside the actual image closes the lightbox.
  let boxW = maxW;
  let boxH = maxH;
  if (naturalRatio && naturalRatio > 0) {
    if (maxW / maxH > naturalRatio) {
      boxH = maxH;
      boxW = Math.max(120, Math.round(maxH * naturalRatio));
    } else {
      boxW = maxW;
      boxH = Math.max(96, Math.round(maxW / naturalRatio));
    }
  }

  const boxDimsRef = useRef({ w: boxW, h: boxH });
  boxDimsRef.current = { w: boxW, h: boxH };

  const resetZoom = () => {
    scaleRef.current = 1;
    txRef.current = 0;
    tyRef.current = 0;
    onZoomChange(false);
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 8 }),
      Animated.spring(txAnim, { toValue: 0, useNativeDriver: true, friction: 8 }),
      Animated.spring(tyAnim, { toValue: 0, useNativeDriver: true, friction: 8 }),
    ]).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: (evt) => evt.nativeEvent.touches.length >= 2,
      onStartShouldSetPanResponder: (evt) => evt.nativeEvent.touches.length >= 2,
      onMoveShouldSetPanResponderCapture: (evt, gs) => {
        if (evt.nativeEvent.touches.length >= 2) return true;
        if (scaleRef.current > 1.05 && (Math.abs(gs.dx) > 4 || Math.abs(gs.dy) > 4)) return true;
        return false;
      },
      onMoveShouldSetPanResponder: (evt, gs) => {
        if (evt.nativeEvent.touches.length >= 2) return true;
        if (scaleRef.current > 1.05 && (Math.abs(gs.dx) > 4 || Math.abs(gs.dy) > 4)) return true;
        return false;
      },
      onPanResponderTerminationRequest: () => scaleRef.current <= 1.05 && prevTouchCount.current < 2,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        prevTouchCount.current = touches.length;
        if (touches.length >= 2) {
          pinchBaseDist.current = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY,
          );
          pinchBaseScale.current = scaleRef.current;
          onZoomChange(true);
        } else if (touches.length === 1) {
          lastSingleX.current = touches[0].pageX;
          lastSingleY.current = touches[0].pageY;
        }
      },
      onPanResponderMove: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY,
          );
          if (prevTouchCount.current < 2 || pinchBaseDist.current == null || pinchBaseDist.current < 10) {
            pinchBaseDist.current = dist;
            pinchBaseScale.current = scaleRef.current;
          } else {
            const next = Math.max(0.85, Math.min(4, pinchBaseScale.current * (dist / pinchBaseDist.current)));
            scaleRef.current = next;
            scaleAnim.setValue(next);
            onZoomChange(next > 1.04);
          }
          prevTouchCount.current = touches.length;
        } else if (touches.length === 1 && scaleRef.current > 1.05) {
          const cx = touches[0].pageX;
          const cy = touches[0].pageY;
          if (prevTouchCount.current !== 1) {
            // Smooth handoff when lifting 2nd finger after pinch
            lastSingleX.current = cx;
            lastSingleY.current = cy;
            prevTouchCount.current = 1;
            return;
          }
          const dx = cx - lastSingleX.current;
          const dy = cy - lastSingleY.current;
          lastSingleX.current = cx;
          lastSingleY.current = cy;

          const { w, h } = boxDimsRef.current;
          const maxX = ((scaleRef.current - 1) * w) / 2;
          const maxY = ((scaleRef.current - 1) * h) / 2;
          const nx = Math.max(-maxX, Math.min(maxX, txRef.current + dx));
          const ny = Math.max(-maxY, Math.min(maxY, tyRef.current + dy));
          txRef.current = nx;
          tyRef.current = ny;
          txAnim.setValue(nx);
          tyAnim.setValue(ny);
        }
      },
      onPanResponderRelease: () => {
        pinchBaseDist.current = null;
        prevTouchCount.current = 0;
        if (scaleRef.current <= 1.06) {
          resetZoom();
        }
      },
      onPanResponderTerminate: () => {
        pinchBaseDist.current = null;
        prevTouchCount.current = 0;
        if (scaleRef.current <= 1.06) {
          resetZoom();
        }
      },
    }),
  ).current;

  const handleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      if (scaleRef.current > 1.1) {
        resetZoom();
      } else {
        scaleRef.current = 2.2;
        onZoomChange(true);
        Animated.spring(scaleAnim, { toValue: 2.2, useNativeDriver: true, friction: 8 }).start();
      }
    }
    lastTapRef.current = now;
  };

  const handleLoad = (e: ImageLoadEventData) => {
    const nw = e.source?.width;
    const nh = e.source?.height;
    if (nw && nh && nw > 0 && nh > 0) {
      setNaturalRatio(nw / nh);
    }
  };

  if (failed && !item.fallbackSource) {
    return (
      <View style={styles.fallbackCard}>
        <ImageOff size={28} color="rgba(255,255,255,0.65)" />
        <Text style={styles.fallbackTitle}>Artwork Unavailable</Text>
      </View>
    );
  }

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        width: boxW,
        height: boxH,
        borderRadius: 14,
        overflow: 'hidden',
        transform: [{ translateX: txAnim }, { translateY: tyAnim }, { scale: scaleAnim }],
      }}
    >
      <Pressable onPress={handleTap} style={{ width: boxW, height: boxH }}>
        <Image
          source={failed && item.fallbackSource ? item.fallbackSource : { uri: item.uri }}
          style={{ width: boxW, height: boxH }}
          contentFit="contain"
          transition={120}
          cachePolicy="memory-disk"
          onLoad={handleLoad}
          onError={onError}
        />
      </Pressable>
    </Animated.View>
  );
}

/**
 * Minimalist native image viewer:
 * - Dimmed translucent scrim (tap anywhere outside the image to dismiss)
 * - Zero cluttered UI chrome/buttons
 * - Exact aspect-ratio frame hugging the artwork
 * - Native 2-finger pinch-to-zoom + smooth pan + double-tap reset
 * - Horizontal swipe between 2+ images with subtle floating dots
 */
export function ImageLightbox() {
  const { lightbox, closeLightbox } = useApp();
  const { width, height } = useWindowDimensions();
  const pagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [failedUris, setFailedUris] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (lightbox) {
      const start = lightbox.initialIndex ?? 0;
      setIndex(start);
      setIsZoomed(false);
      setFailedUris({});
      setTimeout(() => {
        pagerRef.current?.scrollTo({ x: start * width, animated: false });
      }, 20);
    }
  }, [lightbox, width]);

  if (!lightbox || lightbox.images.length === 0) return null;
  const total = lightbox.images.length;
  // Slightly inset so tapping above, below, or beside the artwork closes effortlessly
  const maxW = Math.min(width * 0.86, 480);
  const maxH = Math.min(height * 0.68, 620);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    if (next !== index && next >= 0 && next < total) {
      setIndex(next);
      setIsZoomed(false);
    }
  };

  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent onRequestClose={closeLightbox}>
      <View style={styles.backdrop}>
        <ScrollView
          ref={pagerRef}
          horizontal
          pagingEnabled
          scrollEnabled={!isZoomed && total > 1}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onMomentumEnd}
          style={{ flex: 1 }}
        >
          {lightbox.images.map((im, i) => (
            <Pressable
              key={`${im.uri}-${i}`}
              onPress={closeLightbox}
              style={[styles.slideWrap, { width, height }]}
            >
              <PinchZoomImage
                item={im}
                maxW={maxW}
                maxH={maxH}
                failed={Boolean(failedUris[im.uri])}
                onError={() => setFailedUris((prev) => ({ ...prev, [im.uri]: true }))}
                onZoomChange={setIsZoomed}
              />
            </Pressable>
          ))}
        </ScrollView>

        {/* Minimal subtle dots only when 2+ images exist */}
        {total > 1 ? (
          <View style={styles.dotsWrap} pointerEvents="none">
            {lightbox.images.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === index
                    ? { width: 18, backgroundColor: '#FFFFFF' }
                    : { width: 7, backgroundColor: 'rgba(255,255,255,0.38)' },
                ]}
              />
            ))}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 10, 0.76)',
  },
  slideWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsWrap: {
    position: 'absolute',
    bottom: 34,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  fallbackCard: {
    padding: 20,
    borderRadius: 14,
    backgroundColor: 'rgba(24,22,22,0.85)',
    alignItems: 'center',
    gap: 8,
  },
  fallbackTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
