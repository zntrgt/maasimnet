import { join } from 'node:path';
import { applyBrandIdentity } from './apply-brand-identity.js';

// Marka kimliği build'in en son adımıdır: önceki adımların eklediği ikon/tema etiketlerini tek bloğa indirger.
const root = process.cwd();
const dist = join(root, 'dist');
const result = await applyBrandIdentity(dist, join(root, 'content', 'brand'));
console.log(`marka kimliği uygulandı: ${result.pages} sayfa, ${result.assets} dosya`);
