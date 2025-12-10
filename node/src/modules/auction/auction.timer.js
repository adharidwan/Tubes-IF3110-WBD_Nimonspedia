import { endAuction, getLastBidTime, getAuctionById, getAuctionParticipants } from "./auction.service.js";
import { sendNotificationToMany, sendNotificationToUser } from "../push/push.service.js";

const timers = new Map();
const endingSoonTimers = new Map();
const endingWarned = new Set();
const lastBidTracker = new Map();

export async function scheduleAutoEnd(io, auction_id, lastBidTime, allowImmediateEnd = true) {
  if (!lastBidTime) {
    clearTimer(auction_id);
    clearEndingSoonTimer(auction_id);
    return;
  }

  const lastBidMs = new Date(lastBidTime).getTime();
  const previousBidMs = lastBidTracker.get(auction_id);

  // If nothing changed and timer already set, skip re-scheduling to avoid duplicate warnings
  if (previousBidMs === lastBidMs && timers.has(auction_id)) {
    return;
  }

  lastBidTracker.set(auction_id, lastBidMs);
  const elapsed = Date.now() - lastBidMs;
  const remaining = Math.max(0, 15000 - elapsed);

  clearTimer(auction_id);
  clearEndingSoonTimer(auction_id);
  endingWarned.delete(auction_id);

  if (remaining === 0) {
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
  const lastBidTime = await getLastBidTime(auction_id);
  await scheduleAutoEnd(io, auction_id, lastBidTime, true);
}

async function endAuctionSafe(io, auction_id) {
  try {
    await endAuction(auction_id);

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

    await fetch(`http://nimonspedia-nginx/api/auctions/${auction_id}/auto-order`, {
      method: "POST",
    });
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
