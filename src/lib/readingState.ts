export interface SavedBookState {
  key: string; // e.g. pdfUrl or book id path
  title: string;
  href: string;
  lastPage: number;
  numPages: number;
  bookmarks: number[];
  inShelf: boolean;
  updatedAt: number;
}

const STORAGE_KEY = "saraini_reading_state_v1";

function readAllMap(): Record<string, SavedBookState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAllMap(map: Record<string, SavedBookState>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event("saraini-reading-updated"));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function loadBookState(key: string): SavedBookState | null {
  const map = readAllMap();
  return map[key] ?? null;
}

export function getAllReadingStates(): SavedBookState[] {
  return Object.values(readAllMap()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveReadingProgress(params: {
  key: string;
  title: string;
  href: string;
  lastPage: number;
  numPages: number;
}) {
  const map = readAllMap();
  const prev = map[params.key];
  map[params.key] = {
    key: params.key,
    title: params.title,
    href: params.href,
    lastPage: params.lastPage,
    numPages: params.numPages,
    bookmarks: prev?.bookmarks ?? [],
    inShelf: prev?.inShelf ?? false,
    updatedAt: Date.now(),
  };
  writeAllMap(map);
}

export function togglePageBookmark(params: {
  key: string;
  title: string;
  href: string;
  page: number;
  numPages: number;
}): number[] {
  const map = readAllMap();
  const prev = map[params.key] ?? {
    key: params.key,
    title: params.title,
    href: params.href,
    lastPage: params.page,
    numPages: params.numPages,
    bookmarks: [],
    inShelf: false,
    updatedAt: Date.now(),
  };
  const exists = prev.bookmarks.includes(params.page);
  const nextBookmarks = exists
    ? prev.bookmarks.filter((p) => p !== params.page)
    : [...prev.bookmarks, params.page].sort((a, b) => a - b);

  map[params.key] = {
    ...prev,
    title: params.title,
    href: params.href,
    numPages: params.numPages || prev.numPages,
    bookmarks: nextBookmarks,
    updatedAt: Date.now(),
  };
  writeAllMap(map);
  return nextBookmarks;
}

export function toggleBookshelf(params: {
  key: string;
  title: string;
  href: string;
  numPages?: number;
}): boolean {
  const map = readAllMap();
  const prev = map[params.key] ?? {
    key: params.key,
    title: params.title,
    href: params.href,
    lastPage: 1,
    numPages: params.numPages ?? 0,
    bookmarks: [],
    inShelf: false,
    updatedAt: Date.now(),
  };
  const nextInShelf = !prev.inShelf;
  map[params.key] = {
    ...prev,
    title: params.title,
    href: params.href,
    inShelf: nextInShelf,
    updatedAt: Date.now(),
  };
  writeAllMap(map);
  return nextInShelf;
}
