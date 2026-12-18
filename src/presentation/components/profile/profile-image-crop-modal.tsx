import { Image } from 'expo-image';
import React, { useState } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, Mask, Path, Rect } from 'react-native-svg';

import type {
  CropCorner,
  PickedProfileImage,
  ProfileImageCropRect,
  SquareCropBox,
} from '@/domain/entities/profile-image';
import {
  calculateFittedImageSize,
  convertSquareCropBoxToImageRect,
  createInitialSquareCropBox,
  moveSquareCropBox,
  resizeSquareCropBox,
} from '@/domain/services/profile-image';
import { ThemedText } from '@/presentation/components/themed-text';
import { Spacing } from '@/presentation/constants/theme';
import { useTheme } from '@/presentation/hooks/use-theme';

const CORNER_HIT_RADIUS = 38;
const BOX_EDGE_SLOP = 12;
const STAGE_HIT_PADDING = 20;
const MIN_CROP_BOX_SIZE = 64;

type ProfileImageCropModalProps = {
  image: PickedProfileImage | null;
  isSubmitting: boolean;
  guideShape?: 'circle' | 'roundedSquare';
  onCancel: () => void;
  onComplete: (cropRect: ProfileImageCropRect) => void;
};

function findNearestCorner(x: number, y: number, box: SquareCropBox): CropCorner | null {
  const corners: { corner: CropCorner; cx: number; cy: number }[] = [
    { corner: 'top-left', cx: box.x, cy: box.y },
    { corner: 'top-right', cx: box.x + box.size, cy: box.y },
    { corner: 'bottom-left', cx: box.x, cy: box.y + box.size },
    { corner: 'bottom-right', cx: box.x + box.size, cy: box.y + box.size },
  ];

  let nearest: CropCorner | null = null;
  let minDistance = CORNER_HIT_RADIUS;
  for (const item of corners) {
    const distance = Math.hypot(x - item.cx, y - item.cy);
    if (distance <= minDistance) {
      minDistance = distance;
      nearest = item.corner;
    }
  }
  return nearest;
}

function isInsideCropBox(x: number, y: number, box: SquareCropBox): boolean {
  return (
    x >= box.x - BOX_EDGE_SLOP &&
    x <= box.x + box.size + BOX_EDGE_SLOP &&
    y >= box.y - BOX_EDGE_SLOP &&
    y <= box.y + box.size + BOX_EDGE_SLOP
  );
}

type CropEditorProps = {
  image: PickedProfileImage;
  displayedWidth: number;
  displayedHeight: number;
  topInset: number;
  bottomInset: number;
  isSubmitting: boolean;
  guideShape: 'circle' | 'roundedSquare';
  onCancel: () => void;
  onComplete: (cropRect: ProfileImageCropRect) => void;
};

