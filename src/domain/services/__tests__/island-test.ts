import {
  type Coordinates,
  EMPTY_REGISTERED_PLACES,
  type IslandType,
  type PlaceRadius,
  type PresenceSource,
  type RegisteredPlaces,
} from '@/domain/entities/island';
import {
  calculateDistanceMeters,
  decideIslandFromGeofence,
  decidePresenceSourceFromApp,
  type GeofenceEvent,
  detectIsland,
  isDriftingByInactivity,
  pickLatestPresence,
  resolveDisplayedIsland,
  resolveDisplayedPresence,
} from '@/domain/services/island';

const TOKYO_STATION: Coordinates = { latitude: 35.681236, longitude: 139.767125 };
const HOUR_MS = 60 * 60 * 1000;

/**
 * 基準点から北方向に指定メートル離れた座標を作るテスト用ヘルパー
 */
function offsetNorthMeters(base: Coordinates, meters: number): Coordinates {
  const earthRadius = 6_371_000;
  const dLat = (meters / earthRadius) * (180 / Math.PI);
  return { latitude: base.latitude + dLat, longitude: base.longitude };
}

describe('calculateDistanceMeters', () => {
  it('同じ座標同士の距離は 0 になる', () => {
    expect(calculateDistanceMeters(TOKYO_STATION, TOKYO_STATION)).toBe(0);
  });

  it('北方向に移動した距離をおおむね正確に計算できる', () => {
    const point200m = offsetNorthMeters(TOKYO_STATION, 200);
    expect(calculateDistanceMeters(TOKYO_STATION, point200m)).toBeCloseTo(200, 3);
  });
});

describe('detectIsland', () => {
  const places: RegisteredPlaces = {
    home: { coordinates: TOKYO_STATION, radius: 200 },
    school: { coordinates: offsetNorthMeters(TOKYO_STATION, 1000), radius: 200 },
  };

  it('位置情報が null または NaN のときは drifting になる', () => {
    expect(detectIsland(null, places)).toBe('drifting');
    expect(detectIsland({ latitude: Number.NaN, longitude: 139.767125 }, places)).toBe('drifting');
  });

  it('家・学校どちらも未登録でも位置が取れていれば outside になる', () => {
    expect(detectIsland(TOKYO_STATION, EMPTY_REGISTERED_PLACES)).toBe('outside');
  });

  it.each<{ distanceFromHome: number; currentIsland: IslandType | null; expected: IslandType }>([
    { distanceFromHome: 199.99, currentIsland: null, expected: 'home' },
    { distanceFromHome: 200.01, currentIsland: null, expected: 'outside' },
    { distanceFromHome: 215, currentIsland: 'outside', expected: 'outside' },
    { distanceFromHome: 215, currentIsland: 'home', expected: 'home' },
    { distanceFromHome: 229.99, currentIsland: 'home', expected: 'home' },
    { distanceFromHome: 230.01, currentIsland: 'home', expected: 'outside' },
    { distanceFromHome: 1150, currentIsland: null, expected: 'school' },
    { distanceFromHome: 770.01, currentIsland: 'school', expected: 'school' },
    { distanceFromHome: 769.99, currentIsland: 'school', expected: 'outside' },
  ])(
    '家から $distanceFromHome m・今の島 $currentIsland → $expected',
    ({ distanceFromHome, currentIsland, expected }) => {
      expect(
        detectIsland(offsetNorthMeters(TOKYO_STATION, distanceFromHome), places, currentIsland),
      ).toBe(expected);
    },
  );

  it.each<{
    radius: PlaceRadius;
    distanceFromHome: number;
    currentIsland: IslandType | null;
    expected: IslandType;
  }>([
    { radius: 100, distanceFromHome: 99.99, currentIsland: null, expected: 'home' },
    { radius: 100, distanceFromHome: 100.01, currentIsland: null, expected: 'outside' },
    { radius: 100, distanceFromHome: 129.99, currentIsland: 'home', expected: 'home' },
    { radius: 100, distanceFromHome: 130.01, currentIsland: 'home', expected: 'outside' },
    { radius: 500, distanceFromHome: 499.99, currentIsland: null, expected: 'home' },
    { radius: 500, distanceFromHome: 500.01, currentIsland: null, expected: 'outside' },
    { radius: 500, distanceFromHome: 529.99, currentIsland: 'home', expected: 'home' },
    { radius: 500, distanceFromHome: 530.01, currentIsland: 'home', expected: 'outside' },
  ])(
    '半径 $radius m・距離 $distanceFromHome m・今の島 $currentIsland → $expected',
    ({ radius, distanceFromHome, currentIsland, expected }) => {
      const customPlaces: RegisteredPlaces = {
        home: { coordinates: TOKYO_STATION, radius },
        school: null,
      };
      expect(
        detectIsland(
          offsetNorthMeters(TOKYO_STATION, distanceFromHome),
          customPlaces,
          currentIsland,
        ),
      ).toBe(expected);
    },
  );

  it('家と学校の範囲が重なっているときは中心が近い方を優先し、等距離なら home にする', () => {
    const overlappingPlaces: RegisteredPlaces = {
      home: { coordinates: TOKYO_STATION, radius: 500 },
      school: { coordinates: offsetNorthMeters(TOKYO_STATION, 300), radius: 500 },
    };

    expect(detectIsland(offsetNorthMeters(TOKYO_STATION, 100), overlappingPlaces)).toBe('home');
    expect(detectIsland(offsetNorthMeters(TOKYO_STATION, 200), overlappingPlaces)).toBe('school');

    // 同緯度・経度対称配置により両方の中心から完全に等距離になる座標を作る
    const symmetricPlaces: RegisteredPlaces = {
      home: { coordinates: { latitude: 35.68, longitude: 139.76 }, radius: 500 },
      school: { coordinates: { latitude: 35.68, longitude: 139.762 }, radius: 500 },
    };
    const exactMidpoint: Coordinates = { latitude: 35.68, longitude: 139.761 };
    expect(detectIsland(exactMidpoint, symmetricPlaces)).toBe('home');
  });
});

