import { FunctionsHttpError } from '@supabase/supabase-js';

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

  async deleteImmediately() {
    // supabase/functions/delete-my-account。ローカルでだけ許可され、ホストにはデプロイしていない（404）
    const { error } = await supabase.functions.invoke('delete-my-account', { method: 'POST' });
    if (!error) return 'deleted';
    if (
      error instanceof FunctionsHttpError &&
      (error.context.status === 403 || error.context.status === 404)
    ) {
      return 'unavailable';
    }
    throw error;
  },
};
