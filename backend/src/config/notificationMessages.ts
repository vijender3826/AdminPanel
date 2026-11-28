type TemplateContext = Record<string, string | number | Date>;

interface NotificationTemplate {
  title: string;
  link?: string;
  message: string;
}

interface DualNotificationTemplate {
  sender: (ctx?: TemplateContext) => NotificationTemplate;
  receiver: (ctx?: TemplateContext) => NotificationTemplate;
}

export const NotificationMessages: Record<string, DualNotificationTemplate> = {
  /** ---------------- Listings ---------------- */
  listing_created: {
    sender: (ctx) => ({
      title: `You created a new listing: ${ctx?.title || "Untitled"}`,
      message: `Your listing "${
        ctx?.title || "Untitled"
      }" has been successfully created.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `New Listing Posted`,
      message: `${ctx?.userName || "Someone"} has posted a new listing "${
        ctx?.title || "Untitled"
      }".`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  listing_updated: {
    sender: (ctx) => ({
      title: `You updated the listing: ${ctx?.title}`,
      message: `Your listing "${ctx?.title}" has been updated successfully.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Listing Updated`,
      message: `${ctx?.userName || "Seller"} has updated the listing "${
        ctx?.title
      }".`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  listing_expired: {
    sender: (ctx) => ({
      title: `Your listing expired: ${ctx?.title}`,
      message: `Your listing "${ctx?.title}" has expired and is no longer active.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Listing Expired`,
      message: `The listing "${ctx?.title}" by ${ctx?.userName} has expired.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  listing_bookmarked: {
    sender: (ctx) => ({
      title: `${ctx?.userName} bookmarked your listing`,
      message: `${ctx?.userName} has bookmarked your listing "${ctx?.title}".`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `You bookmarked a listing`,
      message: `You bookmarked "${ctx?.title}" by ${ctx?.ownerName}.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  listing_commented: {
    sender: (ctx) => ({
      title: `New comment on your listing: ${ctx?.title}`,
      message: `${ctx?.userName} commented on your listing "${ctx?.title}": "${ctx?.comment}"`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `You commented on a listing`,
      message: `You commented on "${ctx?.title}" by ${ctx?.ownerName}: "${ctx?.comment}"`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  listing_liked: {
    sender: (ctx) => ({
      title: `${ctx?.userName} liked your listing`,
      message: `${ctx?.userName} liked your listing "${ctx?.title}".`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `You liked a listing`,
      message: `You liked "${ctx?.title}" by ${ctx?.ownerName}.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  /** ---------------- Offers / Negotiation ---------------- */
  offer_made: {
    sender: (ctx) => ({
      title: `Offer made on your listing: ${ctx?.title}`,
      message: `${ctx?.userName} made an offer of ₹${ctx?.offerAmount} on "${ctx?.title}".`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `You made an offer`,
      message: `You made an offer of ₹${ctx?.offerAmount} on "${ctx?.title}" by ${ctx?.ownerName}.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  offer_accepted: {
    sender: (ctx) => ({
      title: `Offer accepted`,
      message: `You accepted the offer of ₹${ctx?.offerAmount} from ${ctx?.userName} on "${ctx?.title}".`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Your offer was accepted`,
      message: `Your offer of ₹${ctx?.offerAmount} on "${ctx?.title}" was accepted by ${ctx?.ownerName}.`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
  },

  offer_rejected: {
    sender: (ctx) => ({
      title: `Offer rejected`,
      message: `You rejected the offer of ₹${ctx?.offerAmount} from ${ctx?.userName}.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Your offer was rejected`,
      message: `Your offer of ₹${ctx?.offerAmount} on "${ctx?.title}" was rejected by ${ctx?.ownerName}.`,
      link: ctx?.listingId ? `/listings/${ctx.listingId}` : undefined,
    }),
  },

  counter_offer: {
    sender: (ctx) => ({
      title: `Counter-offer sent`,
      message: `You sent a counter-offer of ₹${ctx?.counterAmount} to ${ctx?.userName}.`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `New counter-offer received`,
      message: `${ctx?.ownerName} sent a counter-offer of ₹${ctx?.counterAmount} on "${ctx?.title}".`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
  },

  /** ---------------- Trades / Orders ---------------- */
  trade_initiated: {
    sender: (ctx) => ({
      title: `Trade initiated`,
      message: `You initiated a trade with ${ctx?.userName} for "${ctx?.title}".`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Trade request received`,
      message: `${ctx?.ownerName} initiated a trade request with you for "${ctx?.title}".`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
  },

  trade_completed: {
    sender: (ctx) => ({
      title: `Trade completed successfully`,
      message: `You completed the trade for "${ctx?.title}" with ${ctx?.userName}.`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Trade completed`,
      message: `The trade for "${ctx?.title}" with ${ctx?.ownerName} is completed successfully.`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
  },

  trade_cancelled: {
    sender: (ctx) => ({
      title: `Trade cancelled`,
      message: `You cancelled the trade for "${ctx?.title}" with ${ctx?.userName}.`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Trade cancelled`,
      message: `${ctx?.ownerName} cancelled the trade for "${ctx?.title}".`,
      link: ctx?.tradeId ? `/trades/${ctx.tradeId}` : undefined,
    }),
  },

  order_placed: {
    sender: (ctx) => ({
      title: `Order placed`,
      message: `You placed an order for "${ctx?.title}" with ${ctx?.userName}.`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Your item has been ordered`,
      message: `${ctx?.ownerName} placed an order for your listing "${ctx?.title}".`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
  },

  order_shipped: {
    sender: (ctx) => ({
      title: `Order shipped`,
      message: `You shipped the order for "${ctx?.title}" to ${ctx?.userName}.`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Your order has been shipped`,
      message: `The order for "${ctx?.title}" has been shipped by ${ctx?.ownerName}.`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
  },

  order_delivered: {
    sender: (ctx) => ({
      title: `Order delivered`,
      message: `You delivered the order for "${ctx?.title}" to ${ctx?.userName}.`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Your order has been delivered`,
      message: `Your order for "${ctx?.title}" has been delivered by ${ctx?.ownerName}.`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
  },

  order_cancelled: {
    sender: (ctx) => ({
      title: `Order cancelled`,
      message: `You cancelled the order for "${ctx?.title}".`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Order cancelled`,
      message: `The order for "${ctx?.title}" has been cancelled by ${ctx?.ownerName}.`,
      link: ctx?.orderId ? `/orders/${ctx.orderId}` : undefined,
    }),
  },

  /** ---------------- Messaging / Profile Views ---------------- */
  message_received: {
    sender: (ctx) => ({
      title: `Message sent to ${ctx?.userName}`,
      message: `You sent a message: "${ctx?.message}"`,
      link: ctx?.chatId ? `/messages/${ctx.chatId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `New message from ${ctx?.senderName}`,
      message: `"${ctx?.message}"`,
      link: ctx?.chatId ? `/messages/${ctx.chatId}` : undefined,
    }),
  },

  profile_viewed: {
    sender: (ctx) => ({
      title: `You viewed ${ctx?.userName}'s profile`,
      message: `You viewed the profile of ${ctx?.userName}.`,
      link: ctx?.profileId ? `/profile/${ctx.profileId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Your profile was viewed`,
      message: `${ctx?.viewerName} viewed your profile.`,
      link: ctx?.profileId ? `/profile/${ctx.profileId}` : undefined,
    }),
  },

  follow_request: {
    sender: (ctx) => ({
      title: `Follow request sent`,
      message: `You sent a follow request to ${ctx?.userName}.`,
      link: ctx?.profileId ? `/profile/${ctx.profileId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `New follow request`,
      message: `${ctx?.followerName} wants to follow you.`,
      link: ctx?.profileId ? `/profile/${ctx.profileId}` : undefined,
    }),
  },

  follow_approved: {
    sender: (ctx) => ({
      title: `Follow request approved`,
      message: `You approved ${ctx?.userName}'s follow request.`,
      link: ctx?.profileId ? `/profile/${ctx.profileId}` : undefined,
    }),
    receiver: (ctx) => ({
      title: `Follow request approved`,
      message: `${ctx?.ownerName} approved your follow request.`,
      link: ctx?.profileId ? `/profile/${ctx.profileId}` : undefined,
    }),
  },

  account_created: {
    sender: () => ({
      title: "Welcome to CollabSkool",
      message:
        "Your account has been created successfully. Complete your profile to start collaborations.",
    }),
    receiver: () => ({
      title: "Welcome to CollabSkool",
      message:
        "Your account has been created successfully. Complete your profile to start collaborations.",
    }),
  },
};
