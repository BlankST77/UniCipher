const pool = require('./db');

const columns = 'algorithm_id, display_name, category, requires_key, is_available';

// ciphers GET
// selectAll: return an array of cipher definitions.
module.exports.selectAll = async () => {
  const SQLSTATEMENT = `
    SELECT ${columns}
    FROM cipher_algorithms
    ORDER BY algorithm_id;
  `;

  const { rows } = await pool.query(SQLSTATEMENT);
  return rows;
};

// selectById: return one cipher definition or null.
module.exports.selectById = async (data) => {
  const SQLSTATEMENT = `
    SELECT ${columns}
    FROM cipher_algorithms
    WHERE algorithm_id = $1;
  `;
  const VALUES = [data.algorithmId];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows[0] || null;
};
