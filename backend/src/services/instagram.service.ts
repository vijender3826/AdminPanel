import { User } from "../modals/user.model";
import crypto from "crypto";
import axios from "axios";
import puppeteer from "puppeteer";
import { config } from "../config/config";
import Influencer from "../modals/influencer.model";

interface InstagramUserData {
  username: string;
  fullName?: string;
  bio?: string;
  followers: number;
  following: number;
  posts: number;
  profilePic?: string;
  isPrivate: boolean;
  isVerified: boolean;
}

interface CacheEntry {
  data: InstagramUserData;
  timestamp: number;
}

/**
 * Instagram Service
 * Handles fetching Instagram user data using API + Puppeteer fallback
 * Implements caching, rate limiting, and error handling
 */
export class InstagramService {
  private static readonly CACHE_DURATION = 3600000; // 1 hour
  private static readonly RATE_LIMIT_DELAY = 500; // 500ms between requests
  private static readonly API_TIMEOUT = 10000; // 10 seconds
  private static readonly VERIFICATION_KEY_TTL = 10 * 60 * 1000; // 10 minutes
  private static readonly SENDER_USERNAME_CACHE_TTL = 3600000; // 1 hour

  private static cache = new Map<string, CacheEntry>();
  private static senderUsernameCache = new Map<string, { username: string; timestamp: number }>();
  private static lastRequestTime = 0;

  /**
   * Enforce rate limiting between requests
   */
  private static async enforceRateLimit(): Promise<void> {
    const timeSinceLastRequest = Date.now() - this.lastRequestTime;
    if (timeSinceLastRequest < this.RATE_LIMIT_DELAY) {
      await new Promise((resolve) =>
        setTimeout(resolve, this.RATE_LIMIT_DELAY - timeSinceLastRequest),
      );
    }
    this.lastRequestTime = Date.now();
  }

  /**
   * Check cache for existing data
   */
  private static getCachedData(username: string): InstagramUserData | null {
    const cacheKey = username.toLowerCase();
    const entry = this.cache.get(cacheKey);

    if (entry && Date.now() - entry.timestamp < this.CACHE_DURATION) {
      return entry.data;
    }

    // Remove expired cache
    if (entry) {
      this.cache.delete(cacheKey);
    }

    return null;
  }

  /**
   * Store data in cache
   */
  private static setCachedData(username: string, data: InstagramUserData) {
    const cacheKey = username.toLowerCase();
    this.cache.set(cacheKey, { data, timestamp: Date.now() });
  }

  private static normalizeUsername(username: string) {
    return username.trim().replace(/^@/, "").toLowerCase();
  }

  private static generateVerificationKey() {
    return `VERIFY-${crypto.randomBytes(3).toString("hex")}`;
  }

  private static normalizeSenderId(senderId: string) {
    return senderId.trim();
  }

