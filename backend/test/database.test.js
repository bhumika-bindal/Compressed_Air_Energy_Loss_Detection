const test = require('node:test');
const assert = require('node:assert/strict');
const { query } = require('../src/config/database');

test('volatile storage supports parameterized user create, read, update, and delete', async () => {
  const inserted = await query(
    'INSERT INTO users (email, password_hash, full_name, role, department) VALUES (?, ?, ?, ?, ?)',
    ['test@example.invalid', 'hash', 'Test User', 'Operator', 'QA']
  );
  const [user] = await query(
    'SELECT id, email, full_name FROM users WHERE email = ?',
    ['test@example.invalid']
  );

  assert.equal(user.id, inserted.insertId);
  assert.equal(user.email, 'test@example.invalid');
  assert.equal(Object.prototype.hasOwnProperty.call(user, 'password_hash'), false);

  const updated = await query('UPDATE users SET full_name = ? WHERE id = ?', ['Updated User', user.id]);
  assert.equal(updated.affectedRows, 1);
  assert.equal((await query('SELECT full_name FROM users WHERE id = ?', [user.id]))[0].full_name, 'Updated User');

  const deleted = await query('DELETE FROM users WHERE id = ?', [user.id]);
  assert.equal(deleted.affectedRows, 1);
  assert.equal((await query('SELECT id FROM users WHERE id = ?', [user.id])).length, 0);
});
