import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const androidGoogleMapsApiKey = process.env.ANDROID_GOOGLE_MAPS_API_KEY?.trim() || undefined;

  return {
    ...config,
    name: config.name ?? 'しまんちゅ',
    slug: config.slug ?? 'shimanchu',
    plugins: [
      ...(config.plugins ?? []),
      [
        'react-native-maps',
        {
          // Android だけ Google Maps を使う（iOS は Apple Maps のままなので iosGoogleMapsApiKey は渡さない）
          androidGoogleMapsApiKey,
        },
      ],
    ],
    extra: {
      ...config.extra,
      // extra には生の API キーを載せず、地図表示の有効/無効フラグだけ渡す
      androidMapsEnabled: Boolean(androidGoogleMapsApiKey),
    },
  };
};
