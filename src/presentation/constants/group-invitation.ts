import type { GroupInvitationFailure } from '@/domain/entities/group-invitation';

/** 招待の操作ができなかったときに出すメッセージ */
export const GROUP_INVITATION_FAILURE_MESSAGES: Record<GroupInvitationFailure, string> = {
  already_member: 'この人はもうグループのメンバーです。',
  cannot_invite: 'この人は招待できません。友達か、グループの友達の友達だけを招待できます。',
  invitation_not_found: 'この招待はもうありません。取り消されたか、すでに答えています。',
  not_group_member: 'このグループのメンバーではなくなっています。',
};

/** 通信エラーなどで操作できなかったときのメッセージ */
export const GROUP_INVITATION_ERROR_MESSAGE =
  'できませんでした。通信状況を確認して、もう一度お試しください。';
