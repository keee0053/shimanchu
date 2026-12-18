import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, {
  Circle,
  Marker,
  PROVIDER_GOOGLE,
  type MapPressEvent,
  type MarkerDragStartEndEvent,
  type Region,
} from 'react-native-maps';

import type { Coordinates, PlaceRadius } from '@/domain/entities/island';
import { ThemedText } from '@/presentation/components/themed-text';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';

import { isAndroidMapsEnabled } from './place-map-support';
import type { PlaceMapPickerProps } from './place-map-picker-types';

const DEFAULT_CENTER: Coordinates = {
  latitude: 35.681236,
  longitude: 139.767125,
};

function getDeltaForRadius(radius: PlaceRadius): number {
  if (radius >= 500) return 0.016;
  if (radius >= 200) return 0.008;
  return 0.005;
}

function buildRegion(coords: Coordinates | null, radius: PlaceRadius): Region {
  if (!coords) {
    return {
      latitude: DEFAULT_CENTER.latitude,
      longitude: DEFAULT_CENTER.longitude,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    };
  }
  const delta = getDeltaForRadius(radius);
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

/**
 * 登録場所のピン位置と判定半径を地図上で確認・調整するコンポーネント（iOS / Android）
 */
export function PlaceMapPicker({
  coordinates,
  radius,
  accentColor,
  fillColor,
  focusVersion,
  onChangeCoordinates,
}: PlaceMapPickerProps) {
  const isAndroidWithoutKey = Platform.OS === 'android' && !isAndroidMapsEnabled();
  const mapRef = useRef<MapView | null>(null);
  const [initialRegion] = useState<Region>(() => buildRegion(coordinates, radius));
  const [isMapReady, setIsMapReady] = useState(false);
  const lastFocusedVersionRef = useRef(0);
  const hasCenteredInitialRef = useRef(Boolean(coordinates));

  useEffect(() => {
    if (isAndroidWithoutKey || !isMapReady || !coordinates) {
      return;
    }
    const shouldFocusInitial = !hasCenteredInitialRef.current;
    const shouldFocusExplicit = focusVersion > 0 && focusVersion !== lastFocusedVersionRef.current;

    if (!shouldFocusInitial && !shouldFocusExplicit) {
      return;
    }

    hasCenteredInitialRef.current = true;
    lastFocusedVersionRef.current = focusVersion;
    mapRef.current?.animateToRegion(buildRegion(coordinates, radius), 250);
  }, [coordinates, focusVersion, isAndroidWithoutKey, isMapReady, radius]);

  if (isAndroidWithoutKey) {
    return (
      <View style={styles.fallbackContainer}>
        <ThemedText type="small" style={styles.fallbackText}>
          地図を使うには Google Maps の API
          キーを設定してビルドしてください（現在地から登録できます）
        </ThemedText>
      </View>
    );
  }

  const handleMapPress = (event: MapPressEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    onChangeCoordinates({ latitude, longitude });
  };

  const handleMarkerDragEnd = (event: MarkerDragStartEndEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    onChangeCoordinates({ latitude, longitude });
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        style={styles.map}
        initialRegion={initialRegion}
        onMapReady={() => setIsMapReady(true)}
        onPress={handleMapPress}
      >
        {coordinates && (
          <>
            <Circle
              center={coordinates}
              radius={radius}
              strokeColor={accentColor}
              fillColor={fillColor}
              strokeWidth={2}
            />
            <Marker
              coordinate={coordinates}
              draggable
              pinColor={accentColor}
              onDragEnd={handleMarkerDragEnd}
            />
          </>
        )}
      </MapView>
      <View style={styles.hintBar}>
        <ThemedText type="small" style={styles.hintText}>
          {coordinates ? 'タップ・ドラッグで位置を調整' : '地図をタップして位置を設定'}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
  },
  map: {
    width: '100%',
    height: 260,
  },
  hintBar: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  hintText: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
  fallbackContainer: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  fallbackText: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
});
