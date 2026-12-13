import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { StoredProfileImage } from '@/domain/entities/profile-image';
import type {
  ProfileImageStorageRepository,
  UploadProfileImageInput,
} from '@/domain/repositories/profile-image-repository';
import {
  buildProfileImagePath,
  isValidProfileImagePath,
  isValidProfileImageSize,
} from '@/domain/services/profile-image';

import { supabase } from './client';

const PROFILE_IMAGE_BUCKET = 'profile-images';
const PROFILE_IMAGE_SIGNED_URL_EXPIRES_IN_SECONDS = 60 * 60;
const STORAGE_PAGE_LIMIT = 100;

async function requireCurrentUserId(): Promise<string> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  if (!session?.user?.id) {
    throw new Error('プロフィール画像を操作するにはログインが必要です。');
  }
  return session.user.id;
}

async function readFileAsArrayBuffer(uri: string): Promise<ArrayBuffer> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    return await response.arrayBuffer();
  }
  const file = new File(uri);
  return await file.arrayBuffer();
}

export const supabaseProfileImageRepository: ProfileImageStorageRepository = {
  async uploadMyProfileImage(input: UploadProfileImageInput): Promise<string> {
    const userId = await requireCurrentUserId();

    const arrayBuffer = await readFileAsArrayBuffer(input.uri);
    if (!isValidProfileImageSize(arrayBuffer.byteLength)) {
      throw new Error('画像サイズが上限（2MB）を超えているか、ファイルが空です。');
    }

    const filePath = buildProfileImagePath(userId, Crypto.randomUUID(), input.mimeType);
    const { data, error } = await supabase.storage
      .from(PROFILE_IMAGE_BUCKET)
      .upload(filePath, arrayBuffer, {
        contentType: input.mimeType,
        upsert: false,
      });

    if (error) {
      throw error;
    }

    return data.path;
  },

  /**
   * 自分の `profiles.image_path` を更新する。
   * 初回プロフィール設定など `profiles` 行の作成前は 0 件更新となるため、ユースケース／コンポーネント側では `updateProfileRecord: false` を指定して利用する。
   */
  async updateMyProfileImagePath(imagePath: string | null): Promise<void> {
    const userId = await requireCurrentUserId();

    if (imagePath !== null && !isValidProfileImagePath(imagePath, userId)) {
      throw new Error('プロフィール画像の保存先パスが不正です。');
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({ image_path: imagePath })
      .eq('id', userId)
      .select('id');

    if (error) {
      throw error;
    }
    if (!data || data.length === 0) {
      throw new Error('プロフィールの保存に失敗しました。時間をおいてもう一度お試しください。');
    }
  },

  async getSignedProfileImageUrl(imagePath: string): Promise<string> {
    if (!imagePath) {
      throw new Error('プロフィール画像のパスが指定されていません。');
    }

    const { data, error } = await supabase.storage
      .from(PROFILE_IMAGE_BUCKET)
      .createSignedUrl(imagePath, PROFILE_IMAGE_SIGNED_URL_EXPIRES_IN_SECONDS);

    if (error) {
      throw error;
    }
    if (!data?.signedUrl) {
      throw new Error('プロフィール画像の署名付き URL を取得できませんでした。');
    }

    return data.signedUrl;
  },

  async deleteProfileImage(imagePath: string): Promise<void> {
    if (!imagePath) {
      return;
    }

    const { error } = await supabase.storage.from(PROFILE_IMAGE_BUCKET).remove([imagePath]);
    if (error) {
      throw error;
    }
  },

  async findMyActiveProfileImagePath(): Promise<
    { exists: true; userId: string; imagePath: string | null } | { exists: false }
  > {
    const userId = await requireCurrentUserId();
    const { data, error } = await supabase
      .from('profiles')
      .select('image_path')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return { exists: false };
    }
    return { exists: true, userId, imagePath: data.image_path };
  },

  async listMyProfileImages(userId: string): Promise<StoredProfileImage[]> {
    if ((await requireCurrentUserId()) !== userId) {
      return [];
    }

    const images: StoredProfileImage[] = [];
    for (let offset = 0; ; offset += STORAGE_PAGE_LIMIT) {
      const { data, error } = await supabase.storage
        .from(PROFILE_IMAGE_BUCKET)
        .list(userId, { limit: STORAGE_PAGE_LIMIT, offset });

      if (error) {
        throw error;
      }
      if (!data || data.length === 0) {
        break;
      }

      for (const item of data) {
        if (item.id !== null && item.name) {
          images.push({
            path: `${userId}/${item.name}`,
            createdAt: item.created_at ?? null,
          });
        }
      }

      if (data.length < STORAGE_PAGE_LIMIT) {
        break;
      }
    }

    return images;
  },

  async deleteProfileImages(imagePaths: string[]): Promise<void> {
    for (let i = 0; i < imagePaths.length; i += STORAGE_PAGE_LIMIT) {
      const chunk = imagePaths.slice(i, i + STORAGE_PAGE_LIMIT);
      if (chunk.length === 0) continue;
      const { error } = await supabase.storage.from(PROFILE_IMAGE_BUCKET).remove(chunk);
      if (error) {
        throw error;
      }
    }
  },
};
