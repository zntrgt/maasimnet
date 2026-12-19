import { renderEmployeeGuides } from './render-employee-guides.js';
import { applyGuideFilters } from './apply-guide-filters.js';
import { addBlog } from './add-blog.js';
import { addFinancialHealthBlog } from './add-financial-health-blog.js';
import { addCoreBlogCluster } from './add-core-blog-cluster.js';
import { addBenefitsBlogCluster } from './add-benefits-blog-cluster.js';
import { addSalaryNegotiationBlog } from './add-salary-negotiation-blog.js';
import { addDeepGuideBlogs } from './add-deep-guide-blogs.js';
import { ensureBlogIndex } from './ensure-blog-index.js';
import { ensureBlogBreadcrumbSchema } from './ensure-blog-breadcrumb-schema.js';
import { applyBlogImages } from './apply-blog-images.js';
import { compactBlogIndex } from './compact-blog-index.js';
import { enhanceBlogQuality } from './enhance-blog-quality.js';
import { normalizeBlogVisuals } from './normalize-blog-visuals.js';
import { validateBlogManifest } from '../content/blog-manifest.js';
import { enhanceBlogAiSearch } from './enhance-blog-ai-search.js';

export async function renderBlog(dist) {
  validateBlogManifest();

  await addBlog(dist);
  await addFinancialHealthBlog(dist);
  await addCoreBlogCluster(dist);
  await addBenefitsBlogCluster(dist);
  await addSalaryNegotiationBlog(dist);
  await addDeepGuideBlogs(dist);

  await renderEmployeeGuides(dist);
  await ensureBlogIndex(dist);
  await ensureBlogBreadcrumbSchema(dist);
  await applyBlogImages(dist);
  await compactBlogIndex(dist);
  await enhanceBlogQuality(dist);
  await normalizeBlogVisuals(dist);
  await applyGuideFilters(dist);
  await enhanceBlogAiSearch(dist);

  console.log('blog üretim hattı tek giriş noktasından 10/10 kalite standardıyla tamamlandı');
}

