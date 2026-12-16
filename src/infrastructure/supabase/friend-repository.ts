import type { FriendPerson, FriendRepository } from '@/domain/repositories/friend-repository';
import { normalizeAvatarConfig } from '@/domain/services/avatar';

import { supabase } from './client';
import { findCurrentUserId } from './current-user';

export const supabaseFriendRepository: FriendRepository = {
  async findMine(): Promise<FriendPerson[]> {
    const userId = await findCurrentUserId();
    if (!userId) return [];

    // friendships は自分が user_id の行だけ読める。友達のプロフィールも RLS で読める
    const { data, error } = await supabase
      .from('friendships')
      .select(
        'friend:profiles!friendships_friend_id_fkey!inner(id, public_id, display_name, avatar_config, image_path)',
      )
      .eq('user_id', userId);
    if (error) throw error;

    return data.map(({ friend }) => ({
      userId: friend.id,
      publicId: friend.public_id,
      displayName: friend.display_name,
      avatarConfig: normalizeAvatarConfig(friend.avatar_config),
      imagePath: friend.image_path,
    }));
  },
};