describe('isDriftingByInactivity / resolveDisplayedIsland', () => {
  const now = new Date('2026-11-20T12:00:00.000Z');

  it.each<{
    islandType: IslandType;
    elapsedMs: number;
    expectedDrifting: boolean;
    expectedDisplayed: IslandType;
  }>([
    {
      islandType: 'home',
      elapsedMs: HOUR_MS - 1,
      expectedDrifting: false,
      expectedDisplayed: 'home',
    },
    {
      islandType: 'home',
      elapsedMs: HOUR_MS,
      expectedDrifting: true,
      expectedDisplayed: 'drifting',
    },
    {
      islandType: 'drifting',
      elapsedMs: 0,
      expectedDrifting: false,
      expectedDisplayed: 'drifting',
    },
  ])(
    '保存済み=$islandType・経過時間=$elapsedMs ms → drifting=$expectedDrifting, 表示=$expectedDisplayed',
    ({ islandType, elapsedMs, expectedDrifting, expectedDisplayed }) => {
      const updatedAt = new Date(now.getTime() - elapsedMs);
      expect(isDriftingByInactivity(updatedAt, now)).toBe(expectedDrifting);
      expect(resolveDisplayedIsland(islandType, updatedAt, now)).toBe(expectedDisplayed);
    },
  );

  it('不正な日時文字列のときは漂流扱いになる', () => {
    expect(isDriftingByInactivity('invalid-date', now)).toBe(true);
  });

  // ジオフェンスで家・学校に入った人は、出たと知らせが来るまで島にいるとみなす（ただし24時間で漂流。#71）
  it.each<{
    name: string;
    islandType: IslandType;
    source: PresenceSource;
    elapsedMs: number;
    expectedDisplayed: IslandType;
  }>([
    {
      name: 'ジオフェンスで家に入って23時間なら家のまま',
      islandType: 'home',
      source: 'geofence',
      elapsedMs: 23 * HOUR_MS,
      expectedDisplayed: 'home',
    },
    {
      name: 'ジオフェンスで学校に入って24時間の1ミリ秒前なら学校のまま',
      islandType: 'school',
      source: 'geofence',
      elapsedMs: 24 * HOUR_MS - 1,
      expectedDisplayed: 'school',
    },
    {
      name: 'ジオフェンスで家に入って24時間たったら漂流',
      islandType: 'home',
      source: 'geofence',
      elapsedMs: 24 * HOUR_MS,
      expectedDisplayed: 'drifting',
    },
    {
      name: 'ジオフェンスで出た（外出中）なら、ふつうと同じく1時間で漂流',
      islandType: 'outside',
      source: 'geofence',
      elapsedMs: HOUR_MS,
      expectedDisplayed: 'drifting',
    },
    {
      name: 'アプリの判定で家なら、ふつうと同じく1時間で漂流',
      islandType: 'home',
      source: 'app',
      elapsedMs: HOUR_MS,
      expectedDisplayed: 'drifting',
    },
  ])('$name', ({ islandType, source, elapsedMs, expectedDisplayed }) => {
    const updatedAt = new Date(now.getTime() - elapsedMs);
    expect(resolveDisplayedIsland(islandType, updatedAt, now, source)).toBe(expectedDisplayed);
  });
});

