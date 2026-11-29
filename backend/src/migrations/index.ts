import * as migration_20261026_053826_initial from './20261026_053826_initial'

export const migrations = [
  {
    up: migration_20261026_053826_initial.up,
    down: migration_20261026_053826_initial.down,
    name: '20261026_053826_initial',
  },
]
