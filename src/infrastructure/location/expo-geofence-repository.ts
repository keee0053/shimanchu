import * as Location from 'expo-location';

import { PLACE_ISLAND_TYPES } from '@/domain/entities/island';
import type {
  BackgroundLocationPermission,
  GeofenceRepository,
} from '@/domain/repositories/geofence-repository';

import { GEOFENCE_TASK_NAME } from './constants';

function toPermission(status: Location.PermissionStatus): BackgroundLocationPermission {
  if (status === Location.PermissionStatus.GRANTED) return 'granted';
  if (status === Location.PermissionStatus.DENIED) return 'denied';
  return 'undetermined';
}

async function stopIfStarted() {
  if (await Location.hasStartedGeofencingAsync(GEOFENCE_TASK_NAME)) {
    await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
  }
}

export const expoGeofenceRepository: GeofenceRepository = {
  async getBackgroundPermission() {
    try {
      const { status } = await Location.getBackgroundPermissionsAsync();
      return toPermission(status);
    } catch {
      return 'undetermined';
    }
  },

  async requestBackgroundPermission() {
    try {
      // 「常に許可」は、先に「使用中のみ許可」がないと求められない
      const foreground = await Location.requestForegroundPermissionsAsync();
      if (!foreground.granted) return false;
      const background = await Location.requestBackgroundPermissionsAsync();
      return background.granted;
    } catch {
      return false;
    }
  },

  async startMonitoring(places) {
    try {
      const { granted } = await Location.getBackgroundPermissionsAsync();
      if (!granted) return;
      // identifier は 'home' / 'school'（受け取るタスクでどの場所かを見分ける）
      const regions: Location.LocationRegion[] = PLACE_ISLAND_TYPES.flatMap((type) => {
        const place = places[type];
        return place
          ? [
              {
                identifier: type,
                latitude: place.coordinates.latitude,
                longitude: place.coordinates.longitude,
                radius: place.radius,
                notifyOnEnter: true,
                notifyOnExit: true,
              },
            ]
          : [];
      });
      if (regions.length === 0) {
        await stopIfStarted();
        return;
      }
      // 同じタスク名で呼び直すと、見張る場所が置き換わる
      await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, regions);
    } catch {
      // 見張りを始められなくても、アプリを開いている間の判定はこれまでどおり動く
    }
  },

  async isMonitoring() {
    try {
      return await Location.hasStartedGeofencingAsync(GEOFENCE_TASK_NAME);
    } catch {
      return false;
    }
  },

  async stopMonitoring() {
    try {
      await stopIfStarted();
    } catch {
      // すでに止まっているなど
    }
  },
};
