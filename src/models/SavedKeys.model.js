const pool = require('./db');

const columns = `k.key_id, k.algorithm_id, k.key_name, k.plaintext, k.ciphertext,
  k.key_value, k.is_favourite, k.created_at, k.updated_at,
  a.display_name`;

// savedkeys GET
// selectByUserId: return the user's saved entries as an array.
module.exports.selectByUserId = async (data) => {
  const SQLSTATEMENT = `
    SELECT ${columns}
    FROM saved_keys k
    JOIN cipher_algorithms a ON a.algorithm_id = k.algorithm_id
    WHERE k.user_id = $1 AND ($2::boolean = FALSE OR k.is_favourite = TRUE)
    ORDER BY k.created_at DESC;
  `;
  const VALUES = [data.userId, data.favouritesOnly ?? false];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows;
};

// selectById: return one owned saved entry or null.
module.exports.selectById = async (data) => {
  const SQLSTATEMENT = `
    SELECT ${columns}
    FROM saved_keys k
    JOIN cipher_algorithms a ON a.algorithm_id = k.algorithm_id
    WHERE k.key_id = $1 AND k.user_id = $2;
  `;
  const VALUES = [data.keyId, data.userId];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows[0] || null;
};

// savedkeys POST
// create: return the inserted saved entry.
module.exports.create = async (data) => {
  const SQLSTATEMENT = `
    INSERT INTO saved_keys (user_id, algorithm_id, key_name, plaintext, ciphertext, key_value)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING key_id, algorithm_id, key_name, plaintext, ciphertext, key_value,
              is_favourite, created_at, updated_at;
  `;
  const VALUES = [
    data.userId,
    data.algorithmId,
    data.keyName,
    data.plaintext,
    data.ciphertext,
    data.keyValue,
  ];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows[0];
};

// savedkeys PATCH
// updateFavourite: return the updated owned record or null.
module.exports.updateFavourite = async (data) => {
  const SQLSTATEMENT = `
    UPDATE saved_keys
    SET is_favourite = $1, updated_at = CURRENT_TIMESTAMP
    WHERE key_id = $2 AND user_id = $3
    RETURNING key_id, is_favourite, updated_at;
  `;
  const VALUES = [data.isFavourite, data.keyId, data.userId];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows[0] || null;
};

// savedkeys DELETE
// deleteById: return whether an owned record was deleted.
module.exports.deleteById = async (data) => {
  const SQLSTATEMENT = `
    DELETE FROM saved_keys
    WHERE key_id = $1 AND user_id = $2;
  `;
  const VALUES = [data.keyId, data.userId];

  const { rowCount } = await pool.query(SQLSTATEMENT, VALUES);
  return rowCount > 0;
};
