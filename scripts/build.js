import { cp, mkdir, rm, writeFile, readFile as readBuildFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_METADATA } from '../content/site-metadata.js';
import { renderBonusScenario } from './render-bonus-scenario.js';
import { applyScenarioComparisons } from './apply-scenario-comparisons.js';
import { renderScenarioPages } from './render-scenarios.js';
import { applyResultHierarchy } from './apply-result-hierarchy.js';
import { applyDashboardLayout } from './apply-dashboard-layout.js';
import { applyMetricCardStandard } from './apply-metric-card-standard.js';
import { applyTaxBracketColumn } from './apply-tax-bracket-column.js';
import { renderBlog } from './render-blog.js';
import { applyPrompt8Consolidation } from './apply-prompt8-consolidation.js';
import { applyEditorialEntityAndClusters } from './apply-editorial-entity-and-clusters.js';
import { applyBlogImages } from './apply-blog-images.js';
import { normalizeBlogIndexImages } from './normalize-blog-index-images.js';
import { applyBlogOriginalData } from './apply-blog-original-data.js';
import { applyBlogOriginalDataSecondary } from './apply-blog-original-data-secondary.js';
import { add2027EstimateCalculator } from './add-2027-estimate-calculator.js';
import { addTaxBracketCalculator } from './add-tax-bracket-calculator.js';
import { addEmployerCostCalculator } from './add-employer-cost-calculator.js';
import { addAnnualDataHub } from './add-annual-data-hub.js';
import { apply2027QueryOwnership, promote2027HomeLink } from './apply-2027-query-ownership.js';
import { addDecisionPages, addDecisionLinks } from './add-decision-pages.js';
import { addPlanningTools } from './add-planning-tools.js';
import { addOfferComparison } from './add-offer-comparison.js';
import { addDailyWage } from './add-daily-wage.js';
import { addTemporaryBenefit } from './add-temporary-benefit.js';
import { addNetSalarySeverance } from './add-net-salary-severance.js';
import { addTerminationCalculators } from './add-termination-calculators.js';
import { addUnemploymentCalculator } from './add-unemployment-calculator.js';
import { addRetirementCalculator } from './add-retirement-calculator.js';
import { addRetiredWorkerCalculator } from './add-retired-worker-calculator.js';
import { addRentCalculator } from './add-rent-calculator.js';
import { addBorrowingCalculator } from './add-borrowing-calculator.js';
import { addZam2027Calculators } from './add-zam-2027-calculators.js';
import { addMinPensionPage } from './add-min-pension-page.js';
import { addPromoPage } from './add-promo-page.js';
import { addOvertimeCalculator } from './add-overtime-calculator.js';
import { addAnnualLeaveCalculator } from './add-annual-leave-calculator.js';
import { addMinimumWageCalculator } from './add-minimum-wage-calculator.js';
import { addSalaryRaiseCalculator } from './add-salary-raise-calculator.js';
import { addWorktimeCalculators } from './add-worktime-calculators.js';
import { applyWorktimeFreshness } from './apply-worktime-freshness.js';
import { addHistoricalPayrollCalculators } from './add-historical-payroll-calculators.js';
import { applyHistoricalPayrollFreshness } from './apply-historical-payroll-freshness.js';
import { addContactPage } from './add-contact-page.js';
import { applyEditorialTransparency } from './apply-editorial-transparency.js';
import { addEditorialAuthority } from './add-editorial-authority.js';
import { addKademeliEmeklilik } from './add-kademeli-emeklilik.js';
import { applyP0Architecture } from './apply-p0-architecture.js';
import { addHomeFreshness } from './add-home-freshness.js';
import { addPayrollTestReport } from './add-payroll-test-report.js';
import { applySharedShell } from './apply-shared-shell.js';
import { applyCalculatorDiscovery } from './apply-calculator-discovery.js';
import { applyTierCDiscovery } from './apply-tier-c-discovery.js';
import { applyHistoricalPayrollDiscovery } from './apply-historical-payroll-discovery.js';
import { applyCalculatorHubFreshness } from './apply-calculator-hub-freshness.js';
import { applyCalculatorNavLink } from './apply-calculator-nav-link.js';
import { applyConsentManagement, applyEssentialCalculatorConsent } from './apply-consent-management.js';
import { applyGoogleTags } from './apply-google-tags.js';
import { applyAdSlots } from './apply-ad-slots.js';
import { applyOfficialFacts } from './apply-official-facts.js';
import { applyGuideConsolidation } from './apply-guide-consolidation.js';
import { removeInternalCopy } from './remove-internal-copy.js';
import { normalizeSitemap } from './normalize-sitemap.js';
import { applyThinNoindex } from './apply-thin-noindex.js';
import { addGeoAnswers } from './add-geo-answers.js';
import { applyContentDates } from './apply-content-dates.js';
import { applyLighthouseFixes } from './apply-lighthouse-fixes.js';
import { applyAccessibilityPolish } from './apply-accessibility-polish.js';
import { applyFintechUi } from './apply-fintech-ui.js';
import { applyMobileCalculatorUx } from './apply-mobile-calculator-ux.js';
import { applyHumanizedUx } from './apply-humanized-ux.js';
import { applyHomeResultState } from './apply-home-result-state.js';
import { applyContrastGuard } from './apply-contrast-guard.js';
import { applyDesignTokens } from './apply-design-tokens.js';
import { applyHomeResultV3 } from './apply-home-result-v3.js';
import { applyToolResultsV3 } from './apply-tool-results-v3.js';
import { mergeCriticalCss } from './merge-critical-css.js';
import { inlineHomeCss } from './inline-home-css.js';
import { fixCalculatorAnalyticsInputReset } from './fix-calculator-analytics-input-reset.js';
import { applyCalculatorFlowFixes } from './apply-calculator-flow-fixes.js';
import { applyEmptyInitialCalculatorState } from './apply-empty-initial-calculator-state.js';
import { applyMetaDescriptionQuality } from './apply-meta-description-quality.js';
import { applyPrompt9Semantics } from './apply-prompt9-semantics.js';
import { applyCalculationLinks } from './apply-calculation-links.js';
import { applyAssetRevision } from './apply-asset-revision.js';
import { applyAuditCopy } from './apply-audit-copy.js';
import { applyStructuredData } from './apply-structured-data.js';
import { applyPrompt14 } from './apply-prompt14.js';
import { addAuditableMethodology, applyMethodAnchors } from './apply-auditable-methodology.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const staticDir = join(root, 'static');
const sourceDir = join(root, 'src');
const distDir = join(root, 'dist');
const assetsDir = join(distDir, 'assets');

