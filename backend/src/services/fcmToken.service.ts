import { User } from "../modals/user.model";

export interface RegisteredTokenResult {
  _id: string;
  fcmToken?: string;
  deviceTokens: string[];
}

const sanitizeToken = (token?: string): string => (token || "").trim();

export const registerUserFcmToken = async (
  userId: string,
  token?: string,
): Promise<RegisteredTokenResult | null> => {
  const normalizedToken = sanitizeToken(token);
  console.log("[FCM Service] registerUserFcmToken called", {
    userId,
    tokenLength: normalizedToken.length,
    timestamp: new Date().toISOString(),
  });

  if (!normalizedToken) {
    console.log("[FCM Service] Token is empty, returning null");
    return null;
  }

  try {
    // Ensure a single device token is attached to only one user at a time.
    console.log("[FCM Service] Removing token from other users");
    await User.updateMany(
      {
        _id: { $ne: userId },
        $or: [{ fcmToken: normalizedToken }, { deviceTokens: normalizedToken }],
      },
      {
        $unset: { fcmToken: "" },
        $pull: { deviceTokens: normalizedToken },
      },
    );

    console.log("[FCM Service] Updating user with new token", { userId });
    const updated = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          fcmToken: normalizedToken,
          lastActiveAt: new Date(),
        },
        $addToSet: { deviceTokens: normalizedToken },
      },
      { new: true },
    )
      .select("_id fcmToken deviceTokens")
      .lean();

    if (!updated) {
      console.log("[FCM Service] User not found during update", { userId });
      return null;
    }

    const result: RegisteredTokenResult = {
      _id: String(updated._id),
      fcmToken: updated.fcmToken,
      deviceTokens: Array.isArray(updated.deviceTokens) ? updated.deviceTokens : [],
    };

    console.log("[FCM Service] Token registered successfully", {
      userId,
      result: {
        _id: result._id,
        fcmToken: result.fcmToken ? "***" : "(empty)",
        deviceTokensCount: result.deviceTokens.length,
      },
      timestamp: new Date().toISOString(),
    });

    return result;
  } catch (error) {
    console.log("[FCM Service ERROR] Failed to register token", {
      userId,
      error: (error as Error).message,
      timestamp: new Date().toISOString(),
    });
    throw error;
  }
};

export const removeUserFcmToken = async (
  userId: string,
  token?: string,
): Promise<RegisteredTokenResult | null> => {
  const normalizedToken = sanitizeToken(token);

  const update =
    normalizedToken.length > 0
      ? {
          $unset: { fcmToken: "" },
          $pull: { deviceTokens: normalizedToken },
        }
      : {
          $unset: { fcmToken: "" },
          $set: { deviceTokens: [] as string[] },
        };

  const updated = await User.findByIdAndUpdate(userId, update, { new: true })
    .select("_id fcmToken deviceTokens")
    .lean();

  if (!updated) return null;

  return {
    _id: String(updated._id),
    fcmToken: updated.fcmToken,
    deviceTokens: Array.isArray(updated.deviceTokens) ? updated.deviceTokens : [],
  };
};

export const collectUserDeviceTokens = (user: any): string[] => {
  const tokens = new Set<string>();

  const directToken = sanitizeToken(user?.fcmToken);
  if (directToken) {
    tokens.add(directToken);
    console.log("[FCM Service] Added direct FCM token", {
      userId: user?._id,
      tokenLength: directToken.length,
    });
  }

  if (Array.isArray(user?.deviceTokens)) {
    let addedCount = 0;
    for (const token of user.deviceTokens) {
      const normalized = sanitizeToken(token);
      if (normalized) {
        tokens.add(normalized);
        addedCount++;
      }
    }
    console.log("[FCM Service] Added device tokens", {
      userId: user?._id,
      addedCount,
      totalTokens: user.deviceTokens.length,
    });
  }

  const result = Array.from(tokens);
  console.log("[FCM Service] Total tokens collected", {
    userId: user?._id,
    totalCount: result.length,
  });

  return result;
};

