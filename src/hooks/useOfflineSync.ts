import {useCallback, useEffect, useState} from 'react';
import {
  getSyncSnapshot,
  subscribeSyncStatus,
  syncPendingQueue,
  type SyncStatusSnapshot,
} from '../utils/offlineSync';

export function useOfflineSync() {
  const [status, setStatus] = useState<SyncStatusSnapshot>(() => getSyncSnapshot());

  useEffect(() => {
    return subscribeSyncStatus(setStatus);
  }, []);

  const syncNow = useCallback(async () => {
    return syncPendingQueue();
  }, []);

  return {
    ...status,
    syncNow,
  };
}
