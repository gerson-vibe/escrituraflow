import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { FiscalStoreState } from '../types/fiscal';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
export const DRIVE_BACKUP_FILENAME = 'escrituraflow-dados.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'select_account' });

// Keep OAuth access token strictly in memory — never in localStorage or sessionStorage
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime: string;
}

export class DriveAuthExpiredError extends Error {
  constructor() {
    super(
      'Sua sessão com o Google Drive expirou. Conecte novamente para continuar.'
    );
    this.name = 'DriveAuthExpiredError';
  }
}

export function initDriveAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthCleared?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthCleared?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthCleared?.();
    }
  });
}

export async function googleDriveSignIn(): Promise<{
  user: User;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Não foi possível obter autorização para acessar o Google Drive.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearDriveAccessToken(): void {
  cachedAccessToken = null;
}

export async function googleDriveSignOut(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

export function formatDriveError(err: unknown): string {
  if (err instanceof DriveAuthExpiredError) {
    return err.message;
  }
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();

  if (code === 'auth/popup-closed-by-user') {
    return 'A janela de conexão com o Google foi fechada antes de concluir.';
  }
  if (code === 'auth/popup-blocked') {
    return 'O navegador bloqueou o pop-up de login do Google. Permita pop-ups para este site (ou abra fora de quadros incorporados).';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Este endereço ainda não está autorizado para login Google. Abra pela URL principal da aplicação.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Sem conexão com os servidores do Google Drive no momento.';
  }
  return msg || 'Não foi possível comunicar com o Google Drive.';
}

async function driveFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new DriveAuthExpiredError();
  }
  return res;
}

export async function findDriveDataFile(
  accessToken: string
): Promise<DriveFileMeta | null> {
  const q = encodeURIComponent(
    `name = '${DRIVE_BACKUP_FILENAME}' and trashed = false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&orderBy=modifiedTime desc&pageSize=1&fields=files(id,name,modifiedTime)`;
  const res = await driveFetch(url, accessToken);
  if (!res.ok) {
    throw new Error('Falha ao consultar arquivos do EscrituraFlow no Drive.');
  }
  const data = (await res.json()) as { files?: DriveFileMeta[] };
  if (!data.files || data.files.length === 0) {
    return null;
  }
  return data.files[0];
}

export async function readDriveDataFile(
  accessToken: string,
  fileId: string
): Promise<FiscalStoreState> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId
  )}?alt=media`;
  const res = await driveFetch(url, accessToken);
  if (!res.ok) {
    throw new Error('Não foi possível baixar o arquivo do Google Drive.');
  }
  const parsed = (await res.json()) as FiscalStoreState;
  if (
    !parsed ||
    !Array.isArray(parsed.companies) ||
    !Array.isArray(parsed.competences) ||
    parsed.competences.length === 0
  ) {
    throw new Error(
      'O arquivo encontrado no Google Drive não possui um formato válido do EscrituraFlow.'
    );
  }
  return parsed;
}

export async function uploadDriveDataFile(
  accessToken: string,
  payload: FiscalStoreState,
  existingFileId?: string
): Promise<DriveFileMeta> {
  const boundary = `escrituraflow_boundary_${Date.now()}`;
  const metadata = existingFileId
    ? { name: DRIVE_BACKUP_FILENAME }
    : {
        name: DRIVE_BACKUP_FILENAME,
        mimeType: 'application/json',
        description:
          'Base privada do EscrituraFlow (empresas, competências e etapas fiscais).',
      };

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(payload),
    `--${boundary}--`,
  ].join('\r\n');

  const endpoint = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        existingFileId
      )}?uploadType=multipart&fields=id,name,modifiedTime`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime';

  const res = await driveFetch(endpoint, accessToken, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    throw new Error('Não foi possível gravar o arquivo no Google Drive.');
  }

  return (await res.json()) as DriveFileMeta;
}
