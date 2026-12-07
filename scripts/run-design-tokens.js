import { join } from 'node:path';
import { applyDesignTokens } from './apply-design-tokens.js';

// build.js sonrasında çalışan SEO/iç link adımları da stil ekler; token eşlemesi en sonda bir kez daha uygulanır.
await applyDesignTokens(join(process.cwd(), 'dist'));
