const pool = require('./db');

const publicColumns = 'user_id, username, created_at, updated_at';

// users GET
// selectByUsername: return one authentication record or null.
module.exports.selectByUsername = async (data) => {
  const SQLSTATEMENT = `
    SELECT ${publicColumns}, password_hash
    FROM users
    WHERE username = $1;
  `;
  const VALUES = [data.username];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows[0] || null;
};

// selectByUserId: return one public user record or null.
module.exports.selectByUserId = async (data) => {
  const SQLSTATEMENT = `
    SELECT ${publicColumns}
    FROM users
    WHERE user_id = $1;
  `;
  const VALUES = [data.userId];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows[0] || null;
};

// users POST
// create: return the inserted public user record.
module.exports.create = async (data) => {
  const SQLSTATEMENT = `
    INSERT INTO users (username, password_hash)
    VALUES ($1, $2)
    RETURNING ${publicColumns};
  `;
  const VALUES = [data.username, data.passwordHash];

  const { rows } = await pool.query(SQLSTATEMENT, VALUES);
  return rows[0];
};
