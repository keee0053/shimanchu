import { useState } from 'react';

/**
 * 一覧の行への操作（承認・取り消しなど）ができなかったときのメッセージ。
 * 失敗したあとに一覧を読み直せたら（引っ張って更新・タブを開き直す など）、もう古いので出さない。
 * 操作のフックは終わったときに一覧を読み直してから mutate のコールバックを呼ぶので、
 * 失敗を記録した時点の一覧は、その読み直しのあとのもの
 *
 * @param dataUpdatedAt 一覧のクエリの `dataUpdatedAt`
 */
export function useListActionFailure(dataUpdatedAt: number) {
  const [failure, setFailure] = useState<{ message: string; at: number } | null>(null);
  const message = failure && dataUpdatedAt <= failure.at ? failure.message : null;
  const set = (next: string | null) => setFailure(next ? { message: next, at: Date.now() } : null);
  return [message, set] as const;
}
