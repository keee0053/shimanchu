import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Android のビルド設定で Google Maps API キーが有効になっているかを返す。
 * app.config.ts の extra.androidMapsEnabled（boolean）を参照し、生の API キーは扱わない。
 */
export function isAndroidMapsEnabled(): boolean {
  return Constants.expoConfig?.extra?.androidMapsEnabled === true;
}

/**
 * 現在の端末で場所登録の地図ピッカーを表示できるか（iOS は Apple Maps で常に可、Android は API キー設定時のみ可）
 */
export function isPlaceMapEnabled(): boolean {
  if (Platform.OS === 'ios') {
    return true;
  }
  if (Platform.OS === 'android') {
    return isAndroidMapsEnabled();
  }
  return false;
}
