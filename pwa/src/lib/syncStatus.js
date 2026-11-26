export function getSyncStatusInfo(syncStatus, syncError, offlineAccount = false, offline = false) {
  if (syncStatus === 'syncing') {
    return { tone: 'syncing', label: 'Syncing', message: 'Syncing scan history to the cloud.' };
  }
  if (syncStatus === 'synced') {
    return { tone: 'synced', label: 'Synced', message: 'Scan history is synced to the cloud.' };
  }
  if (syncStatus === 'offline') {
    return {
      tone: 'offline',
      label: 'Not synced',
      message: offlineAccount
        ? 'Offline account — showing scan history saved on this device. Connect to sync or refresh cloud history.'
        : 'Offline — scan changes are saved on this device and will sync when the connection returns.',
    };
  }
  if (syncStatus === 'error') {
    return {
      tone: 'error',
      label: 'Sync failed',
      message: `Cloud sync failed: ${syncError || 'unknown error'}. Scans remain on this device.`,
    };
  }
  if (offline) {
    return {
      tone: 'offline',
      label: 'Not synced',
      message: offlineAccount
        ? 'Offline account — showing scan history saved on this device. Connect to sync or refresh cloud history.'
        : 'Offline — scan changes are saved on this device and will sync when the connection returns.',
    };
  }
  if (offlineAccount) {
    return {
      tone: 'offline',
      label: 'Offline account',
      message: 'Showing scan history saved on this device. Connect to sync or refresh cloud history.',
    };
  }
  return { tone: 'idle', label: 'Not syncing', message: 'No cloud sync is currently running.' };
}
