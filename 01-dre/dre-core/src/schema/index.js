const fs = require('node:fs');
const path = require('node:path');

const schemaPathV1 = path.join(__dirname, 'v1', 'dre-core.schema.json');
const schemaV1 = JSON.parse(fs.readFileSync(schemaPathV1, 'utf-8'));

module.exports = {
  version: schemaV1['x-version'],
  $id: schemaV1.$id,
  errorPathFormat: schemaV1['x-errorPathFormat'],
  schema: schemaV1,
  versions: {
    1: schemaV1,
  },
};
