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
    console.log("[timer] auction", auction_id, "no deadlines, clearing timer");
    clearTimer(auction_id);
    return;
  }

  const now = Date.now();
  const targetTs = Math.min(...deadlines);
  const remaining = Math.max(0, targetTs - now);

  console.log("[timer] auction", auction_id, {
    now,
    targetTs,
    remaining,
    lastBidTime,
    endTime,
    allowImmediateEnd,
  });

  clearTimer(auction_id);

  if (remaining === 0) {
    console.log("[timer] auction", auction_id, "remaining=0, will end?", allowImmediateEnd);
    if (allowImmediateEnd) {
      await endAuctionSafe(io, auction_id);
    }
    return;
  }

  const handle = setTimeout(() => {
    console.log("[timer] auction", auction_id, "timeout fired, ending");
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
  await scheduleAutoEnd(io, auction_id, lastBidTime, auction?.end_time, true);
}

async function endAuctionSafe(io, auction_id) {
  try {
    console.log("[timer] endAuctionSafe called for", auction_id);
    await endAuction(auction_id);

    console.log("[timer] emitting auction_ended for", auction_id);
    io.to(`auction_${auction_id}`).emit("auction_ended", { auction_id });

    await fetch(`http://nimonspedia-nginx:80/api/auctions/${auction_id}/auto-order`, {
      method: "POST",
    });

  } catch (err) {
    console.error(`Failed to end auction ${auction_id}:`, err);
  } finally {
    clearTimer(auction_id);
  }
}

