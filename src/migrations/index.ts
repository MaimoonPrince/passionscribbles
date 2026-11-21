import * as migration_20261121_163003_baseline from './20261121_163003_baseline';
import * as migration_20261121_164912_settings_orders_shipping from './20261121_164912_settings_orders_shipping';

export const migrations = [
  {
    up: migration_20261121_163003_baseline.up,
    down: migration_20261121_163003_baseline.down,
    name: '20261121_163003_baseline',
  },
  {
    up: migration_20261121_164912_settings_orders_shipping.up,
    down: migration_20261121_164912_settings_orders_shipping.down,
    name: '20261121_164912_settings_orders_shipping'
  },
];
