import { endAuction, getLastBidTime } from './auction.service.js';

// Keep timers per auction id in-memory on the socket server.
const timers = new Map();

/**
 * Schedule auto end for an auction based on the latest bid time.
 * If no lastBidTime is provided, no timer will be set (waiting for first bid).
 * allowImmediateEnd=false is useful when hydrating old auctions so they don't end instantly.
 */
export async function scheduleAutoEnd(io, auction_id, lastBidTime, allowImmediateEnd = true) {
  if (!lastBidTime) {
    clearTimer(auction_id);
    return;
  }

  const lastBidMs =
    typeof lastBidTime === 'string'
      ? new Date(lastBidTime).getTime()
      : Number(lastBidTime);

  const elapsed = Date.now() - lastBidMs;
  const remaining = Math.max(0, 15000 - elapsed);

  clearTimer(auction_id);

  if (remaining === 0) {
    if (allowImmediateEnd) {
      await endAuctionSafe(io, auction_id);
    } else {
      // Do nothing for old bids; wait for a fresh bid to start the 15s window again.
      clearTimer(auction_id);
    }
    return;
  }

  const handle = setTimeout(() => endAuctionSafe(io, auction_id), remaining);
  timers.set(auction_id, handle);
}

export function clearTimer(auction_id) {
  const handle = timers.get(auction_id);
  if (handle) {
    clearTimeout(handle);
    timers.delete(auction_id);
  }
}

export async function hydrateTimerFromDb(io, auction_id) {
  const lastBidTime = await getLastBidTime(auction_id);
  // When reloading server, don't immediately end auctions with old bids; start timer on next bid.
  await scheduleAutoEnd(io, auction_id, lastBidTime, false);
}

async function endAuctionSafe(io, auction_id) {
  try {
    await endAuction(auction_id);
    io.to(`auction_${auction_id}`).emit('auction_ended', { auction_id });
  } catch (err) {
    console.error(`Failed to end auction ${auction_id}:`, err);
  } finally {
    clearTimer(auction_id);
  }
}