await rm(distDir, { recursive: true, force: true });
await cp(staticDir, distDir, { recursive: true });
await cp(join(root, 'content', 'robots.txt'), join(distDir, 'robots.txt'));
await cp(join(root, 'content', 'BingSiteAuth.xml'), join(distDir, 'BingSiteAuth.xml'));
await cp(join(root, 'content', 'brand', 'logo-512.png'), join(distDir, 'assets', 'logo-512.png'));
await cp(join(root, 'content', '_headers'), join(distDir, '_headers'));
await mkdir(assetsDir, { recursive: true });

for (const file of [
  'app.js','result-breakdown.js','data-2026.js','parameters-2026.js','payroll-engine.js','mobile-payroll-view.js',
  'calculator-actions.js','calculation-link.js','calculator-analytics.js','money-input.js','payroll-change-reasons.js','contact-form.js',
  'tax-bracket-engine.js','tax-bracket-calculator.js','employer-cost-engine.js','employer-cost-calculator.js','estimate-2027.js','data-2027.js','result-feedback.js','result-actions.js','result-pdf.js','benefit-engine.js','decision-ui.js','bridge-engine.js','annual-planning.js','planning-ui.js','offer-comparison.js','daily-wage-engine.js','daily-wage-calculator.js','temporary-benefit-engine.js','temporary-benefit-calculator.js','net-salary-severance-engine.js','net-salary-severance-calculator.js','termination-engine.js','termination-calculators.js','termination-calculators.css',
  'unemployment-engine.js','unemployment-calculator.js','unemployment-calculator.css',
  'retirement-engine.js','emadder-scenario.js','retirement-calculator.js','retirement-calculator.css',
  'retired-worker-engine.js','rw-calculator.js','rw-calculator.css',
  'rent-engine.js','rent-calculator.js','rent-calculator.css',
  'borrowing-engine.js','borrowing-calculator.js','borrowing-calculator.css',
  'zam-2027-engine.js','zam-2027-calculator.js','zam-calculator.css','min-pension-engine.js','min-pension-calculator.js','promo-data.js','promo-engine.js','promo-calculator.js',
  'overtime-engine.js','overtime-calculator.js','overtime-calculator.css',
  'annual-leave-engine.js','annual-leave-calculator.js','annual-leave-calculator.css',
  'minimum-wage-engine.js','minimum-wage-calculator.js','minimum-wage-calculator.css',
  'salary-raise-engine.js','salary-raise-calculator.js','salary-raise-calculator.css',
  'worktime-engines.js','worktime-calculators.js','worktime-calculators.css',
  'historical-payroll-data.js','historical-payroll-engine.js','historical-payroll-calculator.js','historical-payroll-calculator.css',
  'fintech-ui.js','mobile-calculator-ux.js','humanized-ux.js','humanized-ux.css','humanized-termination.css','site-shell.css','site-shell.js'
]) await cp(join(sourceDir, file), join(assetsDir, file));

