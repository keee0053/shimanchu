import {
  ISLAND_TYPES,
  type IslandType,
  type PresenceSource,
  type UserPresence,
} from '@/domain/entities/island';
import type { PresenceRepository } from '@/domain/repositories/presence-repository';

import { supabase } from './client';
import { findCurrentUserId } from './current-user';
import { toPresenceSource } from './presence-source';
import type { Tables } from './database.types';

const USER_PRESENCE_COLUMNS = 'user_id, island_type, status_text, updated_at, source';

// Postgres の一意制約の違反
const UNIQUE_VIOLATION = '23505';

function toIslandType(value: string): IslandType {
  return (ISLAND_TYPES as readonly string[]).includes(value) ? (value as IslandType) : 'drifting';
}

// 読む列（USER_PRESENCE_COLUMNS）だけの型
function toUserPresence(
  row: Pick<
    Tables<'user_presence'>,
    'user_id' | 'island_type' | 'status_text' | 'updated_at' | 'source'
  >,
): UserPresence {
  return {
    userId: row.user_id,
    islandType: toIslandType(row.island_type),
    statusText: row.status_text,
    updatedAt: row.updated_at,
    source: toPresenceSource(row.source),
  };
}

export const supabasePresenceRepository: PresenceRepository = {
  async findMyPresence(): Promise<UserPresence | null> {
    const userId = await findCurrentUserId();
    if (!userId) {
      return null;
    }

    const { data, error } = await supabase
      .from('user_presence')
      .select(USER_PRESENCE_COLUMNS)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data ? toUserPresence(data) : null;
  },

  async saveMyIsland(
    userId: string,
    islandType: IslandType,
    source: PresenceSource = 'app',
  ): Promise<UserPresence | null> {
    // 判定している間に別の人に替わっていたら、前の人の判定を保存しない。
    // この確認のあとに替わっても、RLS（user_id = auth.uid()）で別の人の行としては保存できない
    if ((await findCurrentUserId()) !== userId) {
      return null;
    }

    const { data, error } = await supabase
      .from('user_presence')
      .upsert(
        {
          user_id: userId,
          island_type: islandType,
          // upsert は送った列しか上書きしないので、毎回送る。送らないと、前にジオフェンス（#71）で保存した
          // 'geofence' が残り、外出中などでもジオフェンスの扱い（漂流までが長い）になる
          source,
        },
        { onConflict: 'user_id' },
      )
      .select(USER_PRESENCE_COLUMNS)
      .single();

    if (error) {
      throw error;
    }

    return toUserPresence(data);
  },
};

/**
 * 読んだときから行が変わっていなければ、`userId` の人の島として保存する（ジオフェンスの知らせを受け取るタスク用。#71）。
 * `expectedUpdatedAt` は読んだときの updated_at。まだ行がなかったときは null。
 * 読んだあとに、アプリの判定・ほかの端末・ほかの知らせで島が変わっていたら保存せず false を返す
 * （家から出た知らせが、そのあとに保存した学校を外出中で上書きしないように）
 */
export async function saveMyIslandIfUnchanged(
  userId: string,
  islandType: IslandType,
  source: PresenceSource,
  expectedUpdatedAt: string | null,
): Promise<boolean> {
  if ((await findCurrentUserId()) !== userId) {
    return false;
  }

  if (expectedUpdatedAt === null) {
    const { error } = await supabase
      .from('user_presence')
      .insert({ user_id: userId, island_type: islandType, source });
    // 読んだあとに行ができていた（一意制約の違反）
    if (error?.code === UNIQUE_VIOLATION) return false;
    if (error) throw error;
    return true;
  }

  const { data, error } = await supabase
    .from('user_presence')
    .update({ island_type: islandType, source })
    .eq('user_id', userId)
    .eq('updated_at', expectedUpdatedAt)
    .select('user_id');
  if (error) {
    throw error;
  }
  return data.length > 0;
}
