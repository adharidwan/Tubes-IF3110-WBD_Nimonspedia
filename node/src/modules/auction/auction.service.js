import db from "../../utils/db.js";

export async function getAuctionById(auctionId) {
  const result = await db.query(
    `SELECT a.*, 
            p.product_name, 
            p.main_image_path as product_image, 
            s.store_name
     FROM auctions a
     JOIN products p ON a.product_id = p.product_id
     JOIN stores s ON p.store_id = s.store_id
     WHERE a.auction_id = $1`,
    [auctionId]
  );

  return result.rows[0];
}

export async function getLastBidTime(auctionId) {
  const res = await db.query("SELECT bid_time FROM auction_bids WHERE auction_id = $1 ORDER BY bid_time DESC LIMIT 1", [
    auctionId,
  ]);
  return res.rows[0]?.bid_time ?? null;
}

export async function endAuction(auctionId) {
  await db.query("UPDATE auctions SET status = $1, end_time = CURRENT_TIMESTAMP WHERE auction_id = $2 AND status != $1", [
    "ended",
    auctionId,
  ]);
}

export async function placeBidService({ auction_id, bidder_id, bid_amount }) {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const auctionResult = await client.query("SELECT * FROM auctions WHERE auction_id = $1 AND status = $2 FOR UPDATE", [
      auction_id,
      "active",
    ]);

    if (auctionResult.rows.length === 0) {
      throw new Error("Auction not found or not active");
    }

    const auction = auctionResult.rows[0];
    const minBid = auction.current_price + auction.min_increment;

    if (bid_amount < minBid) {
      throw new Error(`Minimum bid is ${minBid}`);
    }

    const userResult = await client.query("SELECT balance FROM users WHERE user_id = $1 FOR UPDATE", [bidder_id]);

    if (userResult.rows.length === 0 || userResult.rows[0].balance < bid_amount) {
      throw new Error("Insufficient balance");
    }

    await client.query("UPDATE users SET balance = balance - $1 WHERE user_id = $2", [bid_amount, bidder_id]);

    const prevBidderResult = await client.query(
      "SELECT bidder_id, bid_amount FROM auction_bids WHERE auction_id = $1 ORDER BY bid_time DESC LIMIT 1",
      [auction_id]
    );
    const prevBidder = prevBidderResult.rows[0] || null;

    if (prevBidder) {
      await client.query("UPDATE users SET balance = balance + $1 WHERE user_id = $2", [
        prevBidder.bid_amount,
        prevBidder.bidder_id,
      ]);
    }

    const bidResult = await client.query(
      "INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time) VALUES ($1, $2, $3, CURRENT_TIMESTAMP) RETURNING *",
      [auction_id, bidder_id, bid_amount]
    );

    await client.query("UPDATE auctions SET current_price = $1, winner_id = $2 WHERE auction_id = $3", [
      bid_amount,
      bidder_id,
      auction_id,
    ]);

    await client.query("COMMIT");

    return {
      success: true,
      bid: bidResult.rows[0],
      outbidUserId: prevBidder?.bidder_id || null,
      prevBidAmount: prevBidder?.bid_amount || null,
      auctionSnapshot: auction,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error in placeBidService:", error);
    return {
      success: false,
      message: error.message,
    };
  } finally {
    client.release();
  }
}

export async function getAuctionParticipants(auctionId) {
  const res = await db.query(
    `
    SELECT DISTINCT bidder_id
    FROM auction_bids
    WHERE auction_id = $1
    `,
    [auctionId]
  );
  return res.rows.map((r) => r.bidder_id).filter(Boolean);
}
