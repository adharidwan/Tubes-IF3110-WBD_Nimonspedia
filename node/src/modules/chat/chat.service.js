import db from "../../utils/db.js";

async function createRoomIfNotExists(storeId, buyerId) {
  await db.query(
    `INSERT INTO chat_rooms (store_id, buyer_id, last_message_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (store_id, buyer_id) DO NOTHING`,
    [storeId, buyerId]
  );
}

async function getRoomsForBuyer({ buyerId, search, page, pageSize }) {
  const offset = (page - 1) * pageSize;
  const searchTerm = search ? `%${search.toLowerCase()}%` : null;

  const { rows } = await db.query(
    `
    SELECT
      cr.store_id,
      cr.buyer_id,
      cr.last_message_at,
      s.store_name,
      s.store_logo_path,
      (
        SELECT content FROM chat_messages m
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_message,
      (
        SELECT message_type FROM chat_messages m
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_message_type,
      (
        SELECT p.product_name FROM chat_messages m
        LEFT JOIN products p ON p.product_id = m.product_id
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_product_name,
      (
        SELECT created_at FROM chat_messages m
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_message_time,
      (
        SELECT COUNT(*) FROM chat_messages m
        WHERE m.store_id = cr.store_id
          AND m.buyer_id = cr.buyer_id
          AND m.is_read = FALSE
          AND m.sender_id != $1
      )::int AS unread_count
    FROM chat_rooms cr
    JOIN stores s ON s.store_id = cr.store_id
    WHERE cr.buyer_id = $1
      AND (
        $2::text IS NULL
        OR LOWER(s.store_name) LIKE $2
      )
    ORDER BY cr.last_message_at DESC NULLS LAST, cr.created_at DESC
    LIMIT $3 OFFSET $4
    `,
    [buyerId, searchTerm, pageSize, offset]
  );

  return rows.map((r) => ({
    store_id: r.store_id,
    buyer_id: r.buyer_id,
    store_name: r.store_name,
    store_logo_path: r.store_logo_path,
    last_message: r.last_message,
    last_message_type: r.last_message_type,
    last_product_name: r.last_product_name,
    last_message_at: r.last_message_time || r.last_message_at || null,
    unread_count: r.unread_count || 0,
  }));
}

async function getRoomsForSeller({ storeId, search, page, pageSize, sellerUserId }) {
  const offset = (page - 1) * pageSize;
  const searchTerm = search ? `%${search.toLowerCase()}%` : null;

  const { rows } = await db.query(
    `
    SELECT
      cr.store_id,
      cr.buyer_id,
      cr.last_message_at,
      u.name AS buyer_name,
      u.email AS buyer_email,
      (
        SELECT content FROM chat_messages m
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_message,
      (
        SELECT message_type FROM chat_messages m
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_message_type,
      (
        SELECT p.product_name FROM chat_messages m
        LEFT JOIN products p ON p.product_id = m.product_id
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_product_name,
      (
        SELECT created_at FROM chat_messages m
        WHERE m.store_id = cr.store_id AND m.buyer_id = cr.buyer_id
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_message_time,
      (
        SELECT COUNT(*) FROM chat_messages m
        WHERE m.store_id = cr.store_id
          AND m.buyer_id = cr.buyer_id
          AND m.is_read = FALSE
          AND m.sender_id != $5
      )::int AS unread_count
    FROM chat_rooms cr
    JOIN users u ON u.user_id = cr.buyer_id
    WHERE cr.store_id = $1
      AND (
        $2::text IS NULL
        OR LOWER(u.name) LIKE $2
        OR LOWER(u.email) LIKE $2
      )
    ORDER BY cr.last_message_at DESC NULLS LAST, cr.created_at DESC
    LIMIT $3 OFFSET $4
    `,
    [storeId, searchTerm, pageSize, offset, sellerUserId]
  );

  return rows.map((r) => ({
    store_id: r.store_id,
    buyer_id: r.buyer_id,
    buyer_name: r.buyer_name,
    buyer_email: r.buyer_email,
    last_message: r.last_message,
    last_message_type: r.last_message_type,
    last_product_name: r.last_product_name,
    last_message_at: r.last_message_time || r.last_message_at || null,
    unread_count: r.unread_count || 0,
  }));
}

