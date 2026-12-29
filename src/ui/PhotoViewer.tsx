import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../i18n/strings';
import { useApp } from '../state/AppState';
import { AppText } from './components';
import { palette, radius, space } from './theme';

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const ZOOM_STEP = 0.5;
const DOUBLE_TAP_SCALE = 2.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Full-screen gallery for visit photos:
 * - swipe left/right (or use the arrows) to move between photos
 * - pinch, double-tap or use the +/- controls to zoom, drag to pan while zoomed
 */
export function PhotoViewer(props: {
  uris: string[];
  index: number | null;
  onClose: () => void;
}) {
  const { lang, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [current, setCurrent] = useState(props.index ?? 0);
  const [syncedIndex, setSyncedIndex] = useState<number | null>(props.index);
  const [scaleLabel, setScaleLabel] = useState(1);

  // Switch to the tapped photo in the same render that opens the viewer.
  if (props.index !== syncedIndex) {
    setSyncedIndex(props.index);
    if (props.index !== null) setCurrent(props.index);
  }

  const [scale] = useState(() => new Animated.Value(1));
  const [panX] = useState(() => new Animated.Value(0));
  const [panY] = useState(() => new Animated.Value(0));
  const [pageX] = useState(() => new Animated.Value(0));

  const scaleRef = useRef(1);
  const panXRef = useRef(0);
  const panYRef = useRef(0);
  const pageXRef = useRef(0);
  const pinchDistRef = useRef<number | null>(null);
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);
  const gestureStartRef = useRef(0);
  const movedRef = useRef(false);
  const lastTapRef = useRef(0);

  const count = props.uris.length;
  const uri = props.index !== null ? props.uris[current] : undefined;
  const visible = props.index !== null;

  const applyScale = useCallback(
    (next: number, animate: boolean) => {
      const clamped = clamp(next, MIN_SCALE, MAX_SCALE);
      scaleRef.current = clamped;
      setScaleLabel(clamped);

      const maxX = Math.max(0, (width * (clamped - 1)) / 2);
      const maxY = Math.max(0, (height * (clamped - 1)) / 2);
      if (clamped <= 1) {
        panXRef.current = 0;
        panYRef.current = 0;
      } else {
        panXRef.current = clamp(panXRef.current, -maxX, maxX);
        panYRef.current = clamp(panYRef.current, -maxY, maxY);
      }

      if (animate) {
        Animated.parallel([
          Animated.spring(scale, { toValue: clamped, useNativeDriver: true, friction: 8 }),
          Animated.spring(panX, { toValue: panXRef.current, useNativeDriver: true, friction: 8 }),
          Animated.spring(panY, { toValue: panYRef.current, useNativeDriver: true, friction: 8 }),
        ]).start();
      } else {
        scale.stopAnimation();
        panX.stopAnimation();
        panY.stopAnimation();
        scale.setValue(clamped);
        panX.setValue(panXRef.current);
        panY.setValue(panYRef.current);
      }
    },
    [height, panX, panY, scale, width],
  );

  const resetZoom = useCallback(
    (animate: boolean) => {
      scaleRef.current = 1;
      panXRef.current = 0;
      panYRef.current = 0;
      setScaleLabel(1);
      if (animate) {
        Animated.parallel([
          Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 8 }),
          Animated.spring(panX, { toValue: 0, useNativeDriver: true, friction: 8 }),
          Animated.spring(panY, { toValue: 0, useNativeDriver: true, friction: 8 }),
        ]).start();
      } else {
        scale.stopAnimation();
        panX.stopAnimation();
        panY.stopAnimation();
        scale.setValue(1);
        panX.setValue(0);
        panY.setValue(0);
      }
    },
    [panX, panY, scale],
  );

  const resetPage = useCallback(() => {
    pageX.stopAnimation();
    pageX.setValue(0);
    pageXRef.current = 0;
    pinchDistRef.current = null;
    lastTouchRef.current = null;
  }, [pageX]);

  const handleClose = useCallback(() => {
    resetZoom(false);
    resetPage();
    lastTapRef.current = 0;
    props.onClose();
  }, [props, resetPage, resetZoom]);

  const goTo = useCallback(
    (target: number, exit: 1 | -1, total: number) => {
      if (total < 2 || target < 0 || target >= total) {
        pageXRef.current = 0;
        Animated.spring(pageX, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
        return;
      }
      const distance = width;
      pageXRef.current = 0;
      Animated.timing(pageX, {
        toValue: exit * distance,
        duration: 170,
        useNativeDriver: true,
      }).start(() => {
        setCurrent(target);
        resetZoom(false);
        pageX.setValue(-exit * distance);
        Animated.spring(pageX, {
          toValue: 0,
          useNativeDriver: true,
          friction: 10,
          tension: 70,
        }).start();
      });
    },
    [pageX, resetZoom, width],
  );

  const zoomBy = useCallback(
    (delta: number) => {
      applyScale(scaleRef.current + delta, true);
    },
    [applyScale],
  );

  const settlePan = useCallback(() => {
    const currentScale = scaleRef.current;
    const maxX = Math.max(0, (width * (currentScale - 1)) / 2);
    const maxY = Math.max(0, (height * (currentScale - 1)) / 2);
    panXRef.current = clamp(panXRef.current, -maxX, maxX);
    panYRef.current = clamp(panYRef.current, -maxY, maxY);
    Animated.parallel([
      Animated.spring(panX, { toValue: panXRef.current, useNativeDriver: true, friction: 8 }),
      Animated.spring(panY, { toValue: panYRef.current, useNativeDriver: true, friction: 8 }),
    ]).start();
  }, [height, panX, panY, width]);

  const onResponderGrant = () => {
    gestureStartRef.current = Date.now();
    movedRef.current = false;
    pinchDistRef.current = null;
    lastTouchRef.current = null;
    pageX.stopAnimation();
    pageX.setValue(0);
    pageXRef.current = 0;
  };

  const onResponderMove = (event: GestureResponderEvent) => {
    const touches = event.nativeEvent.touches;
    if (touches.length >= 2) {
      movedRef.current = true;
      const [first, second] = touches;
      const distance = Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY);
      if (pinchDistRef.current === null) {
        pinchDistRef.current = distance;
        lastTouchRef.current = null;
        return;
      }
      const factor = pinchDistRef.current > 0 ? distance / pinchDistRef.current : 1;
      pinchDistRef.current = distance;
      applyScale(scaleRef.current * factor, false);
      return;
    }

    pinchDistRef.current = null;
    const touch = touches[0];
    if (!touch) return;
    const previous = lastTouchRef.current;
    lastTouchRef.current = { x: touch.pageX, y: touch.pageY };
    if (!previous) return;

    const dx = touch.pageX - previous.x;
    const dy = touch.pageY - previous.y;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) movedRef.current = true;

    if (scaleRef.current > 1) {
      const maxX = Math.max(0, (width * (scaleRef.current - 1)) / 2);
      const maxY = Math.max(0, (height * (scaleRef.current - 1)) / 2);
      panXRef.current = clamp(panXRef.current + dx, -maxX, maxX);
      panYRef.current = clamp(panYRef.current + dy, -maxY, maxY);
      panX.setValue(panXRef.current);
      panY.setValue(panYRef.current);
    } else if (count > 1) {
      pageXRef.current = clamp(pageXRef.current + dx, -width, width);
      pageX.setValue(pageXRef.current);
    }
  };

  const onResponderRelease = () => {
    const duration = Date.now() - gestureStartRef.current;

    // Tap / double-tap.
    if (!movedRef.current && duration < 300) {
      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        lastTapRef.current = 0;
        if (scaleRef.current > 1.05) resetZoom(true);
        else applyScale(DOUBLE_TAP_SCALE, true);
      } else {
        lastTapRef.current = now;
      }
      return;
    }

    if (scaleRef.current > 1) {
      settlePan();
      return;
    }

    if (count > 1) {
      const threshold = Math.min(90, width * 0.2);
      const dragged = pageXRef.current;
      const flick = Math.abs(dragged) > 24 && duration < 250;
      const swipedNext = dragged < -threshold || (flick && dragged < 0);
      const swipedPrevious = dragged > threshold || (flick && dragged > 0);
      if (swipedNext && current < count - 1) {
        goTo(current + 1, -1, count);
        return;
      }
      if (swipedPrevious && current > 0) {
        goTo(current - 1, 1, count);
        return;
      }
    }

    pageXRef.current = 0;
    Animated.spring(pageX, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
  };

  const onResponderTerminate = () => {
    pinchDistRef.current = null;
    lastTouchRef.current = null;
    if (scaleRef.current > 1) {
      settlePan();
    } else {
      pageXRef.current = 0;
      Animated.spring(pageX, { toValue: 0, useNativeDriver: true }).start();
    }
  };

  const zoomed = scaleLabel > 1.01;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <View
          style={styles.gestureArea}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={onResponderGrant}
          onResponderMove={onResponderMove}
          onResponderRelease={onResponderRelease}
          onResponderTerminate={onResponderTerminate}
        >
          <Animated.View style={[styles.page, { transform: [{ translateX: pageX }] }]}>
            <Animated.View
              style={[
                styles.zoomLayer,
                { transform: [{ translateX: panX }, { translateY: panY }, { scale }] },
              ]}
            >
              {uri ? <Image source={{ uri }} style={styles.image} resizeMode="contain" /> : null}
            </Animated.View>
          </Animated.View>
        </View>

        {count > 1 ? (
          <View pointerEvents="none" style={[styles.counter, { top: insets.top + space(3) }]}>
            <AppText variant="caption" color={palette.white}>
              {`${current + 1} / ${count}`}
            </AppText>
          </View>
        ) : null}

        <Pressable
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel={t(lang, 'close')}
          style={({ pressed }) => [
            styles.circleButton,
            styles.close,
            { top: insets.top + space(3) },
            rtl ? { left: space(4) } : { right: space(4) },
            pressed && { opacity: 0.75 },
          ]}
        >
          <Ionicons name="close" size={24} color={palette.white} />
        </Pressable>

        {count > 1 && current > 0 ? (
          <Pressable
            onPress={() => goTo(current - 1, 1, count)}
            accessibilityRole="button"
            accessibilityLabel={t(lang, 'previousPhoto')}
            style={({ pressed }) => [
              styles.circleButton,
              styles.navLeft,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Ionicons name="chevron-back" size={24} color={palette.white} />
          </Pressable>
        ) : null}

        {count > 1 && current < count - 1 ? (
          <Pressable
            onPress={() => goTo(current + 1, -1, count)}
            accessibilityRole="button"
            accessibilityLabel={t(lang, 'nextPhoto')}
            style={({ pressed }) => [
              styles.circleButton,
              styles.navRight,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Ionicons name="chevron-forward" size={24} color={palette.white} />
          </Pressable>
        ) : null}

        <View
          pointerEvents="box-none"
          style={[styles.controlsWrap, { bottom: insets.bottom + space(5) }]}
        >
          <View style={styles.controls}>
            <Pressable
              onPress={() => zoomBy(-ZOOM_STEP)}
              disabled={!zoomed}
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'zoomOut')}
              style={({ pressed }) => [
                styles.zoomButton,
                !zoomed && styles.disabled,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Ionicons name="remove" size={22} color={palette.white} />
            </Pressable>
            <Pressable
              onPress={() => resetZoom(true)}
              disabled={!zoomed}
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'resetZoom')}
              style={({ pressed }) => [styles.zoomLevel, pressed && { opacity: 0.7 }]}
            >
              <AppText variant="caption" color={palette.white}>
                {`${Math.round(scaleLabel * 100)}%`}
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => zoomBy(ZOOM_STEP)}
              disabled={scaleLabel >= MAX_SCALE - 0.01}
              accessibilityRole="button"
              accessibilityLabel={t(lang, 'zoomIn')}
              style={({ pressed }) => [
                styles.zoomButton,
                scaleLabel >= MAX_SCALE - 0.01 && styles.disabled,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Ionicons name="add" size={22} color={palette.white} />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,12,22,0.95)' },
  gestureArea: { flex: 1 },
  page: { flex: 1 },
  zoomLayer: { flex: 1 },
  image: { width: '100%', height: '100%' },
  counter: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: { position: 'absolute' },
  navLeft: { position: 'absolute', left: space(3), top: '50%', marginTop: -22 },
  navRight: { position: 'absolute', right: space(3), top: '50%', marginTop: -22 },
  controlsWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    padding: space(1.5),
    borderRadius: radius.pill,
    backgroundColor: 'rgba(8,12,22,0.6)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomLevel: {
    minWidth: 64,
    height: 40,
    paddingHorizontal: space(2),
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
});
