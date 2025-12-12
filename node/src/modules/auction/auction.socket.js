import { getAuctionById, placeBidService } from "./auction.service.js";
import { ensureFeatureEnabled } from "../../utils/featureFlags.js";
import { hydrateTimerFromDb, scheduleAutoEnd, clearTimer } from "./auction.timer.js";
import { sendNotificationToUser } from "../push/push.service.js";

export default function auctionHandlers(io, socket) {
  const userId = socket.userId;
  const userRole = socket.userRole;

  console.log(`User ${userId} (${userRole}) connected to auction socket`);

  async function guardAuction() {
    try {
      const result = await ensureFeatureEnabled(userId, "auction_enabled", "Auction");
      if (!result.ok) {
        socket.emit("auction_error", {
          message: result.body.message,
          reason: result.body.reason,
          source: result.body.source,
        });
        return false;
      }
      return true;
    } catch (error) {
      console.error("Auction flag check failed:", error);
      socket.emit("auction_error", { message: "Auction sedang dinonaktifkan" });
      return false;
    }
  }

  socket.on("join_auction", async ({ auction_id }) => {
    try {
      if (!(await guardAuction())) return;
      const roomName = `auction_${auction_id}`;
      socket.join(roomName);

      console.log(`User ${userId} joined auction room: ${roomName}`);

      const auction = await getAuctionById(auction_id);
      socket.emit("auction_state", auction);

      // Re-hydrate the 15s auto-end timer based on latest bid in DB
      if (auction?.status === "active") {
        await hydrateTimerFromDb(io, auction_id);
      } else {
        clearTimer(auction_id);
      }
    } catch (error) {
      console.error("Error joining auction:", error);
      socket.emit("error", { message: "Failed to join auction" });
    }
  });

  socket.on("leave_auction", ({ auction_id }) => {
    const roomName = `auction_${auction_id}`;
    socket.leave(roomName);
    console.log(`User ${userId} left auction room: ${roomName}`);
  });

  socket.on("place_bid", async ({ auction_id, amount }) => {
    try {
      if (!(await guardAuction())) return;
      
      if (userRole !== "BUYER") {
        socket.emit("bid_error", { message: "Only buyers can place bids" });
        return;
      }

      const result = await placeBidService({
        auction_id,
        bidder_id: userId,
        bid_amount: amount,
      });

      if (result.success) {
        io.to(`auction_${auction_id}`).emit("new_bid", {
          bid_id: result.bid.bid_id,
          auction_id,
          bidder_id: userId,
          bid_amount: amount,
          bid_time: new Date().toISOString(),
        });

        // Reset the timer based on latest bid/end time
        const auction = await getAuctionById(auction_id);
        await scheduleAutoEnd(io, auction_id, Date.now(), auction?.end_time);

        socket.emit("bid_success", { message: "Bid placed successfully" });

        // Notify previous highest bidder that they have been outbid
        try {
          if (result.outbidUserId && result.outbidUserId !== userId) {
            await sendNotificationToUser(
              result.outbidUserId,
              {
                title: "Kamu ke-outbid!",
                body: `Auction ${auction?.product_name || auction_id} kini di posisi Rp ${amount.toLocaleString("id-ID")}`,
                url: `/auction/${auction_id}`,
                tag: `auction-${auction_id}`,
                data: {
                  type: "auction",
                  auction_id,
                  status: "outbid",
                  price: amount,
                },
              },
              "auction"
            );
          }
        } catch (notifyErr) {
          console.error("[AUCTION] Failed to send outbid notification:", notifyErr);
        }
      } else {
        socket.emit("bid_error", { message: result.message });
      }
    } catch (error) {
      console.error("Error placing bid:", error);
      socket.emit("bid_error", { message: error.message || "Failed to place bid" });
    }
  });

  socket.on("auction_ended", async ({ auction_id }) => {
    try {
      const response = await fetch(`http://nimonspedia-nginx/api/auctions/${auction_id}/auto-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();
      if (result.success) {
        console.log(`[socket] Auto-order created successfully for auction ${auction_id}, order_id: ${result.order_id}`);
      } else {
        console.error(`[socket] Auto-order failed for auction ${auction_id}:`, result.message || result.reason);
      }
    } catch (err) {
      console.error(`[socket] Failed to call auto-order endpoint for auction ${auction_id}:`, err.message);
    }
  });

  socket.on("disconnect", (reason) => {
    console.log(`User ${userId} disconnected from auction socket. Reason: ${reason}`);
  });
}
