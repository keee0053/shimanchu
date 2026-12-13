/**
 * プロフィール画像の最大ファイルサイズ（バイト: 2MB）
 */
export const PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/**
 * プロフィール画像として許可される MIME タイプと対応する拡張子
 */
export const PROFILE_IMAGE_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

export type ProfileImageMimeType = keyof typeof PROFILE_IMAGE_EXTENSIONS;

/**
 * 端末で縮小するときの最大縦横サイズ（ピクセル）
 */
export const PROFILE_IMAGE_MAX_DIMENSION = 512;

/**
 * 端末から選択した直後のプロフィール画像（切り抜き前）
 */
export type PickedProfileImage = {
  uri: string;
  width: number;
  height: number;
};

/**
 * 表示画像上の正方形切り抜き枠（画面表示サイズ基準の座標系）
 */
export type SquareCropBox = {
  x: number;
  y: number;
  size: number;
};

/**
 * 切り抜き枠の四隅ハンドル位置
 */
export type CropCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/**
 * 元画像のピクセル座標系における正方形の切り抜き範囲
 */
export type ProfileImageCropRect = {
  originX: number;
  originY: number;
  width: number;
  height: number;
};

/**
 * 端末で選択・縮小圧縮されたアップロード前のプロフィール画像
 */
export type PreparedProfileImage = {
  uri: string;
  mimeType: ProfileImageMimeType;
  sizeBytes: number;
  width: number;
  height: number;
};

/**
 * Storage バケット上のプロフィール画像メタ情報
 */
export type StoredProfileImage = {
  path: string;
  createdAt: string | null;
};
