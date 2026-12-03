const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { saveImage, deleteImage } = require('../utils/imageStorage');

const COLUMNS =
  'id, name, sku, description, price, stock_quantity, wholesaler_id, is_active, created_at, updated_at';

const MAX_IMAGES = 5;

const COVER_IMAGE = `(
  SELECT pi.image_url FROM product_images pi
   WHERE pi.product_id = products.id
   ORDER BY pi.is_primary DESC, pi.sort_order, pi.id
   LIMIT 1
) AS image_url`;


const OWNER_NAME = `(
  SELECT u.name FROM users u WHERE u.id = products.wholesaler_id
) AS wholesaler_name`;

const isStaff = (user) => user.role === 'admin' || user.role === 'wholesaler';

const assertCanModify = async (productId, user) => {
  const { rows } = await pool.query(
    'SELECT wholesaler_id FROM products WHERE id = $1',
    [productId]
  );
  if (rows.length === 0) throw new AppError('Product not found', 404);

  if (user.role !== 'admin' && rows[0].wholesaler_id !== user.id) {
    throw new AppError('You can only modify your own products', 403);
  }
};

const list = async ({ user, page, limit, search, status, mine }) => {
  const conditions = [];
  const params = [];

  if (!isStaff(user)) conditions.push('is_active = true');

  if (isStaff(user) && status === 'active') conditions.push('is_active = true');
  if (isStaff(user) && status === 'inactive') conditions.push('is_active = false');

  if (isStaff(user) && mine) {
    params.push(user.id);
    conditions.push(`wholesaler_id = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(name ILIKE $${params.length} OR sku ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM products ${where}`,
    params
  );

  const offset = (page - 1) * limit;
  const dataParams = [...params, limit, offset];
  const { rows } = await pool.query(
    `SELECT ${COLUMNS}, ${COVER_IMAGE}, ${OWNER_NAME} FROM products ${where}
     ORDER BY id
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    products: rows,
    pagination: { page, limit, total: countResult.rows[0].total },
  };
};



const getById = async (id, user) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM products WHERE id = $1`,
    [id]
  );
  const product = rows[0];

  if (!product || (!product.is_active && !isStaff(user))) {
    throw new AppError('Product not found', 404);
  }

  const { rows: images } = await pool.query(
    `SELECT id, image_url, alt_text, is_primary, sort_order
       FROM product_images
      WHERE product_id = $1
      ORDER BY is_primary DESC, sort_order, id`,
    [id]
  );

  return { ...product, image_url: images[0]?.image_url ?? null, images };
};

const create = async (data, user) => {
  const { rows } = await pool.query(
    `INSERT INTO products (name, sku, description, price, stock_quantity, wholesaler_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNS}`,
    [data.name, data.sku, data.description || null, data.price, data.stockQuantity, user.id]
  );
  return rows[0];
};



const remove = async (id, user) => {
  await assertCanModify(id, user);
  await pool.query(
    'UPDATE products SET is_active = false, updated_at = NOW() WHERE id = $1',
    [id]
  );
};

const adjustStock = async (id, change, user) => {
  await assertCanModify(id, user);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `UPDATE products
          SET stock_quantity = stock_quantity + $1, updated_at = NOW()
        WHERE id = $2
        RETURNING ${COLUMNS}`,
      [change, id]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, change, reason, user_id)
       VALUES ($1, $2, 'manual_update', $3)`,
      [id, change, user.id]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23514') {
      throw new AppError('Stock cannot go below zero', 409);
    }
    throw err;
  } finally {
    client.release();
  }
};

const update = async (id, data, user) => {
  await assertCanModify(id, user);

  const { rows } = await pool.query(
    `UPDATE products
        SET name = $1, sku = $2, description = $3, price = $4, updated_at = NOW()
      WHERE id = $5
      RETURNING ${COLUMNS}`,
    [data.name, data.sku, data.description || null, data.price, id]
  );
  return rows[0];
};

const stockHistory = async (id, user, { page, limit }) => {
  await assertCanModify(id, user);

  const { rows } = await pool.query(
    `SELECT sm.id, sm.change, sm.reason, sm.user_id, u.name AS user_name, sm.created_at
       FROM stock_movements sm
       LEFT JOIN users u ON u.id = sm.user_id
      WHERE sm.product_id = $1
      ORDER BY sm.created_at DESC, sm.id DESC
      LIMIT $2 OFFSET $3`,
    [id, limit, (page - 1) * limit]
  );
  return { movements: rows, pagination: { page, limit } };
};

const addImage = async (productId, file, user) => {
  await assertCanModify(productId, user);

  const client = await pool.connect();
  let savedUrl;
  try {
    await client.query('BEGIN');

    await client.query('SELECT id FROM products WHERE id = $1 FOR UPDATE', [productId]);

    const { rows: count } = await client.query(
      'SELECT COUNT(*)::int AS n FROM product_images WHERE product_id = $1',
      [productId]
    );
    if (count[0].n >= MAX_IMAGES) {
      throw new AppError(`A product can have at most ${MAX_IMAGES} images`, 409);
    }

    savedUrl = await saveImage('products', file);

    const { rows } = await client.query(
      `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
       VALUES ($1, $2, $3, $4)
       RETURNING id, image_url, alt_text, is_primary, sort_order`,
      [productId, savedUrl, count[0].n === 0, count[0].n]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (savedUrl) await deleteImage(savedUrl);
    throw err;
  } finally {
    client.release();
  }
};

const setPrimaryImage = async (productId, imageId, user) => {
  await assertCanModify(productId, user);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM products WHERE id = $1 FOR UPDATE', [productId]);

    const { rows } = await client.query(
      'SELECT id FROM product_images WHERE id = $1 AND product_id = $2',
      [imageId, productId]
    );
    if (rows.length === 0) throw new AppError('Image not found', 404);

    await client.query(
      'UPDATE product_images SET is_primary = FALSE WHERE product_id = $1 AND is_primary',
      [productId]
    );
    await client.query('UPDATE product_images SET is_primary = TRUE WHERE id = $1', [imageId]);

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const removeImage = async (productId, imageId, user) => {
  await assertCanModify(productId, user);

  const client = await pool.connect();
  let removed;
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM products WHERE id = $1 FOR UPDATE', [productId]);

    const { rows } = await client.query(
      `DELETE FROM product_images
        WHERE id = $1 AND product_id = $2
        RETURNING image_url, is_primary`,
      [imageId, productId]
    );
    if (rows.length === 0) throw new AppError('Image not found', 404);
    removed = rows[0];

    if (removed.is_primary) {
      await client.query(
        `UPDATE product_images SET is_primary = TRUE
          WHERE id = (
            SELECT id FROM product_images
             WHERE product_id = $1
             ORDER BY sort_order, id LIMIT 1
          )`,
        [productId]
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  await deleteImage(removed.image_url);
};


const setActive = async (id, isActive) => {
  const { rows: found } = await pool.query(
    `SELECT p.id, u.status AS owner_status
       FROM products p
       LEFT JOIN users u ON u.id = p.wholesaler_id
      WHERE p.id = $1`,
    [id]
  );
  if (found.length === 0) throw new AppError('Product not found', 404);

  if (isActive && found[0].owner_status && found[0].owner_status !== 'active') {
    throw new AppError('Reactivate the wholesaler first', 409);
  }

  const { rows } = await pool.query(
    `UPDATE products SET is_active = $1, updated_at = NOW()
      WHERE id = $2 RETURNING ${COLUMNS}`,
    [isActive, id]
  );
  return rows[0];
};



module.exports = {
  list, getById, create, update, remove, adjustStock, stockHistory,
  addImage, setPrimaryImage, removeImage, setActive,
};