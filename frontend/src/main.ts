import { loadTranslations } from '@angular/localize';

/** Languages the app's own texts are translated into (`src/locale/messages.<lang>.json`). */
const TRANSLATED = ['de'];

function chosenLanguage(): string {
  try {
    const saved = JSON.parse(localStorage.getItem('chronicle.settings') ?? '{}') as {
      language?: string;
    };
    return saved.language && TRANSLATED.includes(saved.language) ? saved.language : 'en';
  } catch {
    return 'en';
  }
}

/**
 * One build for every language: the translations are loaded before any of the app's code, as
 * `$localize` fills in a text where it is first used. Without them the app starts in English.
 */
async function start(): Promise<void> {
  const language = chosenLanguage();
  document.documentElement.lang = language;
  if (language !== 'en') {
    try {
      const res = await fetch(`i18n/messages.${language}.json`);
      if (res.ok) {
        const file = (await res.json()) as { translations: Record<string, string> };
        loadTranslations(file.translations);
      }
    } catch {
      // Offline before the file was ever loaded.
    }
  }
  const [{ bootstrapApplication }, { appConfig }, { App }] = await Promise.all([
    import('@angular/platform-browser'),
    import('./app/app.config'),
    import('./app/app'),
  ]);
  await bootstrapApplication(App, appConfig);
}

start().catch((err) => console.error(err));
