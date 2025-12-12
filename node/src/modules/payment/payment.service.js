import { invoiceApi } from "../../utils/xendit.js";
import db from "../../utils/db.js";

async function createTopUpInvoice(userId, amount) {
  const { rows } = await db.query("SELECT email, name FROM users WHERE user_id = $1", [userId]);

  if (rows.length === 0) {
    throw new Error("User not found");
  }

  const user = rows[0];
  const externalId = `topup_${userId}_${Date.now()}`;

  // Validate Xendit API key before making request
  if (
    !process.env.XENDIT_SECRET_KEY ||
    process.env.XENDIT_SECRET_KEY === "your_xendit_developemnt_key" ||
    process.env.XENDIT_SECRET_KEY === "your_xendit_api_key"
  ) {
    throw new Error(
      "Xendit API key tidak dikonfigurasi. Silakan set XENDIT_SECRET_KEY di file .env dengan API key yang valid dari Xendit."
    );
  }

  let invoice;
  try {
    invoice = await invoiceApi.createInvoice({
      data: {
        externalId: externalId,
        amount: amount,
        payerEmail: user.email,
        description: `Top-up balance for ${user.name}`,
        currency: "IDR",
        reminderTime: 1,
        successRedirectUrl: `${process.env.FRONTEND_URL}/buyer/home`,
        failureRedirectUrl: `${process.env.FRONTEND_URL}/buyer/home`,
        items: [
          {
            name: "Balance Top-Up",
            quantity: 1,
            price: amount,
            category: "Top-Up",
          },
        ],
        customer: {
          given_names: user.name,
          email: user.email,
        },
      },
    });
  } catch (error) {
    // Handle Xendit API errors with more specific messages
    if (error.statusCode === 401 || error.message?.includes("Unauthorized")) {
      throw new Error(
        "Xendit API key tidak valid. Silakan periksa XENDIT_SECRET_KEY di file .env dan pastikan menggunakan API key yang benar dari Xendit dashboard."
      );
    }
    if (error.statusCode === 403 || error.errorCode === "REQUEST_FORBIDDEN_ERROR") {
      throw new Error(
        "API key tidak memiliki permission untuk mengakses Invoice API. Silakan cek di Xendit Dashboard > Settings > API Keys dan pastikan API key memiliki permission untuk 'Invoice' API."
      );
    }
    if (error.statusCode === 400) {
      throw new Error(`Xendit API error: ${error.message || "Invalid request"}`);
    }
    // Re-throw other errors with original message
    throw new Error(error.errorMessage || error.message || "Gagal membuat invoice pembayaran");
  }

  await db.query(
    `INSERT INTO payment_transactions 
    (user_id, external_id, invoice_id, amount, status, created_at)
    VALUES ($1, $2, $3, $4, 'PENDING', NOW())`,
    [userId, externalId, invoice.id, amount]
  );

  const invoiceUrl = invoice.invoiceUrl || invoice.invoice_url;
  const expiryDate = invoice.expiryDate || invoice.expiry_date;

  return {
    invoiceId: invoice.id,
    invoiceUrl,
    expiryDate: expiryDate instanceof Date ? expiryDate.toISOString() : expiryDate,
    amount: invoice.amount,
  };
}

async function getInvoiceStatus(invoiceId, userId) {
  const { rows } = await db.query("SELECT * FROM payment_transactions WHERE invoice_id = $1 AND user_id = $2", [
    invoiceId,
    userId,
  ]);

  if (rows.length === 0) {
    return null;
  }

  const invoice = await invoiceApi.getInvoiceById({
    invoiceId: invoiceId,
  });

  return {
    status: invoice.status,
    amount: invoice.amount,
    paidAmount: invoice.paidAmount ?? invoice.paid_amount,
    paymentMethod: invoice.paymentMethod ?? invoice.payment_method,
    paidAt: invoice.paidAt ?? invoice.paid_at,
    expiryDate:
      (invoice.expiryDate ?? invoice.expiry_date) instanceof Date
        ? (invoice.expiryDate ?? invoice.expiry_date).toISOString()
        : invoice.expiryDate ?? invoice.expiry_date,
  };
}

async function getTransactionHistory(userId, { page, limit, status }) {
  const offset = (page - 1) * limit;

  let query = `
    SELECT transaction_id, external_id, invoice_id, amount, 
           status, payment_method, paid_at, created_at
    FROM payment_transactions
    WHERE user_id = $1
  `;
  const params = [userId];

  if (status) {
    query += ` AND status = $${params.length + 1}`;
    params.push(status);
  }

  query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
  params.push(limit, offset);

  const { rows } = await db.query(query, params);

  let countQuery = "SELECT COUNT(*)::int as total FROM payment_transactions WHERE user_id = $1";
  const countParams = [userId];

  if (status) {
    countQuery += " AND status = $2";
    countParams.push(status);
  }

  const { rows: countRows } = await db.query(countQuery, countParams);
  const total = countRows[0]?.total || 0;

  return {
    transactions: rows,
    total,
    totalPages: Math.ceil(total / limit),
    page,
    pageSize: limit,
  };
}

async function handleXenditWebhook(payload) {
  const { rows } = await db.query("SELECT * FROM payment_transactions WHERE invoice_id = $1", [payload.id]);

  if (rows.length === 0) {
    console.error("Transaction not found:", payload.id);
    throw new Error("Transaction not found");
  }

  const transaction = rows[0];

  if (transaction.status === "PAID") {
    console.log("Transaction already processed:", payload.id);
    return;
  }

  if (payload.status === "PAID" || payload.status === "SETTLED") {
    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const { rows: updateRows } = await client.query(
        `UPDATE payment_transactions 
        SET status = 'PAID', 
            payment_method = $1, 
            paid_at = NOW(),
            updated_at = NOW()
        WHERE invoice_id = $2 AND status = 'PENDING'
        RETURNING transaction_id`,
        [payload.payment_method, payload.id]
      );

      if (updateRows.length === 0) {
        throw new Error("Transaction already processed or not found");
      }

      await client.query("UPDATE users SET balance = balance + $1, updated_at = NOW() WHERE user_id = $2", [
        transaction.amount,
        transaction.user_id,
      ]);

      await client.query("COMMIT");

      console.log("Balance updated successfully:", {
        userId: transaction.user_id,
        amount: transaction.amount,
        invoiceId: payload.id,
      });

      await sendTopUpNotification(transaction.user_id, transaction.amount);
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("Database transaction error:", error);
      throw error;
    } finally {
      client.release();
    }
  } else if (payload.status === "EXPIRED") {
    await db.query(
      `UPDATE payment_transactions 
      SET status = 'EXPIRED', updated_at = NOW()
      WHERE invoice_id = $1`,
      [payload.id]
    );
    console.log("Transaction expired:", payload.id);
  } else if (payload.status === "FAILED") {
    await db.query(
      `UPDATE payment_transactions 
      SET status = 'FAILED', updated_at = NOW()
      WHERE invoice_id = $1`,
      [payload.id]
    );
    console.log("Transaction failed:", payload.id);
  }
}

async function sendTopUpNotification(userId, amount) {
  try {
    console.log(`Push notification sent to user ${userId} for amount ${amount}`);
  } catch (error) {
    console.error("Failed to send push notification:", error);
  }
}

export default {
  createTopUpInvoice,
  getInvoiceStatus,
  getTransactionHistory,
  handleXenditWebhook,
};
