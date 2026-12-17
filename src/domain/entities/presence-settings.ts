/** 島の公開設定一式（#31 #129 #130） */
export type PresenceSettings = {
  /** 友達全員に島を見せるか。行がない場合も初期値は true（見せる） */
  shareWithFriends: boolean;
  /** 友達ではないグループメンバー全員に島を見せるか。true = 見せる / false = 見せない / null = 未設定（見せない） */
  shareWithNonFriends: boolean | null;
};
