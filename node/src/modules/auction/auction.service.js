import db from '../../utils/db.js';

export default {
  async getAuction(id) {
    const q = await db.query(
      'SELECT * FROM auctions WHERE auction_id = $1',
      [id]
    );
    return q.rows[0];
  },

  async getTopBid(auction_id) {
    const q = await db.query(
      'SELECT * FROM auction_bids WHERE auction_id = $1 ORDER BY bid_amount DESC LIMIT 1',
      [auction_id]
    );
    return q.rows[0];
  },

  async insertBid(auction_id, user_id, bid_amount) {
    await db.query(
      'INSERT INTO auction_bids (auction_id, bidder_id, bid_amount) VALUES ($1, $2, $3)',
      [auction_id, user_id, bid_amount]
    );
  },

  async updateAuctionPrice(auction_id, bid_amount, user_id) {
    await db.query(
      'UPDATE auctions SET current_price = $1, winner_id = $2, updated_at = NOW() WHERE auction_id = $3',
      [bid_amount, user_id, auction_id]
    );
  },

  async endAuction(auction_id) {
    await db.query(
      'UPDATE auctions SET status = $1, end_time = NOW(), updated_at=NOW() WHERE auction_id = $2',
      ['ended', auction_id]
    );
  }
};

