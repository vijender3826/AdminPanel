import { User } from "../modals/user.model";
/**
 * Instagram API with Instagram Login (OAuth) — a creator connects their own
 * Instagram professional (Business/Creator) account and grants permissions.
 * We then read their profile, media and insights with their own token.
 *
 * Docs: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login
 *
 * Flow:
 *   app  -> GET  /api/instagram/oauth/url        (auth)  -> Instagram authorize URL (state = signed userId)
 *   user -> instagram.com consent screen -> Allow
 *   IG   -> GET  /api/instagram/oauth/callback?code&state -> exchange code, long-lived token, save, redirect to app
 *   app  -> GET  /api/instagram/oauth/status     (auth)
 *   app  -> GET  /api/instagram/insights?days=7  (auth)
 */
import axios, { AxiosError } from "axios";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { config } from "../config/config";
import SocialAccount from "../modals/socialAccount.model";
import Influencer from "../modals/influencer.model";
import ApiError from "../utils/ApiError";

const IG_AUTHORIZE_URL = "https://www.instagram.com/oauth/authorize";
const IG_TOKEN_URL = "https://api.instagram.com/oauth/access_token";
const IG_GRAPH = "https://graph.instagram.com";

const STATE_PURPOSE = "ig_oauth";
const STATE_TTL = "15m";
const INSIGHTS_CACHE_MS = 15 * 60 * 1000;
const REFRESH_BEFORE_MS = 10 * 24 * 60 * 60 * 1000; // refresh long-lived token when < 10 days left
const MEDIA_LIMIT = 25;
const MEDIA_WITH_INSIGHTS = 12;

const graphUrl = (path: string) =>
  `${IG_GRAPH}/${config.instagram.graphVersion}/${path.replace(/^\//, "")}`;

/** GET on the Instagram Graph: versioned URL first, unversioned if Instagram rejects the request shape. */
const igGet = async (path: string, opts: { params: Record<string, any>; timeout?: number }) => {
  try {
    return await axios.get(graphUrl(path), opts);
  } catch (err: any) {
    const code = err?.response?.data?.error?.code;
    if (code === 190 || err?.response?.status === 401) throw err; // bad token: no point retrying
    return await axios.get(`${IG_GRAPH}/${path.replace(/^\//, "")}`, opts);
  }
};

// ---------------------------------------------------------------- token crypto
const tokenKey = (): Buffer => {
  const secret = config.instagram.appSecret;
  if (!secret) throw new ApiError(503, "Instagram login is not configured");
  return crypto.createHash("sha256").update(`ig-token:${secret}`).digest();
};

const encryptToken = (token: string): string => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", tokenKey(), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(".");
};