describe('resolveDisplayedPresence', () => {
  const now = new Date('2026-11-20T12:00:00.000Z');

  it.each<{
    name: string;
    presence: { islandType: IslandType; elapsedMs: number } | null;
    expected: IslandType;
  }>([
    {
      name: '島を見せてもらえていない・まだ島を保存していない（null）ときは漂流',
      presence: null,
      expected: 'drifting',
    },
    {
      name: '1時間より新しい更新なら、保存されている島のまま',
      presence: { islandType: 'school', elapsedMs: HOUR_MS - 1 },
      expected: 'school',
    },
    {
      name: '1時間以上更新がなければ漂流',
      presence: { islandType: 'home', elapsedMs: HOUR_MS },
      expected: 'drifting',
    },
  ])('$name', ({ presence, expected }) => {
    expect(
      resolveDisplayedPresence(
        presence && {
          islandType: presence.islandType,
          updatedAt: new Date(now.getTime() - presence.elapsedMs),
        },
        now,
      ),
    ).toBe(expected);
  });
});

describe('decideIslandFromGeofence', () => {
  it.each<{
    name: string;
    event: GeofenceEvent;
    currentIsland: IslandType | null;
    expected: IslandType | null;
  }>([
    {
      name: '家に入ったら家',
      event: { type: 'enter', place: 'home' },
      currentIsland: 'outside',
      expected: 'home',
    },
    {
      name: '学校に入ったら学校（今の島が分からなくても）',
      event: { type: 'enter', place: 'school' },
      currentIsland: null,
      expected: 'school',
    },
    {
      name: '家にいて家から出たら外出中',
      event: { type: 'exit', place: 'home' },
      currentIsland: 'home',
      expected: 'outside',
    },
    {
      name: '学校にいるときに家から出ても何もしない（範囲が重なっているとき）',
      event: { type: 'exit', place: 'home' },
      currentIsland: 'school',
      expected: null,
    },
    {
      name: '今の島が分からないときに出ても何もしない',
      event: { type: 'exit', place: 'school' },
      currentIsland: null,
      expected: null,
    },
  ])('$name', ({ event, currentIsland, expected }) => {
    expect(decideIslandFromGeofence(event, currentIsland)).toBe(expected);
  });
});

