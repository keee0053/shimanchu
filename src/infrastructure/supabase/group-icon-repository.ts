import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { GroupIconStorageRepository } from '@/domain/repositories/group-icon-repository';
import type { UploadProfileImageInput } from '@/domain/repositories/profile-image-repository';
import {
  buildProfileImagePath,
  isValidProfileImagePath,
  isValidProfileImageSize,
} from '@/domain/services/profile-image';

import { supabase } from './client';

const GROUP_ICON_BUCKET = 'group-icons';
const GROUP_ICON_SIGNED_URL_EXPIRES_IN_SECONDS = 60 * 60;

async function readFileAsArrayBuffer(uri: string): Promise<ArrayBuffer> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    return await response.arrayBuffer();
  }
  const file = new File(uri);
  return await file.arrayBuffer();
}

export const supabaseGroupIconRepository: GroupIconStorageRepository = {
  async uploadGroupIcon(groupId: string, input: UploadProfileImageInput): Promise<string> {
    const arrayBuffer = await readFileAsArrayBuffer(input.uri);
    if (!isValidProfileImageSize(arrayBuffer.byteLength)) {
      throw new Error('画像サイズが上限（2MB）を超えているか、ファイルが空です。');
    }

    const filePath = buildProfileImagePath(groupId, Crypto.randomUUID(), input.mimeType);
    const { data, error } = await supabase.storage
      .from(GROUP_ICON_BUCKET)
      .upload(filePath, arrayBuffer, {
        contentType: input.mimeType,
        upsert: false,
      });

    if (error) {
      throw error;
    }

    return data.path;
  },

  async updateGroupIconPath(groupId: string, iconPath: string | null): Promise<void> {
    if (iconPath !== null && !isValidProfileImagePath(iconPath, groupId)) {
      throw new Error('グループアイコンの保存先パスが不正です。');
    }

    // オーナーでないときは RLS で更新されずエラーにもならないため、更新した行が返ったかで確かめる
    const { data, error } = await supabase
      .from('groups')
      .update({ icon_path: iconPath })
      .eq('id', groupId)
      .select('id');

    if (error) {
      throw error;
    }
    if (!data || data.length === 0) {
      throw new Error('グループのアイコンを変更できるのはオーナーだけです。');
    }
  },

  async getSignedGroupIconUrl(iconPath: string): Promise<string> {
    if (!iconPath) {
      throw new Error('グループアイコンのパスが指定されていません。');
    }

    const { data, error } = await supabase.storage
      .from(GROUP_ICON_BUCKET)
      .createSignedUrl(iconPath, GROUP_ICON_SIGNED_URL_EXPIRES_IN_SECONDS);

    if (error) {
      throw error;
    }
    if (!data?.signedUrl) {
      throw new Error('グループアイコンの署名付き URL を取得できませんでした。');
    }

    return data.signedUrl;
  },

  async deleteGroupIcon(iconPath: string): Promise<void> {
    if (!iconPath) {
      return;
    }

    const { error } = await supabase.storage.from(GROUP_ICON_BUCKET).remove([iconPath]);
    if (error) {
      throw error;
    }
  },
};
