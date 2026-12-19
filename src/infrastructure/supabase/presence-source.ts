import { PRESENCE_SOURCES, type PresenceSource } from '@/domain/entities/island';

/** user_presence.source を domain の値にする。一覧にない値はアプリの判定（app）として扱う（#71） */
export function toPresenceSource(value: unknown): PresenceSource {
  return (PRESENCE_SOURCES as readonly unknown[]).includes(value) ? (value as PresenceSource) : 'app';
}
