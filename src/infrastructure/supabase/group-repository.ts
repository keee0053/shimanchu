import type { Group } from '@/domain/entities/group';
import type { GroupRepository } from '@/domain/repositories/group-repository';

import { supabase } from './client';
import { findCurrentUserId } from './current-user';

export const supabaseGroupRepository: GroupRepository = {
  async findMine(): Promise<Group[]> {
    const userId = await findCurrentUserId();
    if (!userId) return [];

    // groups は招待されているだけのグループも読める（#60）ので、自分の group_members の行から取る。
    // group_members は同じグループのメンバーの行も読めるので、自分の行に絞る
    const { data, error } = await supabase
      .from('group_members')
      .select('group:groups!inner(id, name, members:group_members(count))')
      .eq('user_id', userId)
      .order('joined_at', { ascending: false });
    if (error) throw error;

    return data.map(({ group }) => ({
      id: group.id,
      name: group.name,
      memberCount: group.members[0]?.count ?? 0,
    }));
  },

  async create(name: string): Promise<string> {
    // グループの作成と、作成者をオーナーとしてメンバーに加えるのを、DB 関数で1回で行う（#59）
    const { data, error } = await supabase.rpc('create_group', { p_name: name });
    if (error) throw error;
    return data;
  },
};
