import db from "../../utils/db.js";
import { hydrateTimerFromDb } from "./auction.timer.js";

export function startAuctionCron(io) {
  setInterval(async () => {
    const lock = await db.query("SELECT pg_try_advisory_lock(777001) AS locked");
    if (!lock.rows?.[0]?.locked) return;

    try {
      const newlyActive = await db.query(`
        WITH active_sellers AS (
          SELECT DISTINCT s.user_id AS seller_id
          FROM auctions a
          JOIN products p ON p.product_id = a.product_id
          JOIN stores  s ON s.store_id  = p.store_id
          WHERE a.status = 'active'
        ),
        due AS (
          SELECT a.auction_id, s.user_id AS seller_id, a.start_time
          FROM auctions a
          JOIN products p ON p.product_id = a.product_id
          JOIN stores  s ON s.store_id  = p.store_id
          WHERE a.status = 'scheduled'
            AND a.start_time <= NOW()
        ),
        pick AS (
          SELECT DISTINCT ON (d.seller_id) d.auction_id
          FROM due d
          LEFT JOIN active_sellers act ON act.seller_id = d.seller_id
          WHERE act.seller_id IS NULL
          ORDER BY d.seller_id, d.start_time ASC, d.auction_id ASC
        )
        UPDATE auctions a
        SET status = 'active'
        FROM pick
        WHERE a.auction_id = pick.auction_id
        RETURNING a.auction_id
      `);

      for (const row of newlyActive.rows) {
        const id = row.auction_id;
        io.to(`auction_${id}`).emit("auction_activated", { auction_id: id, status: "active" });
        io.emit("auction_status_changed", { auction_id: id, status: "active" });
        await hydrateTimerFromDb(io, id);
      }
    } finally {
      await db.query("SELECT pg_advisory_unlock(777001)");
    }
  }, 2000);
}
