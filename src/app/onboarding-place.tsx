import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Coordinates } from '@/domain/entities/island';
import { NoticeBox } from '@/presentation/components/location/notice-box';
import { PlaceMapPicker } from '@/presentation/components/location/place-map-picker';
import { isPlaceMapEnabled } from '@/presentation/components/location/place-map-support';
import { PlaceRadiusSelector } from '@/presentation/components/location/place-radius-selector';
import { ThemedText } from '@/presentation/components/themed-text';
import { PLACE_ISLAND_LABELS } from '@/presentation/constants/island';
import { PROFILE_UI_COLORS } from '@/presentation/constants/profile';
import { Spacing } from '@/presentation/constants/theme';
import { useAskBackgroundLocation } from '@/presentation/hooks/use-ask-background-location';
import { usePlaceDrafts } from '@/presentation/hooks/use-place-drafts';
import {
  useCurrentPositionForRegistration,
  useRegisteredPlaces,
  useSaveRegisteredPlace,
} from '@/presentation/queries/places';
import { useRegistrationDraftStore } from '@/presentation/stores/registration-draft-store';

const CURRENT_POSITION_ERROR_MESSAGE =
  '現在地を取得できませんでした。位置情報の許可を確認してください。';

/**
 * 新規登録（アバター保存）の直後にだけ表示する、家の場所登録画面（#200）。
 * 登録またはスキップが終わると、画面の振り分け（src/app/_layout.tsx）がホームへ移す
 */
export default function OnboardingPlaceScreen() {
  const [focusVersion, setFocusVersion] = useState(0);
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [hasSavedHome, setHasSavedHome] = useState(false);

  const finishHomePlaceSetup = useRegistrationDraftStore((s) => s.finishHomePlaceSetup);
  const placesQuery = useRegisteredPlaces();
  const currentPositionMutation = useCurrentPositionForRegistration();
  const savePlaceMutation = useSaveRegisteredPlace();
  const askBackgroundLocation = useAskBackgroundLocation();

  const { draftCoords, draftRadius, updateDraft, clearDraftIfUnchanged, getDraftVersion } =
    usePlaceDrafts('home', placesQuery.data);

  const isAndroid = Platform.OS === 'android';
  const isWeb = Platform.OS === 'web';
  const canUseMap = isPlaceMapEnabled();
  const shouldSaveCurrentPositionDirectly = isAndroid && !canUseMap;
  const isFetchingCurrentPosition =
    currentPositionMutation.isPending ||
    (shouldSaveCurrentPositionDirectly && savePlaceMutation.isPending);
  const isBusy = isFetchingCurrentPosition || savePlaceMutation.isPending;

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

  const homeMeta = PLACE_ISLAND_LABELS.home;

  const clearFeedback = () => {
    setPermissionNotice(null);
    setActionMessage(null);
  };

  const handleFetchCurrentPosition = async () => {
    if (isBusy) {
      return;
    }
    clearFeedback();
    const targetRadius = draftRadius;
    const targetVersion = getDraftVersion('home');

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
          type: 'home',
          place: {
            coordinates: coords,
            radius: targetRadius,
          },
          coords,
          onPlacesCommitted: () => {
            clearDraftIfUnchanged('home', targetVersion);
          },
        });
        // 家を登録できたら、アプリを閉じていても出入りを反映するか聞く（断られても登録は続けられる。#71）
        void askBackgroundLocation();
        if (syncFailed || !evaluation) {
          setHasSavedHome(true);
          setPermissionNotice(
            '家を保存しましたが、同期に失敗しました。「ホームへ進む」から続行できます。',
          );
          return;
        }
        finishHomePlaceSetup();
      } catch {
        setPermissionNotice('家の保存に失敗しました');
      }
      return;
    }

    updateDraft({ coordinates: coords });
    setFocusVersion((v) => v + 1);
    setActionMessage(isWeb ? '現在地を取得しました' : '現在地にピンを置きました');
  };

  const handleSavePlace = async () => {
    if (!draftCoords || isBusy) {
      return;
    }
    clearFeedback();
    const targetVersion = getDraftVersion('home');

    try {
      const { evaluation, syncFailed } = await savePlaceMutation.mutateAsync({
        type: 'home',
        place: {
          coordinates: draftCoords,
          radius: draftRadius,
        },
        onPlacesCommitted: () => {
          clearDraftIfUnchanged('home', targetVersion);
        },
      });
      // 家を登録できたら、アプリを閉じていても出入りを反映するか聞く（断られても登録は続けられる。#71）
      void askBackgroundLocation();
      if (syncFailed || !evaluation) {
        setHasSavedHome(true);
        setPermissionNotice(
          '家を保存しましたが、同期に失敗しました。「ホームへ進む」から続行できます。',
        );
        return;
      }
      finishHomePlaceSetup();
    } catch {
      setPermissionNotice('家の保存に失敗しました');
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: '家の場所を登録',
          headerStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          contentStyle: { backgroundColor: PROFILE_UI_COLORS.surface },
          headerShadowVisible: false,
          headerTintColor: PROFILE_UI_COLORS.text,
          headerTitleStyle: { color: PROFILE_UI_COLORS.text },
          headerBackVisible: false,
          gestureEnabled: false,
        }}
      />
      <SafeAreaView edges={['bottom']} style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
        >
          <View style={styles.introCard}>
            <ThemedText type="smallBold" style={styles.introTitle}>
              まずは家の場所を登録しましょう
            </ThemedText>
            <ThemedText type="small" style={styles.introBody}>
              家にいるとき、ホームの「家」の島に表示されます。学校や場所の変更はあとからマイページで設定できます。
            </ThemedText>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={isBusy}
            onPress={() => void handleFetchCurrentPosition()}
            style={({ pressed }) => [
              styles.gpsButton,
              isBusy && styles.disabled,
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
            accentColor={homeMeta.accentColor}
            fillColor={homeMeta.fillColor}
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
              disabled={!draftCoords || isBusy}
              onPress={() => void handleSavePlace()}
              style={({ pressed }) => [
                styles.saveButton,
                (!draftCoords || isBusy) && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="smallBold" style={styles.saveButtonText}>
                {savePlaceMutation.isPending ? '保存中…' : '家を登録してはじめる'}
              </ThemedText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={isBusy}
              onPress={finishHomePlaceSetup}
              style={({ pressed }) => [
                styles.skipButton,
                isBusy && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <ThemedText type="smallBold" style={styles.skipButtonText}>
                {hasSavedHome ? 'ホームへ進む' : 'あとで登録する'}
              </ThemedText>
            </Pressable>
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
  introCard: {
    backgroundColor: PROFILE_UI_COLORS.surfaceCard,
    borderWidth: 1,
    borderColor: PROFILE_UI_COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  introTitle: {
    fontSize: 16,
    color: PROFILE_UI_COLORS.text,
  },
  introBody: {
    color: PROFILE_UI_COLORS.textSecondary,
    lineHeight: 20,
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
  skipButton: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  skipButtonText: {
    color: PROFILE_UI_COLORS.textSecondary,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});
