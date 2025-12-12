import { endAuction, getLastBidTime, getAuctionById, getAuctionParticipants } from "./auction.service.js";
import { sendNotificationToMany, sendNotificationToUser } from "../push/push.service.js";

const timers = new Map();
const endingSoonTimers = new Map();
const endingWarned = new Set();
const lastBidTracker = new Map();

export async function scheduleAutoEnd(io, auction_id, lastBidTime, endTime, allowImmediateEnd = true) {
  const deadlines = [];

  if (endTime) {
    deadlines.push(new Date(endTime).getTime());
  }

  let lastBidMs;
  if (lastBidTime) {
    lastBidMs = new Date(lastBidTime).getTime();
    deadlines.push(lastBidMs + 15000);

    const previousBidMs = lastBidTracker.get(auction_id);
    // If nothing changed and no endTime update, skip re-scheduling to avoid duplicate warnings
    if (previousBidMs === lastBidMs && timers.has(auction_id) && !endTime) {
      return;
    }
    lastBidTracker.set(auction_id, lastBidMs);
  }

  if (deadlines.length === 0) {
    console.log("[timer] auction", auction_id, "no deadlines, clearing timer");
    clearTimer(auction_id);
    clearEndingSoonTimer(auction_id);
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
  clearEndingSoonTimer(auction_id);
  endingWarned.delete(auction_id);

  if (remaining === 0) {
    console.log("[timer] auction", auction_id, "remaining=0, will end?", allowImmediateEnd);
    if (allowImmediateEnd) {
      await endAuctionSafe(io, auction_id);
    }
    return;
  }

  // Notify bidders when the auction is about to end (<5s)
  const warningDelay = Math.max(0, remaining - 5000);
  if (warningDelay === 0) {
    if (!endingWarned.has(auction_id)) {
      await sendEndingSoon(io, auction_id);
      endingWarned.add(auction_id);
    }
  } else {
    const warnHandle = setTimeout(() => sendEndingSoon(io, auction_id), warningDelay);
    endingSoonTimers.set(auction_id, warnHandle);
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
  endingWarned.delete(auction_id);
  lastBidTracker.delete(auction_id);
}

function clearEndingSoonTimer(auction_id) {
  const handle = endingSoonTimers.get(auction_id);
  if (handle) clearTimeout(handle);
  endingSoonTimers.delete(auction_id);
}

export async function hydrateTimerFromDb(io, auction_id) {
  const [lastBidTime, auction] = await Promise.all([getLastBidTime(auction_id), getAuctionById(auction_id)]);
  await scheduleAutoEnd(io, auction_id, lastBidTime, auction?.end_time, true);
}

async function endAuctionSafe(io, auction_id) {
  try {
    console.log("[timer] endAuctionSafe called for", auction_id);
    await endAuction(auction_id);

    console.log("[timer] emitting auction_ended for", auction_id);
    io.to(`auction_${auction_id}`).emit("auction_ended", { auction_id });

    const auction = await getAuctionById(auction_id);
    if (auction?.winner_id) {
      await sendNotificationToUser(
        auction.winner_id,
        {
          title: "Selamat! Kamu menang lelang",
          body: `${auction.product_name || "Produk"} berhasil kamu menangkan`,
          url: `/auction/${auction_id}`,
          tag: `auction-${auction_id}-win`,
          data: { type: "auction", status: "win", auction_id },
        },
        "auction"
      );
    }

    try {
      const response = await fetch(`http://nimonspedia-nginx/api/auctions/${auction_id}/auto-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();
      if (result.success) {
        console.log(`[timer] Auto-order created successfully for auction ${auction_id}, order_id: ${result.order_id}`);
      } else {
        console.error(`[timer] Auto-order failed for auction ${auction_id}:`, result.message || result.reason);
      }
    } catch (fetchErr) {
      console.error(`[timer] Failed to call auto-order endpoint for auction ${auction_id}:`, fetchErr.message);
    }
  } catch (err) {
    console.error(`Failed to end auction ${auction_id}:`, err);
  } finally {
    clearTimer(auction_id);
    clearEndingSoonTimer(auction_id);
  }
}

async function sendEndingSoon(io, auction_id) {
  try {
    const [auction, participants] = await Promise.all([getAuctionById(auction_id), getAuctionParticipants(auction_id)]);

    if (!participants.length) return;

    endingWarned.add(auction_id);

    await sendNotificationToMany(
      participants,
      {
        title: `Auction ${auction?.product_name || auction_id} hampir berakhir`,
        body: "Kurang dari 5 detik, ajukan bid sekarang!",
        url: `/auction/${auction_id}`,
        tag: `auction-${auction_id}-ending`,
        data: { type: "auction", status: "ending", auction_id },
      },
      "auction"
    );
  } catch (err) {
    console.error("[AUCTION] Ending soon notification failed:", err);
  }
}