const decryptToken = (stored: string): string => {
  const [v, iv, tag, data] = stored.split(".");
  if (v !== "v1" || !iv || !tag || !data) throw new ApiError(401, "Instagram token unreadable, please reconnect");
  const decipher = crypto.createDecipheriv("aes-256-gcm", tokenKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
};

// ---------------------------------------------------------------- helpers
const graphErrorMessage = (err: unknown): string => {
  const e = err as AxiosError<any>;
  return (
    e?.response?.data?.error?.message ||
    e?.response?.data?.error_message ||
    e?.message ||
    "Instagram request failed"
  );
};

const isTokenError = (err: unknown): boolean => {
  const e = err as AxiosError<any>;
  const code = e?.response?.data?.error?.code;
  return code === 190 || e?.response?.status === 401;
};

const num = (v: unknown): number | null => (typeof v === "number" && isFinite(v) ? v : null);
const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export type InstagramProfile = {
  igUserId: string;
  /** App-scoped Instagram user id (`id` from /me, `user_id` from the token exchange). Meta's deauthorize /
   * data-deletion callbacks identify the user with this id. */
  scopedId?: string;
  username: string;
  name?: string;
  accountType?: string;
  profilePictureUrl?: string;
  biography?: string;
  followers?: number;
  follows?: number;
  mediaCount?: number;
};

export class InstagramOAuthService {
  static isConfigured(): boolean {
    const c = config.instagram;
    return Boolean(c.appId && c.appSecret && c.oauthRedirectUri);
  }

  static assertConfigured() {
    if (!this.isConfigured()) {
      throw new ApiError(
        503,
        "Instagram login is not configured on the server (INSTAGRAM_APP_ID / INSTAGRAM_APP_SECRET / INSTAGRAM_OAUTH_REDIRECT_URI)",
      );
    }
  }

  // ------------------------------------------------------------ authorize URL
  static buildAuthorizeUrl(userId: string): string {
    this.assertConfigured();
    const state = jwt.sign({ uid: userId, p: STATE_PURPOSE }, config.jwt.secret, { expiresIn: STATE_TTL });
    const params = new URLSearchParams({
      client_id: config.instagram.appId,
      redirect_uri: config.instagram.oauthRedirectUri,
      response_type: "code",
      scope: config.instagram.oauthScopes.join(","),
      state,
      // No force_reauth: if the browser is already logged in to Instagram, the user only taps "Allow".
    });
    return `${IG_AUTHORIZE_URL}?${params.toString()}`;
  }

  /** Adds safe debugging info to an error (token *type* only — never the token itself). */
  private static withDiagnostics(
    err: any,
    d: { shortToken: string; longToken: string; grantedScopes: string[] },
  ): ApiError {
    const kind = (t: string) => `${t.slice(0, 4)}… (len ${t.length})`;
    const e = err instanceof ApiError ? err : new ApiError(502, String(err?.message || err));
    (e as any).data = {
      ...((e as any).data || {}),
      shortTokenKind: kind(d.shortToken),
      longTokenKind: d.longToken === d.shortToken ? "same as short (exchange failed)" : kind(d.longToken),
      grantedScopes: d.grantedScopes,
      graphVersion: config.instagram.graphVersion,
    };
    return e;
  }

  static verifyState(state: string): string {
    try {
      const decoded = jwt.verify(state, config.jwt.secret) as any;
      if (decoded?.p !== STATE_PURPOSE || !decoded?.uid) throw new Error("bad state");
      return String(decoded.uid);
    } catch {
      throw new ApiError(400, "Instagram login link expired. Please try connecting again.");
    }
  }

  // ------------------------------------------------------------ callback
  static async handleCallback(code: string, state: string) {
    this.assertConfigured();
    const userId = this.verifyState(state);
    const cleanCode = code.replace(/#_$/, "");

    // 1) code -> short-lived token
    let shortToken: string;
    let tokenUserId: string | undefined;
    let grantedScopes: string[] = [];
    try {
      const body = new URLSearchParams({
        client_id: config.instagram.appId,
        client_secret: config.instagram.appSecret,
        grant_type: "authorization_code",
        redirect_uri: config.instagram.oauthRedirectUri,
        code: cleanCode,
      });
      const { data } = await axios.post(IG_TOKEN_URL, body.toString(), {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout: 15000,
      });
      const row = Array.isArray(data?.data) ? data.data[0] : data;
      shortToken = row?.access_token;
      tokenUserId = row?.user_id != null ? String(row.user_id) : undefined;
      const perms = row?.permissions;
      grantedScopes = Array.isArray(perms) ? perms : typeof perms === "string" ? perms.split(",") : [];
      if (!shortToken) throw new Error("No access_token in response");
    } catch (err) {
      throw new ApiError(400, `Instagram authorization failed: ${graphErrorMessage(err)}`);
    }

    // 2) short-lived -> long-lived (60 days)
    let longToken = shortToken;
    let expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    try {
      const { data } = await axios.get(`${IG_GRAPH}/access_token`, {
        params: { grant_type: "ig_exchange_token", client_secret: config.instagram.appSecret, access_token: shortToken },
        timeout: 15000,
      });
      if (data?.access_token) {
        longToken = data.access_token;
        expiresAt = new Date(Date.now() + (Number(data.expires_in) || 60 * 24 * 3600) * 1000);
      }
    } catch (err) {
      console.warn("Instagram long-lived token exchange failed, using short-lived token:", graphErrorMessage(err));
    }

    // 3) profile — with the long-lived token, and if that fails, with the original short-lived one.
    let profile: InstagramProfile;
    try {
      profile = await this.fetchProfile(longToken, tokenUserId);
    } catch (errLong: any) {
      if (longToken === shortToken) throw this.withDiagnostics(errLong, { shortToken, longToken, grantedScopes });
      try {
        profile = await this.fetchProfile(shortToken, tokenUserId);
        longToken = shortToken; // long-lived one is unusable; keep the working token
        expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      } catch {
        throw this.withDiagnostics(errLong, { shortToken, longToken, grantedScopes });
      }
    }

    // 4) one Instagram account can be linked to only one CollabSkool user
    const takenBy = await SocialAccount.findOne({
      platform: "instagram",
      "meta.igUserId": profile.igUserId,
      "meta.oauth": true,
      userId: { $ne: new mongoose.Types.ObjectId(userId) },
    }).lean();
    if (takenBy) {
      // A link left behind by a deleted user must not block the account forever.
      const ownerExists = await User.exists({ _id: takenBy.userId });
      if (!ownerExists) {
        await SocialAccount.deleteOne({ _id: takenBy._id });
      } else {
        throw new ApiError(409, `@${profile.username} is already connected to another CollabSkool account.`);
      }
    }

    await this.saveConnection(userId, profile, longToken, expiresAt, grantedScopes);
    return { userId, profile, scopes: grantedScopes };
  }

  /**
   * Reads the connected account. Instagram's Graph API is picky about node/version/fields per token type,
   * so try a few equivalent requests and use the first that works; if all fail, the error lists every attempt.
   */
  static async fetchProfile(token: string, tokenUserId?: string): Promise<InstagramProfile> {
    const FULL = "user_id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count";
    const BASIC = "user_id,username";
    const attempts: Array<{ label: string; url: string; fields: string }> = [
      { label: `${config.instagram.graphVersion}/me`, url: graphUrl("me"), fields: FULL },
      { label: "me (unversioned)", url: `${IG_GRAPH}/me`, fields: FULL },
      ...(tokenUserId
        ? [
            { label: `${config.instagram.graphVersion}/{user_id}`, url: graphUrl(tokenUserId), fields: FULL },
            { label: "{user_id} (unversioned)", url: `${IG_GRAPH}/${tokenUserId}`, fields: FULL },
          ]
        : []),
      { label: "me basic", url: `${IG_GRAPH}/me`, fields: BASIC },
    ];

    const failures: string[] = [];
    let tokenRejected = false;
    for (const a of attempts) {
      try {
        const { data } = await axios.get(a.url, { params: { fields: a.fields, access_token: token }, timeout: 15000 });
        if (!data?.username && !data?.user_id && !data?.id) throw new Error("empty profile");
        // The basic variant has no counts: try to top them up, but don't fail the connection over it.
        if (a.fields === BASIC) {
          try {
            const more = await axios.get(`${IG_GRAPH}/me`, {
              params: { fields: "followers_count,follows_count,media_count,profile_picture_url,name,account_type", access_token: token },
              timeout: 15000,
            });
            Object.assign(data, more.data || {});
          } catch {
            /* optional */
          }
        }
        if (failures.length) console.warn("Instagram profile: succeeded via", a.label, "after", failures);
        return {
          igUserId: String(data.user_id || data.id || tokenUserId),
          scopedId: data.id ? String(data.id) : tokenUserId,
          username: data.username,
          name: data.name,
          accountType: data.account_type,
          profilePictureUrl: data.profile_picture_url,
          biography: data.biography,
          followers: num(data.followers_count) ?? undefined,
          follows: num(data.follows_count) ?? undefined,
          mediaCount: num(data.media_count) ?? undefined,
        };
      } catch (err) {
        if (isTokenError(err)) tokenRejected = true;
        failures.push(`${a.label}: ${graphErrorMessage(err)}`);
      }
    }
    console.warn("Instagram profile: all attempts failed", failures);
    // graph.instagram.com answers "Unsupported request" when the account may not use this app:
    // the Meta app is in Development mode and this Instagram account is not an accepted Instagram Tester,
    // or the app is Live without Advanced Access for instagram_business_basic.
    const notAllowed = failures.length > 0 && failures.every((f) => /unsupported (get )?request/i.test(f));
    const message = notAllowed
      ? "This Instagram account is not allowed to use the CollabSkool app yet. While the Meta app is in Development mode, " +
        "the account must be added as an Instagram Tester and the invite accepted (Instagram > Settings > Website permissions > Apps and websites > Tester invites)."
      : `Could not read Instagram profile: ${failures[0] ?? "unknown error"}`;
    throw new ApiError(tokenRejected ? 401 : notAllowed ? 403 : 502, message, { attempts: failures });
  }

  private static async saveConnection(
    userId: string,
    profile: InstagramProfile,
    token: string,
    expiresAt: Date,
    scopes: string[],
  ) {
    const now = new Date();
    await SocialAccount.findOneAndUpdate(
      { userId, platform: "instagram" },
      {
        $set: {
          username: profile.username,
          followers: profile.followers,
          accessToken: encryptToken(token),
          expiresAt,
          meta: {
            oauth: true,
            igUserId: profile.igUserId,
            igScopedId: profile.scopedId,
            name: profile.name,
            accountType: profile.accountType,
            profilePictureUrl: profile.profilePictureUrl,
            biography: profile.biography,
            follows: profile.follows,
            mediaCount: profile.mediaCount,
            scopes,
            connectedAt: now,
            profileFetchedAt: now,
            insightsCache: {},
          },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    // Keep the influencer profile (shown to brands) in sync. Connecting via OAuth proves ownership.
    await Influencer.updateOne(
      { userId },
      {
        $set: {
          "platforms.instagram.handle": profile.username,
          "platforms.instagram.username": profile.username,
          "platforms.instagram.fullName": profile.name,
          "platforms.instagram.profileBio": profile.biography,
          "platforms.instagram.followers": profile.followers ?? 0,
          "platforms.instagram.following": profile.follows ?? 0,
          "platforms.instagram.posts": profile.mediaCount ?? 0,
          "platforms.instagram.profilePic": profile.profilePictureUrl,
          "platforms.instagram.source": "api",
          "platforms.instagram.lastFetchedAt": now,
          "platforms.instagram.verificationStatus": "verified",
          "platforms.instagram.isInstagramVerified": true,
          "platforms.instagram.instagramVerifiedAt": now,
        },
      },
    );
  }

  // ------------------------------------------------------------ status / disconnect
  private static async getAccount(userId: string) {
    return SocialAccount.findOne({ userId, platform: "instagram", "meta.oauth": true });
  }

  static async getStatus(userId: string) {
    const acc = await this.getAccount(userId);
    if (!acc) return { connected: false, enabled: this.isConfigured() };
    const m: any = acc.meta || {};
    return {
      connected: true,
      enabled: this.isConfigured(),
      username: acc.username,
      name: m.name,
      profilePictureUrl: m.profilePictureUrl,
      accountType: m.accountType,
      followers: acc.followers ?? null,
      follows: m.follows ?? null,
      mediaCount: m.mediaCount ?? null,
      scopes: m.scopes || [],
      hasInsightsPermission: (m.scopes || []).includes("instagram_business_manage_insights"),
      connectedAt: m.connectedAt,
      tokenExpiresAt: acc.expiresAt,
      tokenExpired: acc.expiresAt ? acc.expiresAt.getTime() < Date.now() : false,
    };
  }

  static async disconnect(userId: string) {
    await SocialAccount.deleteOne({ userId, platform: "instagram", "meta.oauth": true });
    await Influencer.updateOne(
      { userId },
      {
        $set: {
          "platforms.instagram.isInstagramVerified": false,
          "platforms.instagram.verificationStatus": "unverified",
        },
      },
    );
  }

  // ------------------------------------------------------------ Meta callbacks (deauthorize / data deletion)
  /**
   * Verifies a Meta `signed_request` (base64url(signature).base64url(payload), HMAC-SHA256 with the
   * Instagram app secret) and returns its payload. Throws 400 when it is missing, malformed or forged.
   */
  static parseSignedRequest(signedRequest: unknown): { user_id: string; [k: string]: any } {
    this.assertConfigured();
    if (typeof signedRequest !== "string" || !signedRequest.includes(".")) {
      throw new ApiError(400, "Missing signed_request");
    }
    const [encodedSig, encodedPayload] = signedRequest.split(".", 2);
    const fromB64Url = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
    const sig = fromB64Url(encodedSig);
    const expected = crypto.createHmac("sha256", config.instagram.appSecret).update(encodedPayload).digest();
    if (sig.length !== expected.length || !crypto.timingSafeEqual(sig, expected)) {
      throw new ApiError(400, "Invalid signed_request signature");
    }
    let payload: any;
    try {
      payload = JSON.parse(fromB64Url(encodedPayload).toString("utf8"));
    } catch {
      throw new ApiError(400, "Invalid signed_request payload");
    }
    if (payload?.algorithm && String(payload.algorithm).toUpperCase() !== "HMAC-SHA256") {
      throw new ApiError(400, "Unsupported signed_request algorithm");
    }
    if (payload?.user_id == null) throw new ApiError(400, "signed_request has no user_id");
    return { ...payload, user_id: String(payload.user_id) };
  }

  /** Every OAuth-linked account that belongs to this Instagram user (matched on either id we store). */
  private static async findByInstagramId(igId: string) {
    return SocialAccount.find({
      platform: "instagram",
      "meta.oauth": true,
      $or: [{ "meta.igUserId": igId }, { "meta.igScopedId": igId }],
    });
  }

  /** User removed CollabSkool from Instagram > Apps and websites: drop the token and the verified link. */
  static async handleDeauthorize(signedRequest: unknown) {
    const { user_id } = this.parseSignedRequest(signedRequest);
    const accounts = await this.findByInstagramId(user_id);
    for (const acc of accounts) await this.disconnect(String(acc.userId));
    console.log(`Instagram deauthorize: ig user ${user_id}, ${accounts.length} linked account(s) disconnected`);
    return { removed: accounts.length };
  }

  /**
   * User asked Meta to delete the data CollabSkool got from Instagram: delete the token and every
   * Instagram-sourced field on the influencer profile, and keep a record the user can check.
   */
  static async handleDataDeletion(signedRequest: unknown) {
    const { user_id } = this.parseSignedRequest(signedRequest);
    const accounts = await this.findByInstagramId(user_id);
    for (const acc of accounts) {
      await SocialAccount.deleteOne({ _id: acc._id });
      await Influencer.updateOne(
        { userId: acc.userId },
        {
          $set: {
            "platforms.instagram.isInstagramVerified": false,
            "platforms.instagram.verificationStatus": "unverified",
          },
          $unset: {
            "platforms.instagram.fullName": "",
            "platforms.instagram.profileBio": "",
            "platforms.instagram.profilePic": "",
            "platforms.instagram.followers": "",
            "platforms.instagram.following": "",
            "platforms.instagram.posts": "",
            "platforms.instagram.recentMedia": "",
            "platforms.instagram.recentMediaFetchedAt": "",
            "platforms.instagram.lastFetchedAt": "",
          },
        },
      );
    }
    const confirmationCode = crypto.randomBytes(9).toString("base64url");
    await mongoose.connection.collection("instagram_data_deletions").insertOne({
      confirmationCode,
      igUserId: user_id,
      accountsDeleted: accounts.length,
      status: "completed",
      createdAt: new Date(),
    });
    console.log(`Instagram data deletion: ig user ${user_id}, ${accounts.length} account(s), code ${confirmationCode}`);
    const base = String(config.baseUrl || "").replace(/\/$/, "");
    return {
      url: `${base}/api/instagram/data-deletion/status?code=${encodeURIComponent(confirmationCode)}`,
      confirmation_code: confirmationCode,
    };
  }

  static async getDataDeletionStatus(code: string) {
    if (!code) return null;
    return mongoose.connection.collection("instagram_data_deletions").findOne(
      { confirmationCode: code },
      { projection: { _id: 0, confirmationCode: 1, status: 1, createdAt: 1 } },
    );
  }

  /** Returns a usable token, refreshing the 60-day token when it is close to expiry. */
  private static async getToken(acc: any): Promise<string> {
    if (!acc?.accessToken) throw new ApiError(401, "Instagram not connected");
    let token = decryptToken(acc.accessToken);
    const exp: Date | undefined = acc.expiresAt;
    if (exp && exp.getTime() < Date.now()) {
      throw new ApiError(401, "Instagram connection expired. Please reconnect Instagram.");
    }
    if (exp && exp.getTime() - Date.now() < REFRESH_BEFORE_MS) {
      try {
        const { data } = await axios.get(`${IG_GRAPH}/refresh_access_token`, {
          params: { grant_type: "ig_refresh_token", access_token: token },
          timeout: 15000,
        });
        if (data?.access_token) {
          token = data.access_token;
          acc.accessToken = encryptToken(token);
          acc.expiresAt = new Date(Date.now() + (Number(data.expires_in) || 60 * 24 * 3600) * 1000);
          await acc.save();
        }
      } catch (err) {
        console.warn("Instagram token refresh failed:", graphErrorMessage(err));
      }
    }
    return token;
  }

  // ------------------------------------------------------------ insights
  static async getInsights(userId: string, daysInput: number, forceRefresh = false) {
    const days = [7, 14, 30].includes(daysInput) ? daysInput : 7;
    const acc: any = await this.getAccount(userId);
    if (!acc) throw new ApiError(404, "Instagram not connected");

    const cache = acc.meta?.insightsCache?.[String(days)];
    if (!forceRefresh && cache?.fetchedAt && Date.now() - new Date(cache.fetchedAt).getTime() < INSIGHTS_CACHE_MS) {
      return { ...cache.data, cached: true };
    }

    const token = await this.getToken(acc);
    let profile: InstagramProfile;
    try {
      profile = await this.fetchProfile(token);
    } catch (err: any) {
      if (err?.statusCode === 401) {
        throw new ApiError(401, "Instagram permission was removed or expired. Please reconnect Instagram.");
      }
      throw err;
    }
    const igId = profile.igUserId;

    const until = Math.floor(Date.now() / 1000);
    const since = until - days * 24 * 3600;
    const errors: string[] = [];

    const totalValue = async (metric: string, extra: Record<string, string> = {}) => {
      try {
        const { data } = await igGet(`${igId}/insights`, {
          params: { metric, period: "day", metric_type: "total_value", since, until, access_token: token, ...extra },
          timeout: 15000,
        });
        return data?.data?.[0]?.total_value ?? null;
      } catch (err) {
        errors.push(`${metric}: ${graphErrorMessage(err)}`);
        return null;
      }
    };

    const metricNames = [
      "reach",
      "views",
      "accounts_engaged",
      "total_interactions",
      "likes",
      "comments",
      "shares",
      "saves",
      "profile_views",
    ] as const;
    const [values, followsTv, media] = await Promise.all([
      Promise.all(metricNames.map((m) => totalValue(m))),
      totalValue("follows_and_unfollows", { breakdown: "follow_type" }),
      this.fetchMediaWithInsights(igId, token, errors),
    ]);

    const account: Record<string, number | null> = {};
    metricNames.forEach((m, i) => (account[m] = num(values[i]?.value)));

    // follower growth = follows - unfollows in the period
    let followerGrowth: number | null = null;
    const results: any[] = followsTv?.breakdowns?.[0]?.results || [];
    if (results.length) {
      const pick = (k: string) => num(results.find((r) => r?.dimension_values?.[0] === k)?.value) ?? 0;
      followerGrowth = pick("FOLLOWER") - pick("NON_FOLLOWER");
    }

    // "My Influence" summary from recent posts
    const followers = profile.followers ?? 0;
    const engagements = media.map((m) => (m.likeCount ?? 0) + (m.commentsCount ?? 0));
    const avgEngagement = avg(engagements);
    const reels = media.filter((m) => m.productType === "REELS" || m.mediaType === "VIDEO");
    const reelReach = reels.map((m) => m.insights.reach).filter((v): v is number => v !== null);
    const reelViews = reels.map((m) => m.insights.views).filter((v): v is number => v !== null);
    const reelLikes = reels.map((m) => m.likeCount ?? 0);

    const influence = {
      followers,
      engagementRate: followers > 0 && avgEngagement !== null ? round((avgEngagement / followers) * 100) : null,
      avgLikes: avgEngagement !== null ? round(avg(media.map((m) => m.likeCount ?? 0)) ?? 0, 0) : null,
      avgComments: media.length ? round(avg(media.map((m) => m.commentsCount ?? 0)) ?? 0, 0) : null,
      avgReelReach: reelReach.length ? round(avg(reelReach)!, 0) : null,
      avgReelViews: reelViews.length ? round(avg(reelViews)!, 0) : null,
      avgReelLikes: reelLikes.length ? round(avg(reelLikes)!, 0) : null,
      postsAnalyzed: media.length,
      reelsAnalyzed: reels.length,
    };

    const result = {
      days,
      fetchedAt: new Date(),
      profile: {
        username: profile.username,
        name: profile.name,
        profilePictureUrl: profile.profilePictureUrl,
        biography: profile.biography,
        accountType: profile.accountType,
        followers: profile.followers ?? null,
        follows: profile.follows ?? null,
        mediaCount: profile.mediaCount ?? null,
      },
      account: { ...account, followerGrowth },
      influence,
      media,
      // Partial failures (e.g. missing insights permission, <100 followers) — shown as "—" in the app.
      warnings: errors.slice(0, 10),
    };

    // persist profile + cache, and keep influencer engagement in sync
    acc.username = profile.username;
    acc.followers = profile.followers;
    acc.engagementRate = influence.engagementRate ?? undefined;
    acc.meta = {
      ...(acc.meta || {}),
      name: profile.name,
      profilePictureUrl: profile.profilePictureUrl,
      follows: profile.follows,
      mediaCount: profile.mediaCount,
      profileFetchedAt: new Date(),
      insightsCache: { ...(acc.meta?.insightsCache || {}), [String(days)]: { fetchedAt: new Date(), data: result } },
    };
    acc.markModified("meta");
    await acc.save();

    await Influencer.updateOne(
      { userId },
      {
        $set: {
          "platforms.instagram.followers": profile.followers ?? 0,
          "platforms.instagram.following": profile.follows ?? 0,
          "platforms.instagram.posts": profile.mediaCount ?? 0,
          "platforms.instagram.profilePic": profile.profilePictureUrl,
          "platforms.instagram.lastFetchedAt": new Date(),
          "platforms.instagram.recentMedia": media.slice(0, 12).map((m) => ({
            id: m.id,
            mediaType: m.mediaType,
            mediaUrl: m.mediaUrl,
            thumbnailUrl: m.thumbnailUrl,
            permalink: m.permalink,
            caption: m.caption,
            likeCount: m.likeCount,
            commentsCount: m.commentsCount,
            timestamp: m.timestamp ? new Date(m.timestamp) : undefined,
          })),
          "platforms.instagram.recentMediaFetchedAt": new Date(),
        },
      },
    );

    return { ...result, cached: false };
  }

  private static async fetchMediaWithInsights(igId: string, token: string, errors: string[]) {
    let items: any[] = [];
    try {
      const { data } = await igGet(`${igId}/media`, {
        params: {
          fields:
            "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count",
          limit: MEDIA_LIMIT,
          access_token: token,
        },
        timeout: 20000,
      });
      items = data?.data || [];
    } catch (err) {
      errors.push(`media: ${graphErrorMessage(err)}`);
      return [];
    }

    const mediaInsights = async (id: string) => {
      const out: Record<string, number | null> = { reach: null, views: null, saved: null, shares: null, total_interactions: null };
      for (const metrics of ["reach,views,saved,shares,total_interactions", "reach,saved,shares", "reach"]) {
        try {
          const { data } = await igGet(`${id}/insights`, {
            params: { metric: metrics, access_token: token },
            timeout: 15000,
          });
          for (const row of data?.data || []) {
            out[row.name] = num(row?.values?.[0]?.value ?? row?.total_value?.value);
          }
          return out;
        } catch {
          /* try a smaller metric set (older posts / media types support fewer metrics) */
        }
      }
      return out;
    };

    const insights = await Promise.all(
      items.map((m, i) => (i < MEDIA_WITH_INSIGHTS ? mediaInsights(m.id) : Promise.resolve(null))),
    );

    return items.map((m, i) => {
      const ins = insights[i];
      return {
        id: String(m.id),
        caption: m.caption ?? null,
        mediaType: m.media_type ?? null,
        productType: m.media_product_type ?? null,
        mediaUrl: m.media_url ?? null,
        thumbnailUrl: m.thumbnail_url ?? (m.media_type === "IMAGE" ? m.media_url : null) ?? null,
        permalink: m.permalink ?? null,
        timestamp: m.timestamp ?? null,
        likeCount: num(m.like_count),
        commentsCount: num(m.comments_count),
        insights: {
          reach: ins?.reach ?? null,
          views: ins?.views ?? null,
          saved: ins?.saved ?? null,
          shares: ins?.shares ?? null,
          totalInteractions: ins?.total_interactions ?? null,
        },
      };
    });
  }
}
