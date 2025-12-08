import { endAuction, getLastBidTime, getAuctionById } from "./auction.service.js";

const timers = new Map();

export async function scheduleAutoEnd(io, auction_id, lastBidTime, allowImmediateEnd = true) {
  if (!lastBidTime) {
    clearTimer(auction_id);
    return;
  }

  const lastBidMs = new Date(lastBidTime).getTime();
  const elapsed = Date.now() - lastBidMs;
  const remaining = Math.max(0, 15000 - elapsed);

  clearTimer(auction_id);

  if (remaining === 0) {
    if (allowImmediateEnd) {
      await endAuctionSafe(io, auction_id);
    }
    return;
  }

  const handle = setTimeout(() => {
    endAuctionSafe(io, auction_id);
  }, remaining);

  timers.set(auction_id, handle);
}

export function clearTimer(auction_id) {
  const handle = timers.get(auction_id);
  if (handle) clearTimeout(handle);
  timers.delete(auction_id);
}

export async function hydrateTimerFromDb(io, auction_id) {
  const lastBidTime = await getLastBidTime(auction_id);
  await scheduleAutoEnd(io, auction_id, lastBidTime, false);
}

async function endAuctionSafe(io, auction_id) {
  try {
    await endAuction(auction_id);

    io.to(`auction_${auction_id}`).emit("auction_ended", { auction_id });

    await fetch(`http://nimonspedia-nginx/api/auctions/${auction_id}/auto-order`, {
      method: "POST"
    });

  } catch (err) {
    console.error(`Failed to end auction ${auction_id}:`, err);
  } finally {
    clearTimer(auction_id);
  }
}