  private static getCachedSenderUsername(senderId: string) {
    const cacheKey = this.normalizeSenderId(senderId);
    const entry = this.senderUsernameCache.get(cacheKey);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > this.SENDER_USERNAME_CACHE_TTL) {
      this.senderUsernameCache.delete(cacheKey);
      return null;
    }
    return entry.username;
  }

  private static setCachedSenderUsername(senderId: string, username: string) {
    const cacheKey = this.normalizeSenderId(senderId);
    this.senderUsernameCache.set(cacheKey, {
      username: this.normalizeUsername(username),
      timestamp: Date.now(),
    });
  }

  static async getUsernameFromSenderId(senderId: string) {
    const normalizedSenderId = this.normalizeSenderId(senderId);
    const cached = this.getCachedSenderUsername(normalizedSenderId);
    if (cached) {
      return cached;
    }

    if (!config.instagram.graphAccessToken) {
      throw new Error("Instagram Graph access token is not configured");
    }

    const response = await axios.get(`https://graph.facebook.com/v19.0/${normalizedSenderId}`, {
      params: {
        fields: "username",
        access_token: config.instagram.graphAccessToken,
      },
      timeout: this.API_TIMEOUT,
    });

    const username = response.data?.username;
    if (!username || typeof username !== "string") {
      throw new Error("Unable to resolve Instagram username from sender ID");
    }

    this.setCachedSenderUsername(normalizedSenderId, username);
    return this.normalizeUsername(username);
  }

  // ---------------------------------------------------------------------------
  // Recent posts via Meta Business Discovery API
  // ---------------------------------------------------------------------------

  private static readonly GRAPH_API = "https://graph.facebook.com/v19.0";
  private static igBusinessAccountId: string | null = null;

  /** CollabSkool's own IG business account ID (resolved once from the Page token). */
  private static async getOwnIgBusinessAccountId(): Promise<string> {
    if (this.igBusinessAccountId) return this.igBusinessAccountId;
    if (!config.instagram.graphAccessToken) {
      throw new Error("Instagram Graph access token is not configured");
    }
    const fromEnv = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID?.trim();
    if (fromEnv) {
      this.igBusinessAccountId = fromEnv;
      return fromEnv;
    }
    const response = await axios.get(`${this.GRAPH_API}/me`, {
      params: {
        fields: "instagram_business_account",
        access_token: config.instagram.graphAccessToken,
      },
      timeout: this.API_TIMEOUT,
    });
    const id = response.data?.instagram_business_account?.id;
    if (!id) {
      throw new Error("No Instagram business account linked to the configured Page token");
    }
    this.igBusinessAccountId = String(id);
    return this.igBusinessAccountId;
  }

  /**
   * Latest public posts of a Business/Creator Instagram account.
   *
   * Requirements (Meta): the CollabSkool Meta app needs Business Discovery
   * access (Graph error #10 "Application does not have permission" otherwise),
   * and the target must be a Business or Creator account — personal accounts
   * are not returned by Meta.
   */
  static async fetchRecentMedia(username: string, limit = 12) {
    const handle = this.normalizeUsername(username);
    if (!handle) throw new Error("Instagram username is required");
    const igId = await this.getOwnIgBusinessAccountId();
    const safeLimit = Math.min(Math.max(Math.floor(limit), 1), 25);
    const fields =
      `business_discovery.username(${handle}){` +
      `media.limit(${safeLimit}){id,media_type,media_url,thumbnail_url,permalink,caption,like_count,comments_count,timestamp}}`;

    try {
      const response = await axios.get(`${this.GRAPH_API}/${igId}`, {
        params: { fields, access_token: config.instagram.graphAccessToken },
        timeout: this.API_TIMEOUT,
      });
      const items: any[] = response.data?.business_discovery?.media?.data ?? [];
      return items
        .filter((m) => m?.id)
        .map((m) => ({
          id: String(m.id),
          mediaType: m.media_type,
          mediaUrl: m.media_url,
          thumbnailUrl: m.thumbnail_url,
          permalink: m.permalink,
          caption: typeof m.caption === "string" ? m.caption.slice(0, 500) : undefined,
          likeCount: typeof m.like_count === "number" ? m.like_count : undefined,
          commentsCount: typeof m.comments_count === "number" ? m.comments_count : undefined,
          timestamp: m.timestamp ? new Date(m.timestamp) : undefined,
        }));
    } catch (error: any) {
      const graphError = error?.response?.data?.error;
      throw new Error(
        graphError
          ? `Meta Graph error ${graphError.code}: ${graphError.message}`
          : error?.message || "Failed to fetch Instagram posts",
      );
    }
  }

  /**
   * `$set` fields for refreshing stored posts. Never throws: on failure the
   * previous posts are kept and the reason is stored in `recentMediaError`.
   */
  static async buildRecentMediaUpdate(username: string): Promise<Record<string, any>> {
    try {
      const media = await this.fetchRecentMedia(username);
      return {
        "platforms.instagram.recentMedia": media,
        "platforms.instagram.recentMediaFetchedAt": new Date(),
        "platforms.instagram.recentMediaError": null,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[Instagram Service] Recent posts unavailable for @${username}: ${message}`);
      return { "platforms.instagram.recentMediaError": message };
    }
  }

  static async findInfluencerByInstagramUsername(username: string) {
    const normalizedUsername = this.normalizeUsername(username);

    const candidates = await Influencer.find({
      $or: [
        { "platforms.instagram.handle": normalizedUsername },
        { "platforms.instagram.handle": `@${normalizedUsername}` },
        { "platforms.instagram.username": normalizedUsername },
      ],
    });
    // Ignore profiles whose user was deleted (they used to make the username look "taken").
    for (const candidate of candidates) {
      if (await User.exists({ _id: candidate.userId })) return candidate;
    }
    return null;
  }

  static async requestVerificationKeyForUser(userId: string) {
    const influencer = await Influencer.findOne({ userId });

    if (!influencer) {
      return null;
    }

    const currentInstagram = influencer.platforms?.instagram;
    const handle = currentInstagram?.handle || currentInstagram?.username;

    if (!handle) {
      throw new Error(
        "Instagram handle not set in influencer profile. Please add it first.",
      );
    }

    const normalizedUsername = this.normalizeUsername(handle);
    const existingKey = currentInstagram?.instagramVerifyKey ?? null;
    const existingKeyExpiresAt = currentInstagram?.instagramVerifyKeyExpiresAt ?? null;
    const existingVerified = currentInstagram?.isInstagramVerified ?? false;
    const existingKeyValid =
      !!existingKey &&
      existingKeyExpiresAt instanceof Date &&
      existingKeyExpiresAt.getTime() > Date.now();

    const updates: Record<string, any> = {
      "platforms.instagram.handle": normalizedUsername,
      "platforms.instagram.username": normalizedUsername,
    };

    let verifyKey = existingKey;
    let expiresAt = existingKeyExpiresAt;

    if (existingVerified) {
      updates["platforms.instagram.verificationStatus"] =
        currentInstagram?.verificationStatus || "verified";
      updates["platforms.instagram.isInstagramVerified"] = true;
    } else if (existingKeyValid) {
      updates["platforms.instagram.verificationStatus"] =
        currentInstagram?.verificationStatus || "unverified";
      updates["platforms.instagram.isInstagramVerified"] = false;
      verifyKey = existingKey;
      expiresAt = existingKeyExpiresAt;
    } else {
      verifyKey = this.generateVerificationKey();
      expiresAt = new Date(Date.now() + this.VERIFICATION_KEY_TTL);
      updates["platforms.instagram.verificationStatus"] = "unverified";
      updates["platforms.instagram.isInstagramVerified"] = false;
      updates["platforms.instagram.instagramVerifyKey"] = verifyKey;
      updates["platforms.instagram.instagramVerifyKeyExpiresAt"] = expiresAt;
      updates["platforms.instagram.instagramVerifiedAt"] = null;
    }

    const updatedInfluencer = Object.keys(updates).length
      ? await Influencer.findByIdAndUpdate(
          influencer._id,
          { $set: updates },
          { new: true },
        )
      : influencer;

    return {
      influencer: updatedInfluencer ?? influencer,
      verifyKey,
      expiresAt,
      alreadyVerified: existingVerified,
      reusedExistingKey: existingKeyValid,
    };
  }

  static async processWebhookPayload(body: any) {
    const results = {
      entries: 0,
      messages: 0,
      senderLookups: 0,
      matched: 0,
      verified: 0,
      expired: 0,
      mismatchedSender: 0,
      ignored: 0,
    };

    const entries = Array.isArray(body?.entry) ? body.entry : [];
    results.entries = entries.length;

    for (const entry of entries) {
      const messagingEvents = Array.isArray(entry?.messaging) ? entry.messaging : [];
      for (const event of messagingEvents) {
        const messageText = typeof event?.message?.text === "string" ? event.message.text.trim() : "";
        const senderId = typeof event?.sender?.id === "string" ? event.sender.id.trim() : "";
        if (!messageText) {
          continue;
        }

        results.messages += 1;

        let senderUsername: string | null = null;
        if (senderId) {
          try {
            senderUsername = await this.getUsernameFromSenderId(senderId);
            results.senderLookups += 1;
          } catch (error) {
            console.error("[Instagram Webhook] Failed to resolve sender username:", error);
            results.ignored += 1;
            continue;
          }
        }

        const influencer = await Influencer.findOne({
          "platforms.instagram.instagramVerifyKey": messageText,
        });

        if (!influencer) {
          results.ignored += 1;
          continue;
        }

        results.matched += 1;

        const keyExpired =
          influencer.platforms?.instagram?.instagramVerifyKeyExpiresAt instanceof Date &&
          influencer.platforms.instagram.instagramVerifyKeyExpiresAt.getTime() < Date.now();

        const influencerInstagram = influencer.platforms?.instagram;
        const influencerUsername = this.normalizeUsername(
          influencerInstagram?.handle || influencerInstagram?.username || "",
        );
        const senderMatchesInfluencer =
          senderUsername && influencerUsername
            ? senderUsername === influencerUsername
            : false;

        if (keyExpired) {
          await Influencer.findByIdAndUpdate(influencer._id, {
            $set: {
              "platforms.instagram.verificationStatus": "unverified",
              "platforms.instagram.isInstagramVerified": false,
              "platforms.instagram.instagramVerifyKey": null,
              "platforms.instagram.instagramVerifyKeyExpiresAt": null,
              "platforms.instagram.instagramVerifiedAt": null,
            },
          });
          results.expired += 1;
          continue;
        }

        if (!senderMatchesInfluencer) {
          await Influencer.findByIdAndUpdate(influencer._id, {
            $set: {
              "platforms.instagram.verificationStatus": "unverified",
              "platforms.instagram.isInstagramVerified": false,
            },
          });
          results.mismatchedSender += 1;
          continue;
        }

        await Influencer.findByIdAndUpdate(influencer._id, {
          $set: {
            "platforms.instagram.verificationStatus": "verified",
            "platforms.instagram.isInstagramVerified": true,
            "platforms.instagram.instagramVerifyKey": null,
            "platforms.instagram.instagramVerifyKeyExpiresAt": null,
            "platforms.instagram.instagramVerifiedAt": new Date(),
          },
        });
        results.verified += 1;
      }
    }

    return results;
  }

  static verifyWebhookChallenge(query: Record<string, any>) {
    if (
      query["hub.mode"] === "subscribe" &&
      query["hub.verify_token"] === config.instagram.webhookVerifyToken
    ) {
      return query["hub.challenge"] ? String(query["hub.challenge"]) : "";
    }

    return null;
  }

  /**
   * Fetch from TrendHero API (primary method)
   */
  private static async fetchFromTrendHero(
    username: string,
  ): Promise<InstagramUserData> {
    try {
      console.log(`[TrendHero] 🔍 Fetching data for @${username}...`);
      
      const response = await axios.get(
        `https://trendhero.io/api/get_er_reports`,
        {
          params: { username },
          timeout: this.API_TIMEOUT,
        }
      );

      const { preview } = response.data;
      if (!preview || !preview.user_info) {
        throw new Error("Invalid TrendHero response structure");
      }

      const userInfo = preview.user_info;
      const postsCount = preview.posts ? preview.posts.length : userInfo.media_count || 0;

      const data: InstagramUserData = {
        username: userInfo.username || username,
        fullName: userInfo.full_name || undefined,
        bio: userInfo.biography || undefined,
        followers: userInfo.follower_count || 0,
        following: userInfo.following_count || 0,
        posts: postsCount,
        profilePic: userInfo.profile_pic_url || undefined,
        isPrivate: userInfo.is_private || false,
        isVerified: userInfo.is_verified || false,
      };

      console.log(`[TrendHero] ✓ Success for @${username}:`, {
        followers: data.followers,
        posts: data.posts,
      });

      return data;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      
      console.warn(`[TrendHero] ✗ Failed for @${username}: ${errorMessage}`);
      throw error;
    }
  }

  /**
   * Fetch using Puppeteer (headless browser)
   */
  static async fetchWithPuppeteer(
    username: string,
    retryCount: number = 0,
  ): Promise<InstagramUserData> {
    let browser;
    const MAX_RETRIES = 2;
    const RETRY_DELAY = 5000; // 5 seconds

    try {
      console.log(`[Puppeteer] ⚙️ START: Launching browser for @${username}... (Attempt ${retryCount + 1}/${MAX_RETRIES + 1})`);
      browser = await puppeteer.launch({
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-blink-features=AutomationControlled",
          "--disable-dev-shm-usage",
          "--disable-gpu",
          "--no-first-run",
          "--no-default-browser-check",
        ],
      });
      console.log(`[Puppeteer] ✓ Browser launched successfully`);

      const page = await browser.newPage();
      console.log(`[Puppeteer] ✓ New page created`);
      
      // Set viewport to appear more like a real browser
      await page.setViewport({ width: 1080, height: 1920 });
      console.log(`[Puppeteer] ✓ Viewport set to 1080x1920`);
      
      // Set more comprehensive, realistic headers
      const userAgents = [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
      ];
      const randomUserAgent = userAgents[Math.floor(Math.random() * userAgents.length)];
      
      await page.setUserAgent(randomUserAgent);
      console.log(`[Puppeteer] ✓ User agent set (randomized)`);
      
      await page.setExtraHTTPHeaders({
        "Accept-Language": "en-US,en;q=0.9,en;q=0.8",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Encoding": "gzip, deflate, br",
        "DNT": "1",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
        "Sec-Fetch-User": "?1",
        "Cache-Control": "max-age=0",
      });
      console.log(`[Puppeteer] ✓ Realistic headers set`);

      // Add delay to avoid rate limiting
      console.log(`[Puppeteer] ⏳ Waiting 2 seconds to avoid rate limiting...`);
      await new Promise(resolve => setTimeout(resolve, 2000));

      console.log(`[Puppeteer] 🌐 Navigating to Instagram for @${username}...`);
      const response = await page.goto(`https://www.instagram.com/${username}/`, {
        waitUntil: "networkidle2",
        timeout: 30000,
      });
      const status = response?.status() || 0;
      console.log(`[Puppeteer] ✓ Page loaded | Status: ${status}`);

      // Check for rate limiting (429 status)
      if (status === 429) {
        console.error(`[Puppeteer] ❌ Rate limited! (HTTP 429) - Instagram blocked the request`);
        
        if (retryCount < MAX_RETRIES) {
          console.log(`[Puppeteer] 🔄 Retrying after ${RETRY_DELAY}ms...`);
          await browser.close();
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
          return this.fetchWithPuppeteer(username, retryCount + 1);
        } else {
          throw new Error("Instagram rate limited the request (HTTP 429) - Too many requests");
        }
      }

      // Check for other error statuses
      if (status && status >= 400) {
        console.error(`[Puppeteer] ❌ HTTP ${status} error - Instagram returned an error page`);
        throw new Error(`Instagram returned HTTP ${status} - Account may not exist or be private`);
      }

      // Log page content preview for debugging
      const pageContent = await page.content();
      console.log(`[Puppeteer] 📄 Page content length: ${pageContent.length} characters`);
      
      // Check if page is suspiciously small (actual error page)
      if (pageContent.length < 10000) {
        console.warn(`[Puppeteer] ⚠️ Page content is suspiciously small (${pageContent.length} chars) - May be error page`);
        console.log(`[Puppeteer] 📄 Content preview (first 500 chars):\n${pageContent.substring(0, 500)}`);
      }
      
      console.log(`[Puppeteer] 📄 Content preview (first 500 chars):\n${pageContent.substring(0, 500)}`);

      // Extract data with multiple fallback strategies
      const userData = await page.evaluate(() => {
        const result: any = {
          strategiesAttempted: [],
          dataFound: {},
        };

        // Strategy 1: Try meta tags (most reliable)
        console.log("[Puppeteer-Evaluate] 🔍 Strategy 1: Checking meta tags...");
        const metaDesc = document.querySelector(
          'meta[property="og:description"]',
        );

        if (metaDesc) {
          const content = metaDesc.getAttribute("content") || "";
          console.log(`[Puppeteer-Evaluate] ✓ Meta description found: ${content.substring(0, 100)}`);

          const match = content.match(
            /([\d,]+)\s+Followers?,\s+([\d,]+)\s+Following?,\s+([\d,]+)\s+Posts?/i,
          );

          if (match) {
            result.followers = Number(match[1].replace(/,/g, ""));
            result.following = Number(match[2].replace(/,/g, ""));
            result.posts = Number(match[3].replace(/,/g, ""));
            result.strategiesAttempted.push("meta_tags_success");
            console.log(`[Puppeteer-Evaluate] ✓ Strategy 1 SUCCESS: followers=${result.followers}, following=${result.following}, posts=${result.posts}`);
          } else {
            result.strategiesAttempted.push("meta_tags_no_match");
            console.log(`[Puppeteer-Evaluate] ✗ Meta data found but regex didn't match content`);
          }

          // Extract BIO
          const bioMatch = content.split(" - ")[1];
          if (bioMatch) {
            result.bio = bioMatch;
            console.log(`[Puppeteer-Evaluate] ✓ Bio extracted: ${bioMatch.substring(0, 50)}`);
          }
        } else {
          result.strategiesAttempted.push("meta_tags_not_found");
          console.log("[Puppeteer-Evaluate] ✗ Meta description element not found");
        }

        // Strategy 2: Try og:title for full name
        console.log("[Puppeteer-Evaluate] 🔍 Strategy 2: Checking og:title...");
        const metaTitle = document.querySelector('meta[property="og:title"]');
        if (metaTitle) {
          const title = metaTitle.getAttribute("content") || "";
          console.log(`[Puppeteer-Evaluate] ✓ og:title found: ${title}`);
          const nameMatch = title.match(/^(.+?)\s\(@/);
          if (nameMatch) {
            result.fullName = nameMatch[1];
            result.strategiesAttempted.push("title_success");
            console.log(`[Puppeteer-Evaluate] ✓ Full name extracted: ${result.fullName}`);
          } else {
            result.strategiesAttempted.push("title_no_match");
            console.log("[Puppeteer-Evaluate] ✗ Title found but regex didn't match");
          }
        } else {
          result.strategiesAttempted.push("title_not_found");
          console.log("[Puppeteer-Evaluate] ✗ og:title element not found");
        }

        // Strategy 3: Try og:image for profile picture
        console.log("[Puppeteer-Evaluate] 🔍 Strategy 3: Checking og:image...");
        const metaImage = document.querySelector('meta[property="og:image"]');
        if (metaImage) {
          result.profilePic = metaImage.getAttribute("content");
          result.strategiesAttempted.push("image_success");
          console.log(`[Puppeteer-Evaluate] ✓ Profile pic found: ${result.profilePic?.substring(0, 50)}`);
        } else {
          result.strategiesAttempted.push("image_not_found");
          console.log("[Puppeteer-Evaluate] ✗ og:image element not found");
        }

        // Strategy 4: Try window.__sharedData (if available)
        console.log("[Puppeteer-Evaluate] 🔍 Strategy 4: Checking window.__sharedData...");
        if (!result.followers && (window as any).__sharedData) {
          try {
            const data = (window as any).__sharedData;
            const user = data?.entry_data?.ProfilePage?.[0]?.graphql?.user;
            
            if (user) {
              result.followers = user.edge_followed_by?.count || 0;
              result.following = user.edge_follow?.count || 0;
              result.posts = user.edge_owner_to_timeline_media?.count || 0;
              result.fullName = result.fullName || user.full_name;
              result.bio = result.bio || user.biography;
              result.profilePic = result.profilePic || user.profile_pic_url_hd;
              result.strategiesAttempted.push("shareddata_success");
              console.log("[Puppeteer-Evaluate] ✓ Strategy 4 SUCCESS via __sharedData");
            } else {
              result.strategiesAttempted.push("shareddata_no_user");
              console.log("[Puppeteer-Evaluate] ✗ __sharedData exists but no user data found");
            }
          } catch (e) {
            result.strategiesAttempted.push("shareddata_error");
            console.log(`[Puppeteer-Evaluate] ✗ Error parsing __sharedData: ${e}`);
          }
        } else {
          if (result.followers) {
            result.strategiesAttempted.push("shareddata_skipped_has_followers");
            console.log("[Puppeteer-Evaluate] ⊘ Strategy 4 skipped: Already have followers data");
          } else {
            result.strategiesAttempted.push("shareddata_not_found");
            console.log("[Puppeteer-Evaluate] ✗ __sharedData not found on window");
          }
        }

        console.log(`[Puppeteer-Evaluate] 📊 Final extracted data:`, result);
        return result;
      });

      console.log(`[Puppeteer] 📊 Extracted data summary:`, {
        followers: userData.followers,
        following: userData.following,
        posts: userData.posts,
        fullName: userData.fullName,
        bio: userData.bio?.substring(0, 50),
        profilePic: userData.profilePic ? "✓ present" : "✗ missing",
        strategiesAttempted: userData.strategiesAttempted,
      });

      // Verify we got actual data, not just defaults
      if (userData.followers === 0 && userData.following === 0 && userData.posts === 0) {
        console.log(`[Puppeteer] ⚠️ WARNING: All stats are zero. Checking if account exists...`);
        // Check if the account might be private or not exist
        const isNotFound = await page.evaluate(() => {
          const text = document.body.innerText || "";
          const bodyLength = text.length;
          console.log(`[Puppeteer-Evaluate] Page body text length: ${bodyLength}`);
          
          const notFoundCheck1 = text.includes("Couldn't find this user");
          const notFoundCheck2 = text.includes("This account is private");
          const notFoundCheck3 = text.includes("No Posts");
          const svg = document.querySelector('svg[aria-label="Not Found"]');
          const notFoundCheck4 = svg !== null;
          
          console.log(`[Puppeteer-Evaluate] Not found checks:`, {
            "Couldn't find this user": notFoundCheck1,
            "This account is private": notFoundCheck2,
            "No Posts": notFoundCheck3,
            "Not Found SVG": notFoundCheck4,
            bodyTextLength: bodyLength,
          });
          
          return notFoundCheck1 || notFoundCheck2 || notFoundCheck3 || notFoundCheck4;
        });

        if (isNotFound) {
          console.error(`[Puppeteer] ❌ Account not found or is private for @${username}`);
          throw new Error("Instagram account not found or is private");
        }

        // Data extraction failed completely - Instagram likely blocked us
        console.error(`[Puppeteer] ❌ ALL extraction strategies failed for @${username}`);
        console.error(`[Puppeteer] ❌ This typically means:`);
        console.error(`[Puppeteer]    1️⃣ Instagram blocked the bot (rate limit or detection)`);
        console.error(`[Puppeteer]    2️⃣ Page structure changed`);
        console.error(`[Puppeteer]    3️⃣ Server-side rendering not complete`);
        
        if (retryCount < MAX_RETRIES) {
          console.log(`[Puppeteer] 🔄 Retrying with delay after ${RETRY_DELAY}ms...`);
          await browser.close();
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
          return this.fetchWithPuppeteer(username, retryCount + 1);
        } else {
          throw new Error(
            `Failed to extract Instagram data after ${MAX_RETRIES + 1} attempts. ` +
            `Instagram may be blocking automated requests or the account doesn't exist.`
          );
        }
      }

      console.log(`[Puppeteer] ✅ SUCCESS: Returning data for @${username}`);
      return {
        username: username.toLowerCase(),
        fullName: userData.fullName,
        bio: userData.bio,
        followers: userData.followers || 0,
        following: userData.following || 0,
        posts: userData.posts || 0,
        profilePic: userData.profilePic,
        isPrivate: false,
        isVerified: false,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Puppeteer failed";

      console.error(`[Puppeteer] ❌ FATAL ERROR for @${username} (Attempt ${retryCount + 1}/${MAX_RETRIES + 1}): ${message}`);
      console.error(`[Puppeteer] Stack:`, error instanceof Error ? error.stack : "No stack");
      
      // Don't retry on explicit account not found errors
      if (message.includes("not found") || message.includes("private") || message.includes("doesn't exist")) {
        throw error;
      }
      
      // Retry on other errors (rate limit, timeout, extraction failure)
      if (retryCount < MAX_RETRIES && !message.includes("private")) {
        console.log(`[Puppeteer] 🔄 Auto-retrying after ${RETRY_DELAY}ms (${retryCount + 1}/${MAX_RETRIES})...`);
        try {
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
          return await this.fetchWithPuppeteer(username, retryCount + 1);
        } catch (retryError) {
          console.error(`[Puppeteer] ❌ Retry failed:`, retryError instanceof Error ? retryError.message : retryError);
          throw error; // Throw original error
        }
      }
      
      throw error;
    } finally {
      if (browser) {
        try {
          console.log(`[Puppeteer] 🔒 Closing browser...`);
          await browser.close();
          console.log(`[Puppeteer] ✓ Browser closed successfully`);
        } catch (e) {
          console.error("[Puppeteer] ❌ Error closing browser:", e);
        }
      }
    }
  }
  /**
   * Format user data from API response
   */
  private static formatUserFromAPI(
    user: any,
    source: "api" | "puppeteer",
  ): InstagramUserData {
    return {
      username: user.username || "",
      fullName: user.full_name || undefined,
      bio: user.biography || undefined,
      followers: user.edge_followed_by?.count || 0,
      following: user.edge_follow?.count || 0,
      posts: user.edge_owner_to_timeline_media?.count || 0,
      profilePic: user.profile_pic_url_hd || undefined,
      isPrivate: user.is_private || false,
      isVerified: user.is_verified || false,
    };
  }

  /**
   * Parse Instagram user data from script tag content
   */
  private static parseScriptData(
    username: string,
    scriptContent: string,
  ): InstagramUserData {
    try {
      // Log first 500 chars for debugging
      console.log(
        `[Instagram Service] Script content preview:`,
        scriptContent.substring(0, 500),
      );

      // More flexible regex patterns that handle spacing
      const followersMatch = scriptContent.match(
        /"edge_followed_by"\s*:\s*{\s*"count"\s*:\s*(\d+)/,
      );
      const followingMatch = scriptContent.match(
        /"edge_follow"\s*:\s*{\s*"count"\s*:\s*(\d+)/,
      );
      const postsMatch = scriptContent.match(
        /"edge_owner_to_timeline_media"\s*:\s*{\s*"count"\s*:\s*(\d+)/,
      );

      // Try to extract full_name and biography (handle escaped quotes)
      const fullNameMatch = scriptContent.match(/"full_name"\s*:\s*"([^"]*?)"/);
      const bioMatch = scriptContent.match(/"biography"\s*:\s*"(.*?)"/);
      const profilePicMatch = scriptContent.match(
        /"profile_pic_url_hd"\s*:\s*"([^"]*?)"/,
      );
      const isVerifiedMatch = scriptContent.match(/"is_verified"\s*:\s*(\w+)/);

      // Debug logging
      console.log(`[Instagram Service] Parsing results:`, {
        hasFollowers: !!followersMatch,
        hasFollowing: !!followingMatch,
        hasPosts: !!postsMatch,
        hasFullName: !!fullNameMatch,
        hasBio: !!bioMatch,
        hasProfilePic: !!profilePicMatch,
        hasVerified: !!isVerifiedMatch,
      });

      const result: InstagramUserData = {
        username: username.toLowerCase(),
        fullName: fullNameMatch ? fullNameMatch[1] : undefined,
        bio: bioMatch ? bioMatch[1] : undefined,
        followers: followersMatch ? Number(followersMatch[1]) : 0,
        following: followingMatch ? Number(followingMatch[1]) : 0,
        posts: postsMatch ? Number(postsMatch[1]) : 0,
        profilePic: profilePicMatch ? profilePicMatch[1] : undefined,
        isPrivate: scriptContent.includes('"is_private":true'),
        isVerified: isVerifiedMatch
          ? isVerifiedMatch[1].toLowerCase() === "true"
          : false,
      };

      console.log(`[Instagram Service] Parsed result:`, result);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Parsing failed";
      throw new Error(
        `Failed to parse Instagram data: ${message}. Content length: ${scriptContent.length}`,
      );
    }
  }

  /**
   * Get Instagram user data - uses Puppeteer directly (always)
   * Falls back to null/empty data if Instagram blocks the server IP
   */
  /**
   * Official Meta Graph "Business Discovery" lookup (works on Vercel, no browser needed).
   * Only returns Business / Creator accounts; personal accounts throw and fall through.
   */
  static async fetchFromGraphBusinessDiscovery(username: string): Promise<InstagramUserData> {
    if (!config.instagram.graphAccessToken) {
      throw new Error("Instagram Graph access token is not configured");
    }
    const handle = this.normalizeUsername(username);
    const igId = await this.getOwnIgBusinessAccountId();
    const fields =
      `business_discovery.username(${handle})` +
      `{username,name,biography,followers_count,follows_count,media_count,profile_picture_url}`;
    try {
      const response = await axios.get(`${this.GRAPH_API}/${igId}`, {
        params: { fields, access_token: config.instagram.graphAccessToken },
        timeout: this.API_TIMEOUT,
      });
      const bd = response.data?.business_discovery;
      if (!bd?.username) throw new Error("Instagram account not found");
      return {
        username: bd.username,
        fullName: bd.name,
        bio: bd.biography,
        followers: Number(bd.followers_count || 0),
        following: Number(bd.follows_count || 0),
        posts: Number(bd.media_count || 0),
        profilePic: bd.profile_picture_url,
        isPrivate: false,
        isVerified: false,
      };
    } catch (error: any) {
      const graphError = error?.response?.data?.error;
      throw new Error(
        graphError ? `Meta Graph error ${graphError.code}: ${graphError.message}` : error?.message || "Graph lookup failed",
      );
    }
  }

  static async getUserData(username: string): Promise<InstagramUserData> {
    if (!username || typeof username !== "string") {
      throw new Error("Username must be a non-empty string");
    }

    const normalizedUsername = username.trim().toLowerCase();

    // Check cache first
    const cachedData = this.getCachedData(normalizedUsername);
    if (cachedData) {
      console.log(`[Instagram Service] Cache hit for @${normalizedUsername}`);
      return cachedData;
    }

    await this.enforceRateLimit();

    try {
      // 🔥 Primary: Try TrendHero API first
      console.log(
        `[Instagram Service] Fetching data for @${normalizedUsername} using TrendHero API...`
      );
      const data = await this.fetchFromTrendHero(normalizedUsername);
      console.log(
        `[Instagram Service] TrendHero success for @${normalizedUsername}`
      );
      this.setCachedData(normalizedUsername, data);
      return data;
    } catch (trendHeroError) {
      const trendHeroMessage =
        trendHeroError instanceof Error
          ? trendHeroError.message
          : String(trendHeroError);

      console.warn(
        `[Instagram Service] TrendHero failed for @${normalizedUsername}: ${trendHeroMessage}`
      );

      // Official Graph API (Business / Creator accounts) — works where no browser is available (Vercel).
      try {
        const data = await this.fetchFromGraphBusinessDiscovery(normalizedUsername);
        console.log(`[Instagram Service] Graph business discovery success for @${normalizedUsername}`);
        this.setCachedData(normalizedUsername, data);
        return data;
      } catch (graphError) {
        console.warn(
          `[Instagram Service] Graph business discovery failed for @${normalizedUsername}: ${
            graphError instanceof Error ? graphError.message : String(graphError)
          }`,
        );
      }

      // 🔑 Fallback: Use Puppeteer
      try {
        console.log(
          `[Instagram Service] Falling back to Puppeteer for @${normalizedUsername}...`
        );
        const data = await this.fetchWithPuppeteer(normalizedUsername);
        console.log(
          `[Instagram Service] Puppeteer fallback success for @${normalizedUsername}`
        );
        this.setCachedData(normalizedUsername, data);
        return data;
      } catch (puppeteerError) {
        const puppeteerMessage =
          puppeteerError instanceof Error
            ? puppeteerError.message
            : String(puppeteerError);

        console.error(
          `[Instagram Service] All methods failed for @${normalizedUsername}: ${puppeteerMessage}`
        );

        // Return meaningful errors for account issues
        if (
          puppeteerMessage.includes("not found") ||
          puppeteerMessage.includes("private")
        ) {
          throw new Error(
            `Instagram user @${normalizedUsername} not found or is private`
          );
        }

        // For rate limit errors (IP blocked), return graceful null data
        if (puppeteerMessage.includes("rate limited") || puppeteerMessage.includes("HTTP 429")) {
          console.warn(
            `[Instagram Service] ⚠️ All sources appear blocked/limited`
          );

          // Return empty Instagram data structure so app doesn't crash
          const emptyData: InstagramUserData = {
            username: normalizedUsername,
            followers: 0,
            following: 0,
            posts: 0,
            isPrivate: false,
            isVerified: false,
          };

          // Cache for 1 hour so we don't keep hammering services
          this.setCachedData(normalizedUsername, emptyData);
          return emptyData;
        }

        // No browser on serverless hosts (Vercel): give the user an actionable message.
        if (/Could not find Chrome|Failed to launch|executablePath|browser/i.test(puppeteerMessage)) {
          throw new Error(
            `Couldn't read @${normalizedUsername}. Make sure it is a public Instagram Business or Creator account, or connect Instagram with "Login with Instagram".`
          );
        }
        throw new Error(
          `Failed to fetch Instagram user @${normalizedUsername} from all sources: ${puppeteerMessage}`
        );
      }
    }
  }

  /**
   * Clear cache for a specific user or all users
   */
  static clearCache(username?: string) {
    if (username) {
      this.cache.delete(username.toLowerCase());
    } else {
      this.cache.clear();
    }
  }

  /**
   * Get cache stats for monitoring
   */
  static getCacheStats() {
    return {
      cacheSize: this.cache.size,
      cachedUsers: Array.from(this.cache.keys()),
      cacheDuration: this.CACHE_DURATION,
    };
  }
}
