import * as migration_20261121_163003_baseline from './20261121_163003_baseline';
import * as migration_20261121_164912_settings_orders_shipping from './20261121_164912_settings_orders_shipping';
import * as migration_20261121_165428_orders from './20261121_165428_orders';
import * as migration_20261121_165707_payment_events from './20261121_165707_payment_events';
import * as migration_20261121_165909_rate_limits from './20261121_165909_rate_limits';
import * as migration_20261123_161722_enable_rls from './20261123_161722_enable_rls';
import * as migration_20261124_155203_invoice_counters from './20261124_155203_invoice_counters';
import * as migration_20261124_155335_settings_products_gst from './20261124_155335_settings_products_gst';
import * as migration_20261124_155449_orders_invoice from './20261124_155449_orders_invoice';
import * as migration_20261124_164730_pages from './20261124_164730_pages';
import * as migration_20261124_165438_consent_records from './20261124_165438_consent_records';
import * as migration_20261124_165632_testimonials from './20261124_165632_testimonials';
import * as migration_20261124_170159_about from './20261124_170159_about';
import * as migration_20261124_170450_posts from './20261124_170450_posts';
import * as migration_20261124_170824_enquiries from './20261124_170824_enquiries';
import * as migration_20261124_171131_settings_public_area from './20261124_171131_settings_public_area';
import * as migration_20261203_100030_courses_subject from './20261203_100030_courses_subject';
import * as migration_20261206_080253_home_hero_columns from './20261206_080253_home_hero_columns';
import * as migration_20261206_080432_testimonials_reviews_works from './20261206_080432_testimonials_reviews_works';
import * as migration_20261230_125500_media_whose_and_card from './20261230_125500_media_whose_and_card';
import * as migration_20261230_130512_media_storage_fields from './20261230_130512_media_storage_fields';

export const migrations = [
  {
    up: migration_20261121_163003_baseline.up,
    down: migration_20261121_163003_baseline.down,
    name: '20261121_163003_baseline',
  },
  {
    up: migration_20261121_164912_settings_orders_shipping.up,
    down: migration_20261121_164912_settings_orders_shipping.down,
    name: '20261121_164912_settings_orders_shipping',
  },
  {
    up: migration_20261121_165428_orders.up,
    down: migration_20261121_165428_orders.down,
    name: '20261121_165428_orders',
  },
  {
    up: migration_20261121_165707_payment_events.up,
    down: migration_20261121_165707_payment_events.down,
    name: '20261121_165707_payment_events',
  },
  {
    up: migration_20261121_165909_rate_limits.up,
    down: migration_20261121_165909_rate_limits.down,
    name: '20261121_165909_rate_limits',
  },
  {
    up: migration_20261123_161722_enable_rls.up,
    down: migration_20261123_161722_enable_rls.down,
    name: '20261123_161722_enable_rls',
  },
  {
    up: migration_20261124_155203_invoice_counters.up,
    down: migration_20261124_155203_invoice_counters.down,
    name: '20261124_155203_invoice_counters',
  },
  {
    up: migration_20261124_155335_settings_products_gst.up,
    down: migration_20261124_155335_settings_products_gst.down,
    name: '20261124_155335_settings_products_gst',
  },
  {
    up: migration_20261124_155449_orders_invoice.up,
    down: migration_20261124_155449_orders_invoice.down,
    name: '20261124_155449_orders_invoice',
  },
  {
    up: migration_20261124_164730_pages.up,
    down: migration_20261124_164730_pages.down,
    name: '20261124_164730_pages',
  },
  {
    up: migration_20261124_165438_consent_records.up,
    down: migration_20261124_165438_consent_records.down,
    name: '20261124_165438_consent_records',
  },
  {
    up: migration_20261124_165632_testimonials.up,
    down: migration_20261124_165632_testimonials.down,
    name: '20261124_165632_testimonials',
  },
  {
    up: migration_20261124_170159_about.up,
    down: migration_20261124_170159_about.down,
    name: '20261124_170159_about',
  },
  {
    up: migration_20261124_170450_posts.up,
    down: migration_20261124_170450_posts.down,
    name: '20261124_170450_posts',
  },
  {
    up: migration_20261124_170824_enquiries.up,
    down: migration_20261124_170824_enquiries.down,
    name: '20261124_170824_enquiries',
  },
  {
    up: migration_20261124_171131_settings_public_area.up,
    down: migration_20261124_171131_settings_public_area.down,
    name: '20261124_171131_settings_public_area',
  },
  {
    up: migration_20261203_100030_courses_subject.up,
    down: migration_20261203_100030_courses_subject.down,
    name: '20261203_100030_courses_subject',
  },
  {
    up: migration_20261206_080253_home_hero_columns.up,
    down: migration_20261206_080253_home_hero_columns.down,
    name: '20261206_080253_home_hero_columns',
  },
  {
    up: migration_20261206_080432_testimonials_reviews_works.up,
    down: migration_20261206_080432_testimonials_reviews_works.down,
    name: '20261206_080432_testimonials_reviews_works',
  },
  {
    up: migration_20261230_125500_media_whose_and_card.up,
    down: migration_20261230_125500_media_whose_and_card.down,
    name: '20261230_125500_media_whose_and_card',
  },
  {
    up: migration_20261230_130512_media_storage_fields.up,
    down: migration_20261230_130512_media_storage_fields.down,
    name: '20261230_130512_media_storage_fields'
  },
];
