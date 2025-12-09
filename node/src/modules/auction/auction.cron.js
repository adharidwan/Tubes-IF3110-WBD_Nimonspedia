import db from "../../utils/db.js";
import { hydrateTimerFromDb } from "./auction.timer.js"

export function startAuctionCron(io) {
  console.log("[AUCTION CRON] started");

  setInterval(async () => {
    try {
      // Ambil semua auction aktif
      const res = await db.query(`
        SELECT auction_id 
        FROM auctions 
        WHERE status = 'active'
      `);

      for (let row of res.rows) {
        await hydrateTimerFromDb(io, row.auction_id);
      }

    } catch (err) {
      console.error("[AUCTION CRON ERROR]", err);
    }
  }, 2500); // tiap 2.5 detik
}

