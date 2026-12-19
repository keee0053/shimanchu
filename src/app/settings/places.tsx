import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Coordinates, PlaceIslandType } from '@/domain/entities/island';
import { CurrentIslandCard } from '@/presentation/components/location/current-island-card';
import { NoticeBox } from '@/presentation/components/location/notice-box';
import { PlaceMapPicker } from '@/presentation/components/location/place-map-picker';
import { isPlaceMapEnabled } from '@/presentation/components/location/place-map-support';
import { PlaceRadiusSelector } from '@/presentation/components/location/place-radius-selector';
import { PlaceTypeTabs } from '@/presentation/components/location/place-type-tabs';
import { ThemedText } from '@/presentation/components/themed-text';
import { PLACE_ISLAND_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useAskBackgroundLocation } from '@/presentation/hooks/use-ask-background-location';
import { useDisplayedIsland } from '@/presentation/hooks/use-displayed-island';
import { usePlaceDrafts } from '@/presentation/hooks/use-place-drafts';
import {
  useCurrentPositionForRegistration,
  useRegisteredPlaces,
  useRemoveRegisteredPlace,
  useSaveRegisteredPlace,
} from '@/presentation/queries/places';
import { useUpdateMyLocation } from '@/presentation/queries/presence';

const CURRENT_POSITION_ERROR_MESSAGE =
  '現在地を取得できませんでした。位置情報の許可を確認してください。';

function buildSyncFailedNotice(actionSummary: string): string {
  return `${actionSummary}が、同期に失敗しました。`;
}