describe('pickLatestPresence', () => {
  const earlier = '2026-12-19T09:00:00.000Z';
  const later = '2026-12-19T09:30:00.000Z';

  it.each<{
    name: string;
    device: { from: 'device'; updatedAt: string } | null;
    server: { from: 'server'; updatedAt: string } | null;
    expected: 'device' | 'server' | null;
  }>([
    {
      name: '端末の判定の方が新しければ端末の判定',
      device: { from: 'device', updatedAt: later },
      server: { from: 'server', updatedAt: earlier },
      expected: 'device',
    },
    {
      name: 'サーバーの値の方が新しければサーバーの値（アプリを閉じている間にジオフェンスで保存したなど）',
      device: { from: 'device', updatedAt: earlier },
      server: { from: 'server', updatedAt: later },
      expected: 'server',
    },
    {
      name: '同じ時刻ならサーバーの値',
      device: { from: 'device', updatedAt: later },
      server: { from: 'server', updatedAt: later },
      expected: 'server',
    },
    {
      name: 'サーバーに値がなければ端末の判定',
      device: { from: 'device', updatedAt: earlier },
      server: null,
      expected: 'device',
    },
    {
      name: '端末で判定していなければサーバーの値',
      device: null,
      server: { from: 'server', updatedAt: earlier },
      expected: 'server',
    },
    { name: 'どちらもなければ null', device: null, server: null, expected: null },
  ])('$name', ({ device, server, expected }) => {
    expect(pickLatestPresence(device, server)?.from ?? null).toBe(expected);
  });
});

describe('decidePresenceSourceFromApp', () => {
  // 家は東京駅、学校は北に 1km の場所。どちらも半径 100m
  const places: RegisteredPlaces = {
    home: { coordinates: TOKYO_STATION, radius: 100 },
    school: { coordinates: offsetNorthMeters(TOKYO_STATION, 1000), radius: 100 },
  };

  it.each<{
    name: string;
    islandType: IslandType;
    coords: Coordinates | null;
    isWatchingPlaces: boolean;
    expected: PresenceSource;
  }>([
    {
      name: '見張っている間に家の半径の中にいたらジオフェンス',
      islandType: 'home',
      coords: offsetNorthMeters(TOKYO_STATION, 50),
      isWatchingPlaces: true,
      expected: 'geofence',
    },
    {
      name: '見張っている間に学校の半径の中にいたらジオフェンス',
      islandType: 'school',
      coords: offsetNorthMeters(TOKYO_STATION, 1000),
      isWatchingPlaces: true,
      expected: 'geofence',
    },
    {
      name: '家の半径のすぐ内側ならジオフェンス',
      islandType: 'home',
      coords: offsetNorthMeters(TOKYO_STATION, 99.9),
      isWatchingPlaces: true,
      expected: 'geofence',
    },
    {
      name: '出るときの余裕の中だけで家にいるときはアプリ（OS はもう出たとみなしている）',
      islandType: 'home',
      coords: offsetNorthMeters(TOKYO_STATION, 120),
      isWatchingPlaces: true,
      expected: 'app',
    },
    {
      name: '見張っていても外出中ならアプリ',
      islandType: 'outside',
      coords: offsetNorthMeters(TOKYO_STATION, 500),
      isWatchingPlaces: true,
      expected: 'app',
    },
    {
      name: '見張っていても漂流ならアプリ',
      islandType: 'drifting',
      coords: null,
      isWatchingPlaces: true,
      expected: 'app',
    },
    {
      name: '見張っていなければ家の中でもアプリ',
      islandType: 'home',
      coords: offsetNorthMeters(TOKYO_STATION, 50),
      isWatchingPlaces: false,
      expected: 'app',
    },
  ])('$name', ({ islandType, coords, isWatchingPlaces, expected }) => {
    expect(decidePresenceSourceFromApp({ islandType, coords, places, isWatchingPlaces })).toBe(
      expected,
    );
  });
});
