import db from "../../utils/db.js";
import { hydrateTimerFromDb } from "./auction.timer.js";

export function startAuctionCron(io) {
  setInterval(async () => {
    const newlyActive = await db.query(`
      UPDATE auctions
      SET status = 'active'
      WHERE status = 'scheduled'
      AND start_time <= NOW()
      RETURNING auction_id
    `);
    
    for (let row of newlyActive.rows) {
      const id = row.auction_id;
      io.to(`auction_${id}`).emit("auction_activated", { auction_id: id, status: 'active' });
      io.emit("auction_status_changed", { auction_id: id, status: 'active' });
      await hydrateTimerFromDb(io, id);
    }
    
    const res = await db.query(`
      SELECT auction_id
      FROM auctions
      WHERE status = 'active'
    `);
    
    for (let row of res.rows) {
      await hydrateTimerFromDb(io, row.auction_id);
    }
  }, 2000);
}