await fixCalculatorAnalyticsInputReset(distDir);
await applyCalculatorFlowFixes(distDir);
await applyEmptyInitialCalculatorState(distDir);
await applyResultHierarchy(distDir);
await applyDashboardLayout(distDir);
await applyMetricCardStandard(distDir);
await applyTaxBracketColumn(distDir);
const scenarioResult = await renderScenarioPages(distDir);
await renderBonusScenario(distDir);
await renderBlog(distDir);
const blogImageResult = await applyBlogImages(distDir);
const originalDataResult = await applyBlogOriginalData(distDir);
const secondaryOriginalDataResult = await applyBlogOriginalDataSecondary(distDir);
await add2027EstimateCalculator(distDir);
await addOfferComparison(distDir);
const terminationResult = await addTerminationCalculators(distDir);
await addNetSalarySeverance(distDir);
await addTemporaryBenefit(distDir);
await addDailyWage(distDir);
const unemploymentResult = await addUnemploymentCalculator(distDir);
await addRetirementCalculator(distDir);
await addRetiredWorkerCalculator(distDir);
await addRentCalculator(distDir);
await addBorrowingCalculator(distDir);
await addZam2027Calculators(distDir);
await addMinPensionPage(distDir);
await addPromoPage(distDir);
const overtimeResult = await addOvertimeCalculator(distDir);
const annualLeaveResult = await addAnnualLeaveCalculator(distDir);
const minimumWageResult = await addMinimumWageCalculator(distDir);
const salaryRaiseResult = await addSalaryRaiseCalculator(distDir);
const worktimeResult = await addWorktimeCalculators(distDir);
await applyWorktimeFreshness(distDir);
const historicalPayrollResult = await addHistoricalPayrollCalculators(distDir);
await applyHistoricalPayrollFreshness(distDir);
await addContactPage(distDir);
await applyP0Architecture(distDir);
await addAnnualDataHub(distDir);
await addEmployerCostCalculator(distDir);
await addTaxBracketCalculator(distDir);
const editorialAuthorityResult = await addEditorialAuthority(distDir);
await addKademeliEmeklilik(distDir);
await addHomeFreshness(distDir);
const payrollAudit = await addPayrollTestReport(distDir);
const calculatorDiscovery = await applyCalculatorDiscovery(distDir);
const tierCDiscovery = await applyTierCDiscovery(distDir);
const historicalDiscovery = await applyHistoricalPayrollDiscovery(distDir);
await applyCalculatorHubFreshness(distDir);
await addDecisionPages(distDir);
await applyConsentManagement(distDir);
await applyGoogleTags(distDir);
await removeInternalCopy(distDir);
await applyLighthouseFixes(distDir);
await applyAccessibilityPolish(distDir);
await applyFintechUi(distDir);
await applyMobileCalculatorUx(distDir);
await apply2027QueryOwnership(distDir);
await applyBlogImages(distDir);
await normalizeBlogIndexImages(distDir);
await applySharedShell(distDir);
await applyCalculatorNavLink(distDir);
await applyHumanizedUx(distDir);
await applyHomeResultState(distDir);
await mergeCriticalCss(distDir);
await inlineHomeCss(distDir);
await applyContrastGuard(distDir);
await applyAuditCopy(distDir);
await addAuditableMethodology(distDir, payrollAudit);
await addGeoAnswers(distDir);
await applyScenarioComparisons(distDir);
await applyPrompt8Consolidation(distDir);
const topicClusterResult = await applyEditorialEntityAndClusters(distDir);
const metaDescriptionResult = await applyMetaDescriptionQuality(distDir);
await applyOfficialFacts(distDir);
await applyGuideConsolidation(distDir);
await applyStructuredData(distDir);
await applyEditorialTransparency(distDir, payrollAudit);
await applyContentDates(distDir);
await promote2027HomeLink(distDir);
await applyThinNoindex(distDir);
await applyAdSlots(distDir);
const sitemapResult = await normalizeSitemap(distDir);
await applyPrompt9Semantics(distDir);
await applyCalculationLinks(distDir);
await applyPrompt14(distDir);
await applyMethodAnchors(distDir);
await applyHomeResultV3(distDir);
await applyToolResultsV3(distDir);
await addPlanningTools(distDir);
await applyEssentialCalculatorConsent(distDir);
await addDecisionLinks(distDir);
await applyDesignTokens(distDir);
await cp(join(root,'node_modules/web-vitals/dist/web-vitals.js'),join(assetsDir,'web-vitals.js'));
const vendor=join(distDir,'vendor');
await mkdir(vendor,{recursive:true});
for(const [file,name] of [
  ['pdf-lib/dist/pdf-lib.min.js','pdf-lib-1.17.1.js'],
  ['@pdf-lib/fontkit/dist/fontkit.umd.min.js','fontkit-1.1.1.js'],
  ['dejavu-fonts-ttf/ttf/DejaVuSans.ttf','DejaVuSans.ttf'],
  ['dejavu-fonts-ttf/LICENSE','font-license.txt'],
  ['pdf-lib/LICENSE.md','pdf-lib-license.txt'],
  ['web-vitals/LICENSE','web-vitals-license.txt']
]) await cp(join(root,'node_modules',file),join(vendor,name));
const {build: bundle} = await import('esbuild');
const {vars} = JSON.parse(await readBuildFile(join(root,'wrangler.jsonc'),'utf8'));
await bundle({entryPoints:[join(root,'src/error-client.js')],bundle:true,format:'esm',minify:true,
  define:{PUBLIC_BROWSER_DSN:JSON.stringify(vars.SENTRY_FRONTEND_DSN),__SENTRY_DEBUG__:'false',__SENTRY_TRACING__:'false'},
  outfile:join(vendor,'error-client.js')});
