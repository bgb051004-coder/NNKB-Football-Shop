import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

function safeStartupErrorMetadata(error) {
  return {
    errorName: typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error',
    errorCode: typeof error?.code === 'string'
      && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : 'UNKNOWN',
  };
}

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tasks = {
  'diagnose:visual-search': [
    'scripts/diagnose-visual-search.js',
  ],
  'evaluate:visual-search': [
    'scripts/evaluate-visual-search-db.js',
  ],
  'evaluate:visual-search:fixtures': [
    'scripts/evaluate-visual-search-fixtures.js',
  ],
  'test:ai-visual-search': [
    '--test',
    'src/services/ai-embedding.service.test.js',
    'src/modules/ai/ai.controller.test.js',
    'src/modules/ai/visual-search.service.test.js',
    'src/modules/ai/visual-search-color.service.test.js',
    'src/modules/ai/visual-search-view.service.test.js',
    'src/middlewares/visual-search-rate-limit.test.js',
    'test/ai-visual-search.http.e2e.test.js',
  ],
  'test:catalog': [
    '--test',
    'src/modules/catalog/name-normalization.test.js',
    'test/catalog.errors.test.js',
    'test/catalog.integration.test.js',
    'test/catalog.http.e2e.test.js',
  ],
  'test:auth': [
    '--test',
    'test/auth-validation.test.js',
    'test/csrf.test.js',
    'test/auth.http.e2e.test.js',
  ],
  'test:admin-security': [
    '--test',
    'test/admin-security.http.e2e.test.js',
  ],
  'test:admin-product': [
    '--test',
    'src/modules/products/admin-product.validation.test.js',
    'src/modules/products/admin-product-import.validation.test.js',
    'src/modules/products/admin-product-image.validation.test.js',
    'src/services/product-image-embedding.lifecycle.test.js',
    'test/admin-product.http.e2e.test.js',
    'test/admin-product-create.http.e2e.test.js',
    'test/admin-product-bulk-delete.http.e2e.test.js',
    'test/admin-product-copy.http.e2e.test.js',
    'test/admin-product-import-export.http.e2e.test.js',
  ],
  'test:product-try-on': [
    '--test',
    'test/product-try-on.http.e2e.test.js',
  ],
  'test:admin-inventory': [
    '--test',
    'src/modules/inventory/admin-inventory.validation.test.js',
    'test/admin-inventory.http.e2e.test.js',
  ],
  'test:public-product': [
    '--test',
    'src/modules/products/public-product.validation.test.js',
    'test/public-product.http.e2e.test.js',
  ],
  'test:order-tracking': [
    '--test',
    'src/utils/phone.test.js',
    'src/modules/orders/public-order-tracking.validation.test.js',
    'test/order-tracking.http.e2e.test.js',
  ],
  'test:wishlist': [
    '--test',
    'test/wishlist.http.e2e.test.js',
  ],
  'test:bank-transfer': [
    '--test',
    'src/modules/orders/vietqr.test.js',
    'src/modules/orders/bank-transfer-expiry.job.test.js',
    'test/bank-transfer.http.e2e.test.js',
  ],
  'test:order-email': [
    '--test',
    'src/services/mailer.service.test.js',
    'test/order-email.http.e2e.test.js',
  ],
  'test:admin-order': [
    '--test',
    'src/modules/orders/admin-order.validation.test.js',
    'test/admin-order.http.e2e.test.js',
  ],
  'test:customer-checkout': [
    '--test',
    'src/modules/orders/customer-order.validation.test.js',
    'test/customer-checkout.http.e2e.test.js',
  ],
  'test:customer-order': [
    '--test',
    'src/modules/orders/customer-order.validation.test.js',
    'test/customer-order.http.e2e.test.js',
  ],
  'test:customer-cart': [
    '--test',
    'src/modules/cart/cart.validation.test.js',
    'test/customer-cart.http.e2e.test.js',
  ],
  'test:customer-profile': [
    '--test',
    'src/modules/customers/customer.validation.test.js',
    'test/customer-profile-address.http.e2e.test.js',
  ],
  'test:admin-customer': [
    '--test',
    'src/modules/customers/admin-customer.validation.test.js',
    'test/admin-customer.http.e2e.test.js',
  ],
  'test:admin-dashboard': [
    '--test',
    'src/modules/admin/admin-dashboard.validation.test.js',
    'test/admin-dashboard.http.e2e.test.js',
  ],
  'test:coupons': [
    '--test',
    'src/modules/coupons/coupon.validation.test.js',
    'src/modules/coupons/coupon-preview.test.js',
    'test/coupon.http.e2e.test.js',
    'test/cart-coupon-preview.http.e2e.test.js',
  ],
  'test:notifications': [
    '--test',
    'src/modules/notifications/notification.validation.test.js',
    'src/modules/notifications/notification-events.service.test.js',
    'src/modules/notifications/security-events.service.test.js',
    'src/modules/notifications/admin-notification-jobs.runtime.test.js',
    'src/modules/notifications/notification-stream.test.js',
    'test/notification.http.e2e.test.js',
    'test/notification-stream.http.e2e.test.js',
  ],
  'test:audit-logs': [
    '--test',
    'src/modules/audit-logs/audit-log.validation.test.js',
    'test/admin-audit-log.http.e2e.test.js',
  ],
  'test:admin-settings': [
    '--test',
    'src/modules/system-config/admin-settings.validation.test.js',
    'src/modules/system-config/announcement.validation.test.js',
    'test/admin-settings.http.e2e.test.js',
  ],
  'test:nfr-load': [
    '--test',
    'test/nfr-load.smoke.test.js',
  ],
  'backfill:catalog-names': [
    'src/modules/catalog/backfill-normalized-names.js',
  ],
  'seed:admin-demo': [
    'scripts/seed-admin-demo.js',
  ],
  'seed:store': [
    'scripts/seed-store/index.js',
  ],
  'images:import': [
    'scripts/import-product-photos.js',
  ],
};

const regressionTaskNames = [
  'test:ai-visual-search',
  'test:catalog',
  'test:auth',
  'test:admin-product',
  'test:product-try-on',
  'test:admin-inventory',
  'test:admin-order',
  'test:customer-checkout',
  'test:customer-order',
  'test:customer-cart',
  'test:customer-profile',
  'test:admin-customer',
  'test:admin-dashboard',
  'test:coupons',
  'test:notifications',
  'test:audit-logs',
  'test:admin-settings',
  'test:public-product',
  'test:order-tracking',
  'test:wishlist',
  'test:bank-transfer',
  'test:order-email',
  'test:admin-security',
];

const taskName = process.argv[2];
const nodeArguments = tasks[taskName];
if (
  (!nodeArguments && taskName !== 'test:backend') ||
  process.argv.length !== 3
) {
  console.error('Unknown or invalid development task.');
  process.exitCode = 1;
} else {
  try {
    loadDevelopmentEnvironment();

    const taskNames = taskName === 'test:backend'
      ? regressionTaskNames
      : [taskName];

    for (const currentTaskName of taskNames) {
      console.log(`\n=== Running ${currentTaskName} ===\n`);
      const result = spawnSync(
        process.execPath,
        tasks[currentTaskName],
        {
          cwd: backendDirectory,
          env: process.env,
          stdio: 'inherit',
        }
      );

      if (result.error) {
        throw result.error;
      }

      if (result.status !== 0) {
        process.exitCode = result.status ?? 1;
        break;
      }
    }
  } catch (error) {
    console.error('Development task startup failed.', safeStartupErrorMetadata(error));
    process.exitCode = 1;
  }
}
