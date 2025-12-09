import { endAuction, getLastBidTime, getAuctionById } from "./auction.service.js";

const timers = new Map();

export async function scheduleAutoEnd(io, auction_id, lastBidTime, endTime, allowImmediateEnd = true) {
  const deadlines = [];

  if (endTime) {
    deadlines.push(new Date(endTime).getTime());
  }

  if (lastBidTime) {
    deadlines.push(new Date(lastBidTime).getTime() + 15000);
  }

  if (deadlines.length === 0) {
    clearTimer(auction_id);
    return;
  }

  const now = Date.now();
  const targetTs = Math.min(...deadlines);
  const remaining = Math.max(0, targetTs - now);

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
  const [lastBidTime, auction] = await Promise.all([
    getLastBidTime(auction_id),
    getAuctionById(auction_id),
  ]);
  await scheduleAutoEnd(io, auction_id, lastBidTime, auction?.end_time, false);
}

async function endAuctionSafe(io, auction_id) {
  try {
    await endAuction(auction_id);

    io.to(`auction_${auction_id}`).emit("auction_ended", { auction_id });

    await fetch(`http://localhost:8080/api/auctions/${auction_id}/auto-order`, {
      method: "POST",
    });

  } catch (err) {
    console.error(`Failed to end auction ${auction_id}:`, err);
  } finally {
    clearTimer(auction_id);
  }
}

