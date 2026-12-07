import { join } from 'node:path';
import { applyDesignTokens } from './apply-design-tokens.js';
import { applyDarkTheme } from './apply-dark-theme.js';

// build.js sonrasında çalışan SEO/iç link adımları da stil ekler; token eşlemesi en sonda bir kez daha uygulanır.
await applyDesignTokens(join(process.cwd(), 'dist'));
// Koyu tema, tüm CSS kesinleştikten sonra en son üretilir.
await applyDarkTheme(join(process.cwd(), 'dist'));