function CropEditor({
  image,
  displayedWidth,
  displayedHeight,
  topInset,
  bottomInset,
  isSubmitting,
  guideShape,
  onCancel,
  onComplete,
}: CropEditorProps) {
  const theme = useTheme();
  const [cropBox, setCropBox] = useState<SquareCropBox>(() =>
    createInitialSquareCropBox(displayedWidth, displayedHeight),
  );

  const [panResponder] = useState(() => {
    const gesture: {
      mode: 'none' | 'move' | CropCorner;
      startBox: SquareCropBox;
    } = {
      mode: 'none',
      startBox: createInitialSquareCropBox(displayedWidth, displayedHeight),
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const touchX = evt.nativeEvent.locationX - STAGE_HIT_PADDING;
        const touchY = evt.nativeEvent.locationY - STAGE_HIT_PADDING;
        setCropBox((prev) => {
          gesture.startBox = prev;
          const corner = findNearestCorner(touchX, touchY, prev);
          if (corner) {
            gesture.mode = corner;
          } else if (isInsideCropBox(touchX, touchY, prev)) {
            gesture.mode = 'move';
          } else {
            gesture.mode = 'none';
          }
          return prev;
        });
      },
      onPanResponderMove: (_evt, gestureState) => {
        const { dx, dy } = gestureState;
        if (gesture.mode === 'none') {
          return;
        }
        if (gesture.mode === 'move') {
          setCropBox(moveSquareCropBox(gesture.startBox, dx, dy, displayedWidth, displayedHeight));
          return;
        }
        setCropBox(
          resizeSquareCropBox(
            gesture.startBox,
            gesture.mode,
            dx,
            dy,
            displayedWidth,
            displayedHeight,
            MIN_CROP_BOX_SIZE,
          ),
        );
      },
      onPanResponderRelease: () => {
        gesture.mode = 'none';
      },
      onPanResponderTerminate: () => {
        gesture.mode = 'none';
      },
    });
  });

  const handleConfirm = () => {
    if (isSubmitting) {
      return;
    }
    const cropRect = convertSquareCropBoxToImageRect({
      box: cropBox,
      displayedWidth,
      displayedHeight,
      imageWidth: image.width,
      imageHeight: image.height,
    });
    onComplete(cropRect);
  };

  const handleArmLength = Math.min(20, cropBox.size / 3);
  const rightEdge = cropBox.x + cropBox.size;
  const bottomEdge = cropBox.y + cropBox.size;
  const cornerPath = [
    `M ${cropBox.x} ${cropBox.y + handleArmLength} L ${cropBox.x} ${cropBox.y} L ${cropBox.x + handleArmLength} ${cropBox.y}`,
    `M ${rightEdge - handleArmLength} ${cropBox.y} L ${rightEdge} ${cropBox.y} L ${rightEdge} ${cropBox.y + handleArmLength}`,
    `M ${cropBox.x} ${bottomEdge - handleArmLength} L ${cropBox.x} ${bottomEdge} L ${cropBox.x + handleArmLength} ${bottomEdge}`,
    `M ${rightEdge - handleArmLength} ${bottomEdge} L ${rightEdge} ${bottomEdge} L ${rightEdge} ${bottomEdge - handleArmLength}`,
  ].join(' ');

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <View style={[styles.header, { paddingTop: Math.max(topInset, Spacing.three) }]}>
        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={onCancel}
          style={({ pressed }) => [
            styles.headerButton,
            { backgroundColor: theme.field },
            isSubmitting && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <ThemedText type="smallBold" style={{ color: theme.text }}>
            キャンセル
          </ThemedText>
        </Pressable>

        <ThemedText type="smallBold" style={[styles.headerTitle, { color: theme.text }]}>
          画像を調整
        </ThemedText>

        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={handleConfirm}
          style={({ pressed }) => [
            styles.headerButton,
            { backgroundColor: theme.primary },
            isSubmitting && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
            {isSubmitting ? '処理中...' : '完了'}
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.stage} pointerEvents={isSubmitting ? 'none' : 'auto'}>
        <View
          style={{
            width: displayedWidth + STAGE_HIT_PADDING * 2,
            height: displayedHeight + STAGE_HIT_PADDING * 2,
            padding: STAGE_HIT_PADDING,
          }}
          {...panResponder.panHandlers}
        >
          <View
            pointerEvents="none"
            style={[
              styles.imageFrame,
              {
                width: displayedWidth,
                height: displayedHeight,
                backgroundColor: theme.placeholder,
              },
            ]}
          >
            <Image
              source={{ uri: image.uri }}
              contentFit="fill"
              style={{ width: displayedWidth, height: displayedHeight }}
            />
            <Svg width={displayedWidth} height={displayedHeight} style={StyleSheet.absoluteFill}>
              <Defs>
                <Mask id="profile-crop-box-mask">
                  <Rect width={displayedWidth} height={displayedHeight} fill="white" />
                  <Rect
                    x={cropBox.x}
                    y={cropBox.y}
                    width={cropBox.size}
                    height={cropBox.size}
                    fill="black"
                  />
                </Mask>
              </Defs>
              <Rect
                width={displayedWidth}
                height={displayedHeight}
                fill="rgba(0, 0, 0, 0.58)"
                mask="url(#profile-crop-box-mask)"
              />
              <Line
                x1={cropBox.x + cropBox.size / 3}
                y1={cropBox.y}
                x2={cropBox.x + cropBox.size / 3}
                y2={bottomEdge}
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={1}
              />
              <Line
                x1={cropBox.x + (cropBox.size * 2) / 3}
                y1={cropBox.y}
                x2={cropBox.x + (cropBox.size * 2) / 3}
                y2={bottomEdge}
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={1}
              />
              <Line
                x1={cropBox.x}
                y1={cropBox.y + cropBox.size / 3}
                x2={rightEdge}
                y2={cropBox.y + cropBox.size / 3}
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={1}
              />
              <Line
                x1={cropBox.x}
                y1={cropBox.y + (cropBox.size * 2) / 3}
                x2={rightEdge}
                y2={cropBox.y + (cropBox.size * 2) / 3}
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={1}
              />
              {guideShape === 'circle' ? (
                <Circle
                  cx={cropBox.x + cropBox.size / 2}
                  cy={cropBox.y + cropBox.size / 2}
                  r={cropBox.size / 2}
                  stroke="rgba(255, 255, 255, 0.45)"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  fill="none"
                />
              ) : (
                <Rect
                  x={cropBox.x}
                  y={cropBox.y}
                  width={cropBox.size}
                  height={cropBox.size}
                  rx={cropBox.size * 0.21}
                  ry={cropBox.size * 0.21}
                  stroke="rgba(255, 255, 255, 0.45)"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  fill="none"
                />
              )}
              <Rect
                x={cropBox.x}
                y={cropBox.y}
                width={cropBox.size}
                height={cropBox.size}
                stroke="#FFFFFF"
                strokeWidth={1.5}
                fill="none"
              />
              <Path
                d={cornerPath}
                stroke={theme.accent}
                strokeWidth={4}
                strokeLinecap="square"
                strokeLinejoin="miter"
                fill="none"
              />
            </Svg>
          </View>
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(bottomInset, Spacing.four) }]}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.hintText}>
          枠をドラッグして移動・四隅をドラッグして大きさを調整できます
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={() => setCropBox(createInitialSquareCropBox(displayedWidth, displayedHeight))}
          style={({ pressed }) => [
            styles.resetButton,
            { backgroundColor: theme.accentSoft },
            isSubmitting && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <ThemedText type="smallBold" style={{ color: theme.text }}>
            ↺ 枠をリセット
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * 選択したプロフィール画像上で切り抜き枠を自由に移動・リサイズし、「完了」で確定するモーダル
 */
export function ProfileImageCropModal({
  image,
  isSubmitting,
  guideShape = 'circle',
  onCancel,
  onComplete,
}: ProfileImageCropModalProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const maxStageWidth = Math.max(200, windowWidth - 48);
  const maxStageHeight = Math.max(200, windowHeight - insets.top - insets.bottom - 180);
  const fitted = image
    ? calculateFittedImageSize(image.width, image.height, maxStageWidth, maxStageHeight)
    : null;

  return (
    <Modal
      visible={Boolean(image && fitted)}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => {
        if (!isSubmitting) {
          onCancel();
        }
      }}
    >
      {image && fitted ? (
        <CropEditor
          key={`${image.uri}-${Math.round(fitted.width)}x${Math.round(fitted.height)}`}
          image={image}
          displayedWidth={fitted.width}
          displayedHeight={fitted.height}
          topInset={insets.top}
          bottomInset={insets.bottom}
          isSubmitting={isSubmitting}
          guideShape={guideShape}
          onCancel={onCancel}
          onComplete={onComplete}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
  },
  // 「キャンセル」「完了」。プロフィール編集のボタンと同じ丸い形にする
  headerButton: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
  },
  headerTitle: {
    fontSize: 16,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageFrame: {
    position: 'relative',
  },
  footer: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.two,
    alignItems: 'center',
  },
  hintText: {
    textAlign: 'center',
  },
  resetButton: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.75,
  },
});
