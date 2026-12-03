import {
  LocalAppSettingsDoc,
  LocalCompanyDoc,
  LocalCompetenceDoc,
  LocalMonthlyRecordDoc,
} from '../utils/sanitizers';

const DB_NAME = 'escrituraflow_local_db';
const DB_VERSION = 1;

const STORE_COMPANIES = 'companies';
const STORE_COMPETENCES = 'competences';
const STORE_RECORDS = 'records';
const STORE_SETTINGS = 'settings';

let dbPromise: Promise<IDBDatabase> | null = null;

export function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

export function formatLocalDbError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();
  if (lower.includes('quota')) {
    return 'Espaço de armazenamento local do navegador atingido. Exporte um backup JSON e libere espaço.';
  }
  if (lower.includes('security') || lower.includes('blocked')) {
    return 'O navegador bloqueou o acesso ao IndexedDB (modo privado ou restrição de armazenamento local).';
  }
  return 'Não foi possível salvar os dados localmente no navegador.';
}

function openLocalDb(): Promise<IDBDatabase> {
  if (!isIndexedDBAvailable()) {
    return Promise.reject(
      new Error('IndexedDB indisponível neste navegador.')
    );
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_COMPANIES)) {
        db.createObjectStore(STORE_COMPANIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_COMPETENCES)) {
        db.createObjectStore(STORE_COMPETENCES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        const recordStore = db.createObjectStore(STORE_RECORDS, {
          keyPath: 'key',
        });
        recordStore.createIndex('by_competence', 'competenceId', {
          unique: false,
        });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Falha ao abrir base local.'));
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(new Error('Base local bloqueada por outra aba aberta.'));
    };
  });

  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Erro na operação local.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error || new Error('Erro na transação do IndexedDB.'));
    tx.onabort = () =>
      reject(tx.error || new Error('Transação local cancelada.'));
  });
}

export interface LocalDbSnapshot {
  companies: LocalCompanyDoc[];
  competences: LocalCompetenceDoc[];
  records: LocalMonthlyRecordDoc[];
  settings: LocalAppSettingsDoc | null;
}

export async function loadAllLocalData(): Promise<LocalDbSnapshot> {
  const db = await openLocalDb();
  const tx = db.transaction(
    [STORE_COMPANIES, STORE_COMPETENCES, STORE_RECORDS, STORE_SETTINGS],
    'readonly'
  );

  const [companies, competences, records, settings] = await Promise.all([
    reqToPromise(
      tx.objectStore(STORE_COMPANIES).getAll() as IDBRequest<LocalCompanyDoc[]>
    ),
    reqToPromise(
      tx
        .objectStore(STORE_COMPETENCES)
        .getAll() as IDBRequest<LocalCompetenceDoc[]>
    ),
    reqToPromise(
      tx
        .objectStore(STORE_RECORDS)
        .getAll() as IDBRequest<LocalMonthlyRecordDoc[]>
    ),
    reqToPromise(
      tx.objectStore(STORE_SETTINGS).get('app') as IDBRequest<
        LocalAppSettingsDoc | undefined
      >
    ),
  ]);

  await txDone(tx);

  return {
    companies: companies || [],
    competences: competences || [],
    records: records || [],
    settings: settings || null,
  };
}

export async function putSettingsDoc(
  settings: LocalAppSettingsDoc
): Promise<void> {
  const db = await openLocalDb();
  const tx = db.transaction([STORE_SETTINGS], 'readwrite');
  tx.objectStore(STORE_SETTINGS).put(settings);
  await txDone(tx);
}

export async function putCompanyWithRecords(
  company: LocalCompanyDoc,
  records: LocalMonthlyRecordDoc[]
): Promise<void> {
  const db = await openLocalDb();
  const tx = db.transaction([STORE_COMPANIES, STORE_RECORDS], 'readwrite');
  tx.objectStore(STORE_COMPANIES).put(company);
  const recordStore = tx.objectStore(STORE_RECORDS);
  for (const rec of records) {
    recordStore.put(rec);
  }
  await txDone(tx);
}

