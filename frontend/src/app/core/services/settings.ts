import { effect, Injectable, signal } from '@angular/core';
import type { ReadingMode } from '@chronicle/engine';
import type { ScenarioId } from './content';

/** `female`/`male`: the original recordings; anything else a generated voice (Library.voices). */
export type Voice = string;
/**
 * Languages of the story and the reading modes (versions) each one has; the settings only
 * offer these.
 */
export const LANGUAGES: {
  code: string;
  name: string;
  versions: Partial<Record<ReadingMode, string>>;
  /** Scenarios whose story is translated; the others stay English. */
  scenarios: ScenarioId[];
}[] = [
  {
    code: 'en',
    name: 'English',
    versions: { full: 'Original', easy: 'Easy (beta)', short: 'Short (beta)' },
    scenarios: ['cost-of-disease', 'fear-of-the-unknown', 'a-time-of-war'],
  },
  {
    code: 'de',
    name: 'Deutsch (Beta)',
    versions: { full: 'Vollständig', short: 'Kurz' },
    scenarios: ['cost-of-disease'],
  },
];

/** Light or dark paper; `auto` follows the system. */
export type Theme = 'auto' | 'light' | 'dark';

interface Stored {
  language: string;
  voice: Voice;
  music: number;
  effects: number;
  voiceOver: number;
  readingMode: ReadingMode;
  /** All sound off, without touching the volumes. */
  muted: boolean;
  theme: Theme;
}

const KEY = 'chronicle.settings';
/** Set while the app starts again in another language (this tab only). */
const SWITCHED = 'chronicle.language-switched';
const DEFAULTS: Stored = {
  language: 'en',
  voice: 'female',
  music: 0.5,
  effects: 0.8,
  voiceOver: 1,
  readingMode: 'full',
  muted: false,
  theme: 'auto',
};

function read(): Stored {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Stored>) };
  } catch {
    return DEFAULTS;
  }
}

/** Per-device preferences, kept in localStorage. Volumes are 0…1. */
@Injectable({ providedIn: 'root' })
export class Settings {
  private readonly initial = read();
  readonly language = signal(this.initial.language);
  readonly voice = signal<Voice>(this.initial.voice);
  readonly music = signal(this.initial.music);
  readonly effects = signal(this.initial.effects);
  readonly voiceOver = signal(this.initial.voiceOver);
  readonly readingMode = signal<ReadingMode>(this.initial.readingMode);
  readonly muted = signal(this.initial.muted);
  readonly theme = signal<Theme>(this.initial.theme);

  /** For dates: the browser's own way in English (it knows British from American). */
  readonly dateLocale = this.initial.language === 'en' ? undefined : this.initial.language;

  /**
   * Another language: the app's texts are translated once, before it starts (see main.ts), so it
   * starts again. A game goes on where it was: it is saved after every step.
   */
  switchLanguage(code: string): void {
    this.language.set(code);
    // The version chosen may not exist in the new language.
    const versions = LANGUAGES.find((l) => l.code === code)?.versions ?? {};
    if (!(this.readingMode() in versions)) this.readingMode.set('full');
    this.store();
    try {
      sessionStorage.setItem(SWITCHED, 'true');
    } catch {
      // Without it the settings just don't open again.
    }
    location.reload();
  }

  /**
   * Whether the app has just started again in another language: the dialog with the settings
   * opens again then, where the player was. True only once.
   */
  takeLanguageSwitched(): boolean {
    try {
      const switched = sessionStorage.getItem(SWITCHED) !== null;
      sessionStorage.removeItem(SWITCHED);
      return switched;
    } catch {
      return false;
    }
  }

  constructor() {
    effect(() => this.store());
  }

  private store(): void {
    const value: Stored = {
      language: this.language(),
      voice: this.voice(),
      music: this.music(),
      effects: this.effects(),
      voiceOver: this.voiceOver(),
      readingMode: this.readingMode(),
      muted: this.muted(),
      theme: this.theme(),
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(value));
    } catch {
      // Private mode or storage disabled: settings just don't persist.
    }
  }
}