export default function PlacesSettingsScreen() {
  const [selectedType, setSelectedType] = useState<PlaceIslandType>('home');
  const [focusVersion, setFocusVersion] = useState(0);
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const placesQuery = useRegisteredPlaces();
  const { displayedIsland } = useDisplayedIsland();
  const askBackgroundLocation = useAskBackgroundLocation();

  const updateLocationMutation = useUpdateMyLocation();
  const currentPositionMutation = useCurrentPositionForRegistration();
  const savePlaceMutation = useSaveRegisteredPlace();
  const removePlaceMutation = useRemoveRegisteredPlace();

  const savedPlaces = placesQuery.data;
  const {
    savedPlaceForTab,
    draftCoords,
    draftRadius,
    updateDraft,
    clearDraftIfUnchanged,
    getDraftVersion,
    hasLocationForType,
  } = usePlaceDrafts(selectedType, savedPlaces);

  const isAndroid = Platform.OS === 'android';
  const isWeb = Platform.OS === 'web';
  const canUseMap = isPlaceMapEnabled();
  const shouldSaveCurrentPositionDirectly = isAndroid && !canUseMap;
  const isFetchingCurrentPosition =
    currentPositionMutation.isPending ||
    (shouldSaveCurrentPositionDirectly && savePlaceMutation.isPending);
  const gpsButtonLabel = shouldSaveCurrentPositionDirectly
    ? isFetchingCurrentPosition
      ? '登録中…'
      : '現在地を登録'
    : isWeb
      ? isFetchingCurrentPosition
        ? '取得中…'
        : '現在地を取得'
      : isFetchingCurrentPosition
        ? '取得中…'
        : '現在地にピンを置く';

  const tabMeta = PLACE_ISLAND_LABELS[selectedType];

  const clearFeedback = () => {
    setPermissionNotice(null);
    setActionMessage(null);
  };

  const handleSelectTab = (type: PlaceIslandType) => {
    setSelectedType(type);
    clearFeedback();
    if (hasLocationForType(type)) {
      setFocusVersion((v) => v + 1);
    }
  };

  const handleRefreshIsland = async () => {
    clearFeedback();
    try {
      const result = await updateLocationMutation.mutateAsync({ requestPermission: true });
      if (result.islandType === 'drifting') {
        setPermissionNotice('位置情報を取得できなかったため「漂流中」になっています');
      }
    } catch {
      setPermissionNotice('更新に失敗しました。通信環境を確認してください。');
    }
  };

  const handleFetchCurrentPosition = async () => {
    clearFeedback();
    const targetType = selectedType;
    const targetRadius = draftRadius;
    const targetLabel = PLACE_ISLAND_LABELS[targetType].label;
    const targetVersion = getDraftVersion(targetType);

    let coords: Coordinates | null;
    try {
      coords = await currentPositionMutation.mutateAsync();
    } catch {
      setPermissionNotice(CURRENT_POSITION_ERROR_MESSAGE);
      return;
    }

    if (!coords) {
      setPermissionNotice(CURRENT_POSITION_ERROR_MESSAGE);
      return;
    }

    if (shouldSaveCurrentPositionDirectly) {
      try {
        const { evaluation, syncFailed } = await savePlaceMutation.mutateAsync({
          type: targetType,
          place: {
            coordinates: coords,
            radius: targetRadius,
          },
          coords,
          onPlacesCommitted: () => {
            clearDraftIfUnchanged(targetType, targetVersion);
          },
        });
        // 現在地からそのまま登録したときも、アプリを閉じていても出入りを反映するか聞く（#71）
        void askBackgroundLocation();
        if (syncFailed || !evaluation) {
          setPermissionNotice(buildSyncFailedNotice(`${targetLabel}を保存しました`));
          return;
        }
        setActionMessage(`${targetLabel}を保存しました`);
      } catch {
        setPermissionNotice(`${targetLabel}の保存に失敗しました`);
      }
      return;
    }

    updateDraft({ coordinates: coords });
    setFocusVersion((v) => v + 1);
    setActionMessage(isWeb ? '現在地を取得しました' : '現在地にピンを置きました');
  };

  const handleSavePlace = async () => {
    if (!draftCoords) {
      return;
    }
    clearFeedback();
    const targetType = selectedType;
    const targetLabel = PLACE_ISLAND_LABELS[targetType].label;
    const targetVersion = getDraftVersion(targetType);

    try {
      const { evaluation, syncFailed } = await savePlaceMutation.mutateAsync({
        type: targetType,
        place: {
          coordinates: draftCoords,
          radius: draftRadius,
        },
        onPlacesCommitted: () => {
          clearDraftIfUnchanged(targetType, targetVersion);
        },
      });
      // 場所を登録できたら、アプリを閉じていても出入りを反映するか聞く（まだ聞いていないときだけ。#71）
      void askBackgroundLocation();
      if (syncFailed || !evaluation) {
        setPermissionNotice(buildSyncFailedNotice(`${targetLabel}を保存しました`));
        return;
      }
      setActionMessage(`${targetLabel}を保存しました`);
    } catch {
      setPermissionNotice(`${targetLabel}の保存に失敗しました`);
    }
  };

  const handleRemovePlace = () => {
    if (isWeb) {
      return;
    }
    const targetType = selectedType;
    const targetLabel = PLACE_ISLAND_LABELS[targetType].label;
    Alert.alert(`${targetLabel}の登録を解除しますか？`, undefined, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '解除する',
        style: 'destructive',
        onPress: async () => {
          clearFeedback();
          const targetVersion = getDraftVersion(targetType);
          try {
            const { evaluation, syncFailed } = await removePlaceMutation.mutateAsync({
              type: targetType,
              onPlacesCommitted: () => {
                clearDraftIfUnchanged(targetType, targetVersion);
              },
            });
            if (syncFailed || !evaluation) {
              setPermissionNotice(buildSyncFailedNotice(`${targetLabel}の登録を解除しました`));
              return;
            }
            setActionMessage(`${targetLabel}の登録を解除しました`);
          } catch {
            setPermissionNotice(`${targetLabel}の解除に失敗しました`);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: '場所の登録',
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
          headerTitleStyle: { color: PROFILE_UI_COLORS.text },
        }}
      />
      <SafeAreaView edges={['bottom']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          <CurrentIslandCard
            displayedIsland={displayedIsland}
            isRefreshing={updateLocationMutation.isPending}
            onRefresh={() => void handleRefreshIsland()}
          />

          <PlaceTypeTabs
            selectedType={selectedType}
            savedPlaces={savedPlaces}
            onSelect={handleSelectTab}
          />

          <Pressable
            accessibilityRole="button"
            disabled={isFetchingCurrentPosition}
            onPress={() => void handleFetchCurrentPosition()}
            style={({ pressed }) => [
              styles.gpsButton,
              isFetchingCurrentPosition && styles.disabled,
              pressed && styles.pressed,
            ]}
          >
            <ThemedText type="smallBold" style={styles.gpsButtonText}>
              {gpsButtonLabel}
            </ThemedText>
          </Pressable>

          {permissionNotice && <NoticeBox message={permissionNotice} />}
          {actionMessage && <NoticeBox message={actionMessage} />}

          <PlaceMapPicker
            coordinates={draftCoords}
            radius={draftRadius}
            accentColor={tabMeta.accentColor}
            fillColor={tabMeta.fillColor}
            focusVersion={focusVersion}
            onChangeCoordinates={(coords) => {
              updateDraft({ coordinates: coords });
              setActionMessage(null);
            }}
          />

          <PlaceRadiusSelector
            selectedRadius={draftRadius}
            onSelect={(radius) => updateDraft({ radius })}
          />

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={!draftCoords || savePlaceMutation.isPending}
              onPress={() => void handleSavePlace()}
              style={({ pressed }) => [
                styles.saveButton,
                (!draftCoords || savePlaceMutation.isPending) && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="smallBold" style={styles.saveButtonText}>
                {savePlaceMutation.isPending ? '保存中…' : '保存する'}
              </ThemedText>
            </Pressable>

            {!isWeb && savedPlaceForTab && (
              <Pressable
                accessibilityRole="button"
                disabled={removePlaceMutation.isPending}
                onPress={handleRemovePlace}
                style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
              >
                <ThemedText type="smallBold" style={styles.removeButtonText}>
                  登録を解除
                </ThemedText>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_UI_COLORS.surface,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  gpsButton: {
    backgroundColor: PROFILE_UI_COLORS.accentSoft,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  gpsButtonText: {
    color: PROFILE_UI_COLORS.text,
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  saveButton: {
    backgroundColor: PROFILE_UI_COLORS.accent,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveButtonText: {
    color: PROFILE_UI_COLORS.onAccent,
  },
  removeButton: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.error,
  },
  removeButtonText: {
    color: PROFILE_UI_COLORS.error,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
