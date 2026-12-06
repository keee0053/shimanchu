import type { Group } from '../entities/group';

export type GroupRepository = {
  /** ログイン中のユーザーが参加しているグループ。参加が新しい順。招待されているだけのグループは含めない */
  findMine(): Promise<Group[]>;
  /** グループを作成し、ログイン中のユーザーをオーナーとして追加する。作成したグループの ID を返す */
  create(name: string): Promise<string>;
};
