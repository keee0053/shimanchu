import { router } from 'expo-router';

import { PlaceholderScreen } from '@/presentation/components/placeholder-screen';
import { StateMessage } from '@/presentation/components/state-message';
import { useCurrentGroup } from '@/presentation/hooks/use-current-group';

// 仮のユーザー ID（島の画面を実装するときに実データに置き換える）
const SAMPLE_USER_ID = 'sample-user';

export default function HomeScreen() {
  const { groups, group } = useCurrentGroup();

  // 一覧を読み直せなかっただけ（前に読み込めた一覧がある）ときは、その一覧のままグループを出す
  if (groups.isError && groups.data === undefined) {
    return (
      <StateMessage
        message="グループを読み込めませんでした。通信状況を確認して、もう一度お試しください。"
        action={{ label: 'もう一度読み込む', onPress: () => void groups.refetch() }}
      />
    );
  }

  if (group === undefined) {
    return <StateMessage />;
  }

  if (group === null) {
    return (
      <StateMessage
        message="まだグループに参加していません。グループを作るか、届いている招待から参加しましょう。"
        action={{ label: 'グループを追加', onPress: () => router.push('/group-add') }}
      />
    );
  }

  return (
    <PlaceholderScreen
      title={group.name}
      description="このグループの島（#32）"
      links={[
        { label: 'グループの切り替え（シート）', href: '/group-switcher' },
        {
          label: '簡易プロフィール（シート）',
          href: { pathname: '/users/[userId]/preview', params: { userId: SAMPLE_USER_ID } },
        },
        {
          label: 'グループ管理',
          href: { pathname: '/groups/[groupId]/manage', params: { groupId: group.id } },
        },
        { label: '「島を見せるか」の確認（モーダル）', href: '/presence-prompt' },
        { label: '家・学校の場所登録', href: '/settings/places' },
      ]}
    />
  );
}
