import type { Group } from '@/domain/entities/group';
import { selectGroupToOpen } from '@/domain/services/group';

const NEWEST: Group = {
  id: 'newest',
  name: '家族',
  iconPath: null,
  memberCount: 3,
  memberPreviews: [],
};
const OLDER: Group = {
  id: 'older',
  name: 'ゼミ',
  iconPath: null,
  memberCount: 5,
  memberPreviews: [],
};

describe('selectGroupToOpen', () => {
  it.each<{
    name: string;
    groups: Group[];
    lastOpenedGroupId: string | undefined;
    expected: Group | null;
  }>([
    {
      name: '最後に開いたグループに参加していれば、そのグループ',
      groups: [NEWEST, OLDER],
      lastOpenedGroupId: 'older',
      expected: OLDER,
    },
    {
      name: 'まだ開いたことがなければ、参加が一番新しいグループ',
      groups: [NEWEST, OLDER],
      lastOpenedGroupId: undefined,
      expected: NEWEST,
    },
    {
      name: '最後に開いたグループから抜けていれば、参加が一番新しいグループ',
      groups: [NEWEST, OLDER],
      lastOpenedGroupId: 'left',
      expected: NEWEST,
    },
    {
      name: '参加しているグループがなければ null',
      groups: [],
      lastOpenedGroupId: 'left',
      expected: null,
    },
  ])('$name', ({ groups, lastOpenedGroupId, expected }) => {
    expect(selectGroupToOpen(groups, lastOpenedGroupId)).toEqual(expected);
  });
});