await cp(join(root,'src/error-monitor.js'),join(assetsDir,'error-monitor.js'));
const assetRevision = await applyAssetRevision(distDir);
const proprietaryDataBlogs = originalDataResult.enhanced + secondaryOriginalDataResult.enhanced;

const version = {
  version: SITE_METADATA.releaseVersion,
  builtAt: new Date().toISOString(),
  assetRevision,
  contentModifiedAt: SITE_METADATA.releaseModifiedAt,
  payrollDataReviewedAt: SITE_METADATA.payrollDataReviewedAt,
  historicalPayrollReviewedAt: SITE_METADATA.historicalPayrollReviewedAt,
  calculationEngine: payrollAudit.engineVersion,
  payrollAudit: `${payrollAudit.passed}/${payrollAudit.total}`,
  metaDescriptionsReviewed: metaDescriptionResult.scanned,
  proprietaryDataBlogs,
  editorialBlogImages: blogImageResult.applied,
  editorialAuthorityPages: editorialAuthorityResult.generated,
  editorialTopicClusters: topicClusterResult.clusters,
  terminationCalculators: terminationResult.generated,
  unemploymentCalculators: unemploymentResult.generated,
  overtimeCalculators: overtimeResult.generated,
  annualLeaveCalculators: annualLeaveResult.generated,
  minimumWageCalculators: minimumWageResult.generated,
  salaryRaiseCalculators: salaryRaiseResult.generated,
  worktimeCalculators: worktimeResult.generated,
  historicalPayrollCalculators: historicalPayrollResult.generated,
  historicalPayrollDiscovery: historicalDiscovery.pages,
  tierCDiscovery: tierCDiscovery.tools,
  calculatorDiscovery
};
await writeFile(join(distDir, 'version.json'), JSON.stringify(version, null, 2) + '\n');
console.log('dist hazır:', distDir);
console.log(`senaryo sayfaları üretildi: ${scenarioResult.renderedPages}`);
console.log(`bordro sınır testleri: ${payrollAudit.passed}/${payrollAudit.total}`);
console.log(`özgün hesaplama/veri içeriği eklenen bloglar: ${proprietaryDataBlogs}`);
console.log(`konuya özel editoryal görsel uygulanan bloglar: ${blogImageResult.applied}`);
console.log(`editoryal otorite sayfaları: ${editorialAuthorityResult.generated}`);
console.log(`blog konu kümeleri: ${topicClusterResult.clusters}`);
console.log(`tazminat hesaplayıcıları: ${terminationResult.generated}`);
console.log(`işsizlik maaşı hesaplayıcıları: ${unemploymentResult.generated}`);
console.log(`fazla mesai hesaplayıcıları: ${overtimeResult.generated}`);
console.log(`yıllık izin ücreti hesaplayıcıları: ${annualLeaveResult.generated}`);
console.log(`asgari ücret hesaplayıcıları: ${minimumWageResult.generated}`);
console.log(`maaş zam hesaplayıcıları: ${salaryRaiseResult.generated}`);
console.log(`Tier C çalışma/SGK hesaplayıcıları: ${worktimeResult.generated}`);
console.log(`tarihsel maaş hesaplayıcıları: ${historicalPayrollResult.generated}`);
console.log(`tarihsel maaş keşif yüzeyleri: ${historicalDiscovery.pages}`);
console.log(`Tier C hub keşif araçları: ${tierCDiscovery.tools}`);
console.log(`hesaplama araçları keşif mimarisi: ${calculatorDiscovery.tools} araç, ${calculatorDiscovery.contextualPages} bağlamsal yüzey`);
console.log(`meta description taraması: ${metaDescriptionResult.scanned} sayfa, ${metaDescriptionResult.changed} güncelleme`);
console.log(`sitemap URL sayısı: ${sitemapResult.urlCount}`);
console.log(`frontend asset revision: ${assetRevision}`);
