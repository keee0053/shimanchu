import type { PresenceSettings } from '@/domain/entities/presence-settings';
import type { PresenceSettingsRepository } from '@/domain/repositories/presence-settings-repository';

import { supabase } from './client';
import { findCurrentUserId } from './current-user';

async function assertCurrentUser(userId: string): Promise<void> {
  if ((await findCurrentUserId()) !== userId) {
    throw new Error('ログイン状態が変わったため保存できませんでした。');
  }
}

export const supabasePresenceSettingsRepository: PresenceSettingsRepository = {
  async findSettings(): Promise<PresenceSettings> {
    const userId = await findCurrentUserId();
    if (!userId) {
      return { shareWithFriends: true, shareWithNonFriends: null };
    }

    const { data, error } = await supabase
      .from('group_presence_settings')
      .select('share_with_friends, share_with_non_friends')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;

    return {
      shareWithFriends: data?.share_with_friends ?? true,
      shareWithNonFriends: data?.share_with_non_friends ?? null,
    };
  },

  async updateShareWithFriends(userId: string, shareWithFriends: boolean): Promise<void> {
    await assertCurrentUser(userId);

    const { error } = await supabase
      .from('group_presence_settings')
      .upsert(
        {
          user_id: userId,
          share_with_friends: shareWithFriends,
        },
        { onConflict: 'user_id' },
      );

    if (error) throw error;
  },

  async updateShareWithNonFriends(userId: string, shareWithNonFriends: boolean): Promise<void> {
    await assertCurrentUser(userId);

    const { error } = await supabase
      .from('group_presence_settings')
      .upsert(
        {
          user_id: userId,
          share_with_non_friends: shareWithNonFriends,
        },
        { onConflict: 'user_id' },
      );

    if (error) throw error;
  },
};