async function getMessages({ storeId, buyerId, before, limit = 50 }) {
  const params = [storeId, buyerId];
  let whereBefore = "";
  if (before) {
    params.push(before);
    whereBefore = `AND m.created_at < $${params.length}`;
  }

  // Push limit as a parameterized value to avoid SQL injection
  params.push(limit);
  const limitPlaceholder = `$${params.length}`;

  const { rows } = await db.query(
    `
    SELECT
      m.message_id,
      m.store_id,
      m.buyer_id,
      m.sender_id,
      m.message_type,
      m.content,
      m.product_id,
      m.is_read,
      m.created_at,
      p.product_name,
      p.main_image_path AS product_image,
      p.price AS product_price
    FROM chat_messages m
    LEFT JOIN products p ON p.product_id = m.product_id
    WHERE m.store_id = $1 AND m.buyer_id = $2
      ${whereBefore}
    ORDER BY m.created_at DESC
    LIMIT ${limitPlaceholder}
    `,
    params
  );

  return rows;
}

async function addMessage({ storeId, buyerId, senderId, messageType, content, productId }) {
  const { rows } = await db.query(
    `
    INSERT INTO chat_messages
      (store_id, buyer_id, sender_id, message_type, content, product_id)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING message_id
    `,
    [storeId, buyerId, senderId, messageType, content, productId || null]
  );

  const insertedId = rows[0].message_id;

  const detail = await db.query(
    `
    SELECT
      m.message_id,
      m.store_id,
      m.buyer_id,
      m.sender_id,
      m.message_type,
      m.content,
      m.product_id,
      m.is_read,
      m.created_at,
      p.product_name,
      p.main_image_path AS product_image,
      p.price AS product_price
    FROM chat_messages m
    LEFT JOIN products p ON p.product_id = m.product_id
    WHERE m.message_id = $1
    `,
    [insertedId]
  );

  await db.query(
    `
    UPDATE chat_rooms
    SET last_message_at = NOW(), updated_at = NOW()
    WHERE store_id = $1 AND buyer_id = $2
    `,
    [storeId, buyerId]
  );

  return detail.rows[0];
}

async function markAsRead({ storeId, buyerId, readerId }) {
  await db.query(
    `
    UPDATE chat_messages
    SET is_read = TRUE
    WHERE store_id = $1 AND buyer_id = $2
      AND sender_id != $3
      AND is_read = FALSE
    `,
    [storeId, buyerId, readerId]
  );
}

async function getAvailableStores({ search, limit = 30 }) {
  const searchTerm = search ? `%${search.toLowerCase()}%` : null;
  const { rows } = await db.query(
    `
    SELECT store_id, store_name, store_logo_path
    FROM stores
    WHERE ($1::text IS NULL OR LOWER(store_name) LIKE $1)
    ORDER BY store_name ASC
    LIMIT $2
    `,
    [searchTerm, limit]
  );
  return rows;
}

async function getOrCreateRoom({ storeId, buyerId }) {
  await createRoomIfNotExists(storeId, buyerId);
  const { rows } = await db.query(
    `
    SELECT cr.store_id, cr.buyer_id, cr.created_at, cr.last_message_at,
           s.store_name, s.store_logo_path
    FROM chat_rooms cr
    JOIN stores s ON s.store_id = cr.store_id
    WHERE cr.store_id = $1 AND cr.buyer_id = $2
    `,
    [storeId, buyerId]
  );
  return rows[0];
}

async function getStoreOwner(storeId) {
  const { rows } = await db.query(
    `
    SELECT s.user_id, u.name
    FROM stores s
    JOIN users u ON u.user_id = s.user_id
    WHERE s.store_id = $1
    LIMIT 1
    `,
    [storeId]
  );
  return rows[0] || null;
}

async function getUserBasic(userId) {
  const { rows } = await db.query(
    `
    SELECT user_id, name, role, email
    FROM users
    WHERE user_id = $1
    LIMIT 1
    `,
    [userId]
  );
  return rows[0] || null;
}

export default {
  createRoomIfNotExists,
  getRoomsForBuyer,
  getRoomsForSeller,
  getMessages,
  addMessage,
  markAsRead,
  getAvailableStores,
  getOrCreateRoom,
  getStoreOwner,
  getUserBasic,
};