export async function putSingleCompany(company: LocalCompanyDoc): Promise<void> {
  const db = await openLocalDb();
  const tx = db.transaction([STORE_COMPANIES], 'readwrite');
  tx.objectStore(STORE_COMPANIES).put(company);
  await txDone(tx);
}

export async function deleteCompanyAndRecords(
  companyId: string,
  competenceIds: string[]
): Promise<void> {
  const db = await openLocalDb();
  const tx = db.transaction([STORE_COMPANIES, STORE_RECORDS], 'readwrite');
  tx.objectStore(STORE_COMPANIES).delete(companyId);
  const recordStore = tx.objectStore(STORE_RECORDS);
  for (const compId of competenceIds) {
    recordStore.delete(`${compId}::${companyId}`);
  }
  await txDone(tx);
}

export async function putSingleRecord(
  record: LocalMonthlyRecordDoc
): Promise<void> {
  const db = await openLocalDb();
  const tx = db.transaction([STORE_RECORDS], 'readwrite');
  tx.objectStore(STORE_RECORDS).put(record);
  await txDone(tx);
}

export async function putCompetenceWithRecords(
  competence: LocalCompetenceDoc,
  records: LocalMonthlyRecordDoc[],
  settings?: LocalAppSettingsDoc
): Promise<void> {
  const stores = settings
    ? [STORE_COMPETENCES, STORE_RECORDS, STORE_SETTINGS]
    : [STORE_COMPETENCES, STORE_RECORDS];
  const db = await openLocalDb();
  const tx = db.transaction(stores, 'readwrite');
  tx.objectStore(STORE_COMPETENCES).put(competence);
  const recordStore = tx.objectStore(STORE_RECORDS);
  for (const rec of records) {
    recordStore.put(rec);
  }
  if (settings) {
    tx.objectStore(STORE_SETTINGS).put(settings);
  }
  await txDone(tx);
}

export async function commitSpreadsheetImportBatch(params: {
  newCompetence?: LocalCompetenceDoc;
  companies: LocalCompanyDoc[];
  records: LocalMonthlyRecordDoc[];
}): Promise<void> {
  const db = await openLocalDb();
  const tx = db.transaction(
    [STORE_COMPANIES, STORE_COMPETENCES, STORE_RECORDS],
    'readwrite'
  );
  if (params.newCompetence) {
    tx.objectStore(STORE_COMPETENCES).put(params.newCompetence);
  }
  const companyStore = tx.objectStore(STORE_COMPANIES);
  for (const company of params.companies) {
    companyStore.put(company);
  }
  const recordStore = tx.objectStore(STORE_RECORDS);
  for (const rec of params.records) {
    recordStore.put(rec);
  }
  await txDone(tx);
}

export async function replaceEntireLocalDatabase(params: {
  companies: LocalCompanyDoc[];
  competences: LocalCompetenceDoc[];
  records: LocalMonthlyRecordDoc[];
  settings: LocalAppSettingsDoc;
}): Promise<void> {
  const db = await openLocalDb();
  const tx = db.transaction(
    [STORE_COMPANIES, STORE_COMPETENCES, STORE_RECORDS, STORE_SETTINGS],
    'readwrite'
  );

  const companyStore = tx.objectStore(STORE_COMPANIES);
  const compStore = tx.objectStore(STORE_COMPETENCES);
  const recordStore = tx.objectStore(STORE_RECORDS);
  const settingsStore = tx.objectStore(STORE_SETTINGS);

  companyStore.clear();
  compStore.clear();
  recordStore.clear();

  for (const c of params.companies) {
    companyStore.put(c);
  }
  for (const comp of params.competences) {
    compStore.put(comp);
  }
  for (const rec of params.records) {
    recordStore.put(rec);
  }
  settingsStore.put(params.settings);

  await txDone(tx);
}
