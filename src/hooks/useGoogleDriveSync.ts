import { useCallback, useEffect, useState } from 'react';
import {
  clearDriveAccessToken,
  DriveAuthExpiredError,
  DriveFileMeta,
  findDriveDataFile,
  formatDriveError,
  getDriveAccessToken,
  googleDriveSignIn,
  googleDriveSignOut,
  initDriveAuth,
  readDriveDataFile,
  uploadDriveDataFile,
} from '../lib/googleDriveSync';
import { FiscalStoreState } from '../types/fiscal';

export type PendingDriveConfirmation =
  | {
      type: 'upload';
      targetFile: DriveFileMeta | null;
    }
  | {
      type: 'download';
      fileMeta: DriveFileMeta;
      payload: FiscalStoreState;
    };

export function useGoogleDriveSync() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [driveFileMeta, setDriveFileMeta] = useState<DriveFileMeta | null>(
    null
  );
  const [driveError, setDriveError] = useState<string | null>(null);
  const [lastSyncedRevision, setLastSyncedRevision] = useState<number | null>(
    null
  );
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingDriveConfirmation | null>(null);

  useEffect(() => {
    const unsub = initDriveAuth(
      (user, token) => {
        if (token) {
          setUserEmail(user.email || null);
          setIsConnected(true);
        }
      },
      () => {
        setUserEmail(null);
        setIsConnected(false);
        setDriveFileMeta(null);
        setPendingConfirmation(null);
      }
    );
    return () => unsub();
  }, []);

  const refreshDriveMeta = useCallback(async (token: string) => {
    const meta = await findDriveDataFile(token);
    setDriveFileMeta(meta);
    return meta;
  }, []);

  const connectDrive = useCallback(async (): Promise<boolean> => {
    setIsConnecting(true);
    setDriveError(null);
    try {
      const { user, accessToken } = await googleDriveSignIn();
      setUserEmail(user.email || null);
      setIsConnected(true);
      await refreshDriveMeta(accessToken);
      return true;
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setIsConnected(false);
      }
      setDriveError(formatDriveError(err));
      return false;
    } finally {
      setIsConnecting(false);
    }
  }, [refreshDriveMeta]);

  const disconnectDrive = useCallback(async () => {
    setIsBusy(true);
    setDriveError(null);
    try {
      await googleDriveSignOut();
      setUserEmail(null);
      setIsConnected(false);
      setDriveFileMeta(null);
      setPendingConfirmation(null);
      setLastSyncedRevision(null);
    } catch (err) {
      setDriveError(formatDriveError(err));
    } finally {
      setIsBusy(false);
    }
  }, []);

  const requestUploadToDrive = useCallback(async () => {
    const token = getDriveAccessToken();
    if (!token) {
      clearDriveAccessToken();
      setIsConnected(false);
      setDriveError(
        'Sua sessão com o Google Drive não está ativa. Conecte novamente para enviar.'
      );
      return;
    }
    setIsBusy(true);
    setDriveError(null);
    try {
      const latestMeta = await refreshDriveMeta(token);
      setPendingConfirmation({
        type: 'upload',
        targetFile: latestMeta,
      });
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setIsConnected(false);
      }
      setDriveError(formatDriveError(err));
    } finally {
      setIsBusy(false);
    }
  }, [refreshDriveMeta]);

  const confirmUploadToDrive = useCallback(
    async (
      payload: FiscalStoreState,
      currentRevision: number
    ): Promise<boolean> => {
      if (pendingConfirmation?.type !== 'upload') return false;
      const token = getDriveAccessToken();
      if (!token) {
        setIsConnected(false);
        setPendingConfirmation(null);
        setDriveError(
          'Sua sessão com o Google Drive expirou. Conecte novamente para enviar.'
        );
        return false;
      }

      setIsBusy(true);
      setDriveError(null);
      try {
        const updatedMeta = await uploadDriveDataFile(
          token,
          payload,
          pendingConfirmation.targetFile?.id
        );
        setDriveFileMeta(updatedMeta);
        setLastSyncedRevision(currentRevision);
        setPendingConfirmation(null);
        return true;
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          setIsConnected(false);
        }
        setDriveError(formatDriveError(err));
        return false;
      } finally {
        setIsBusy(false);
      }
    },
    [pendingConfirmation]
  );

  const requestDownloadFromDrive = useCallback(async () => {
    const token = getDriveAccessToken();
    if (!token) {
      clearDriveAccessToken();
      setIsConnected(false);
      setDriveError(
        'Sua sessão com o Google Drive não está ativa. Conecte novamente para carregar.'
      );
      return;
    }
    setIsBusy(true);
    setDriveError(null);
    try {
      const latestMeta = await refreshDriveMeta(token);
      if (!latestMeta) {
        setDriveError(
          'Nenhum arquivo do EscrituraFlow foi encontrado no seu Google Drive ainda.'
        );
        return;
      }
      const payload = await readDriveDataFile(token, latestMeta.id);
      setPendingConfirmation({
        type: 'download',
        fileMeta: latestMeta,
        payload,
      });
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setIsConnected(false);
      }
      setDriveError(formatDriveError(err));
    } finally {
      setIsBusy(false);
    }
  }, [refreshDriveMeta]);

  const confirmDownloadFromDrive = useCallback(
    async (
      applyBackup: (state: FiscalStoreState) => Promise<boolean>,
      nextRevisionAfterApply: number
    ): Promise<boolean> => {
      if (pendingConfirmation?.type !== 'download') return false;
      setIsBusy(true);
      setDriveError(null);
      try {
        const ok = await applyBackup(pendingConfirmation.payload);
        if (ok) {
          setLastSyncedRevision(nextRevisionAfterApply);
          setPendingConfirmation(null);
        }
        return ok;
      } catch (err) {
        setDriveError(formatDriveError(err));
        return false;
      } finally {
        setIsBusy(false);
      }
    },
    [pendingConfirmation]
  );

  const cancelPendingConfirmation = useCallback(() => {
    setPendingConfirmation(null);
  }, []);

  return {
    userEmail,
    isConnected,
    isConnecting,
    isBusy,
    driveFileMeta,
    driveError,
    lastSyncedRevision,
    pendingConfirmation,
    connectDrive,
    disconnectDrive,
    requestUploadToDrive,
    confirmUploadToDrive,
    requestDownloadFromDrive,
    confirmDownloadFromDrive,
    cancelPendingConfirmation,
    clearDriveError: () => setDriveError(null),
  };
}
