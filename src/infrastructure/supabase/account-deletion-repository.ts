import type { AccountDeletionRepository } from '@/domain/repositories/account-deletion-repository';

import { supabase } from './client';

export const supabaseAccountDeletionRepository: AccountDeletionRepository = {
  async requestDeletion() {
    const { data, error } = await supabase.rpc('request_account_deletion');
    if (error) throw error;
    return data;
  },

  async cancelDeletion() {
    const { error } = await supabase.rpc('cancel_account_deletion');
    if (error) throw error;
  },
};
