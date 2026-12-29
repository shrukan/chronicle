import { TestBed } from '@angular/core/testing';
import { forceCloseDatabase, IDBFactory } from 'fake-indexeddb';
import { SAVE_VERSION, SaveStore, type SavedGame } from './save-store';

const game = (id: string, savedAt = 1): SavedGame => ({
  version: SAVE_VERSION,
  id,
  scenario: 'cost-of-disease',
  setup: { players: 2, names: ['Ada', 'Bram'], village: 'X' },
  snapshot: { passage: 'A', history: ['A'], vars: {}, output: [], links: [] } as never,
  log: [],
  playTime: 0,
  undo: [],
  roundsDone: 0,
  carried: [],
  savedAt,
});

/** The database as an earlier version of the app left it. */
function oldDatabase(version: number, saves: object[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('chronicle', version);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore('saves', { keyPath: 'scenario' });
      saves.forEach((s) => store.put(s));
    };
    req.onsuccess = () => {
      req.result.close();
      resolve();
    };
    req.onerror = () => reject(req.error!);
  });
}

/** The app started anew, on the same database. */
function start(): SaveStore {
  TestBed.resetTestingModule();
  return TestBed.inject(SaveStore);
}

describe('SaveStore', () => {
  beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()));
  afterEach(() => vi.unstubAllGlobals());

  it('keeps several games over a restart, each under its own id', async () => {
    const store = start();
    await store.save(game('a'));
    await store.save(game('b'));
    await store.save(game('a', 2)); // the same game, one step later
    const later = start();
    expect(await later.list()).toHaveLength(2);
    expect(await later.load('a')).toEqual(game('a', 2));
    await later.remove('a');
    expect(await later.load('a')).toBeUndefined();
    expect(await later.load('b')).toEqual(game('b'));
  });

  it('hands out a damaged or older save as it is, for the migration to judge', async () => {
    const store = start();
    await store.save({ id: 'broken' } as SavedGame);
    await store.save(game('fine'));
    expect(await store.load('broken')).toEqual({ id: 'broken' });
    expect(await store.list()).toHaveLength(2);
  });

  it('records an ending once, per scenario', async () => {
    const store = start();
    expect(await store.unlock('cost-of-disease', 'End')).toBe(true);
    const first = await store.unlocks('cost-of-disease');
    expect(await store.unlock('cost-of-disease', 'End')).toBe(false);
    expect(await start().unlocks('cost-of-disease')).toEqual(first);
    expect((await store.unlocks('a-time-of-war')).endings).toEqual({});
  });

  it('takes over the one game per scenario from before there could be several', async () => {
    await oldDatabase(2, [{ scenario: 'cost-of-disease', playTime: 7 }, { scenario: 'other' }]);
    const games = (await start().list()) as { id: string; scenario: string; playTime?: number }[];
    expect(games).toHaveLength(2);
    expect(new Set(games.map((g) => g.id)).size).toBe(2);
    expect(games.find((g) => g.scenario === 'cost-of-disease')?.playTime).toBe(7);
    // Only once: another start finds the same games.
    expect(await start().list()).toEqual(games);
  });

  it('lets another tab with a newer version upgrade the database', async () => {
    const store = start();
    await store.save(game('a'));
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('chronicle', 4);
      req.onsuccess = () => resolve();
      req.onerror = req.onblocked = () => reject(new Error('blocked'));
    });
  });

  it('tries again after the database could not be opened', async () => {
    const real = indexedDB;
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw new Error('not now');
      },
    });
    const store = start();
    await expect(store.list()).rejects.toThrow('not now');
    vi.stubGlobal('indexedDB', real);
    expect(await store.list()).toEqual([]);
  });

  it('opens the database again after the browser closed it', async () => {
    let db: IDBDatabase | undefined;
    const open = indexedDB.open.bind(indexedDB);
    vi.spyOn(indexedDB, 'open').mockImplementation((...args) => {
      const req = open(...args);
      req.addEventListener('success', () => (db = req.result));
      return req;
    });
    const store = start();
    await store.save(game('a'));
    forceCloseDatabase(db as never);
    await vi.waitFor(async () => expect(await store.list()).toHaveLength(1));
  });
});
