import * as migration_20261121_163003_baseline from './20261121_163003_baseline';

export const migrations = [
  {
    up: migration_20261121_163003_baseline.up,
    down: migration_20261121_163003_baseline.down,
    name: '20261121_163003_baseline'
  },
];
