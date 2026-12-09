import type { Gender } from '@/domain/entities/profile';

/** 性別の表示文言（「回答しない」は非表示にするため対象外） */
export const GENDER_LABELS: Record<Exclude<Gender, 'unspecified'>, string> = {
  male: '男性',
  female: '女性',
  other: 'その他',
};
