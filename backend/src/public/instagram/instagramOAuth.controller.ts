import crypto from "crypto";
import mongoose from "mongoose";
import { Request, Response, NextFunction } from "express";
import ApiResponse from "../../utils/ApiResponse";
import ApiError from "../../utils/ApiError";
import { config } from "../../config/config";
import { InstagramOAuthService } from "../../services/instagramOAuth.service";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const buildDeepLink = (ok: boolean, message: string, username?: string) => {
  const params = new URLSearchParams({ status: ok ? "success" : "error" });
  if (username) params.set("username", username);
  if (!ok) params.set("message", message);
  return `${config.instagram.appDeepLink}?${params.toString()}`;
};

const isMobileBrowser = (req: Request) => /Android|iPhone|iPad|iPod/i.test(String(req.headers["user-agent"] || ""));

/** Small page shown in the browser after Instagram redirects back; it opens the app via deep link. */
const renderResultPage = (res: Response, ok: boolean, message: string, username?: string) => {
  const nonce = crypto.randomBytes(16).toString("base64");
  const deepLink = buildDeepLink(ok, message, username);

  res.setHeader(
    "Content-Security-Policy",
    `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src data:`,
  );
  res.status(ok ? 200 : 400).type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${ok ? "Instagram connected" : "Instagram connection failed"} · CollabSkool</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0c1b23;color:#fff}
  .card{max-width:360px;margin:24px;padding:32px 24px;border-radius:24px;background:#16242c;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.4)}
  .icon{width:72px;height:72px;margin:0 auto 16px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:38px;background:${ok ? "#00c97a" : "#e5484d"}}
  h1{font-size:20px;margin:0 0 8px} p{margin:0 0 24px;color:#b6c2c9;line-height:1.45}
  a{display:block;padding:14px;border-radius:14px;background:linear-gradient(90deg,#f9ce34,#ee2a7b,#6228d7);color:#fff;font-weight:600;text-decoration:none}
  small{display:block;margin-top:14px;color:#7d8b93}
</style></head><body><div class="card">
  <div class="icon">${ok ? "&#10003;" : "!"}</div>
  <h1>${ok ? "Instagram Connected Successfully" : "Couldn't connect Instagram"}</h1>
  <p>${escapeHtml(message)}</p>
  <a id="open" href="${escapeHtml(deepLink)}">Return to CollabSkool</a>
  <small>You can close this window if the app doesn't open automatically.</small>
</div>
${ok ? `<script nonce="${nonce}">setTimeout(function(){window.location.href=document.getElementById('open').href;},900);</script>` : ""}
</body></html>`);
};

export class InstagramOAuthController {
  /** GET /api/instagram/oauth/url — authorize URL for the logged-in user. */
  static async getAuthorizeUrl(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) throw new ApiError(401, "Unauthorized");
      const url = InstagramOAuthService.buildAuthorizeUrl(String(userId));
      res.status(200).json(new ApiResponse(200, { url, scopes: config.instagram.oauthScopes }, "Instagram login URL"));
    } catch (err) {
      next(err);
    }
  }

  /** GET /api/instagram/oauth/callback — Instagram redirects here (public). */
  static async callback(req: Request, res: Response) {
    const { code, state, error, error_reason, error_description } = req.query as Record<string, string | undefined>;

    if (error || !code) {
      const denied = error_reason === "user_denied" || error === "access_denied";
      return renderResultPage(
        res,
        false,
        denied
          ? "You cancelled the Instagram permission request. Connect again whenever you're ready."
          : error_description || "Instagram did not return an authorization code.",
      );
    }
    if (!state) return renderResultPage(res, false, "Missing login state. Please try connecting again from the app.");

    try {
      const { profile } = await InstagramOAuthService.handleCallback(code, state);
      // On a phone, redirect straight to the app. Chrome / Custom Tabs open a custom-scheme link that comes
      // from a server redirect in the chain the user started by tapping "Allow"; the old timed JS redirect
      // had no user gesture, so Chrome blocked it and the user stayed on the page.
      // Desktop / web keeps the HTML page (it has no app to open).
      if (isMobileBrowser(req)) {
        return res.redirect(302, buildDeepLink(true, "", profile.username));
      }
      return renderResultPage(
        res,
        true,
        `@${profile.username} is now linked to CollabSkool. You're all set to continue.`,
        profile.username,
      );
    } catch (err: any) {
      console.error("Instagram OAuth callback failed:", err?.message || err);
      // Keep a trace for debugging (Vercel logs are short-lived). No tokens/secrets are stored.
      try {
        let uid: string | null = null;
        try {
          uid = InstagramOAuthService.verifyState(state);
        } catch {
          /* invalid state */
        }
        await mongoose.connection.collection("instagram_oauth_errors").insertOne({
          userId: uid,
          message: String(err?.message || err),
          statusCode: err?.statusCode ?? null,
          details: err?.data ?? null,
          createdAt: new Date(),
        });
      } catch {
        /* logging must never break the response */
      }
      return renderResultPage(res, false, err?.message || "Something went wrong while connecting Instagram.");
    }
  }

  /** GET /api/instagram/oauth/status */
  static async status(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) throw new ApiError(401, "Unauthorized");
      const data = await InstagramOAuthService.getStatus(String(userId));
      res.status(200).json(new ApiResponse(200, data, "Instagram connection status"));
    } catch (err) {
      next(err);
    }
  }

  /** DELETE /api/instagram/oauth */
  static async disconnect(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) throw new ApiError(401, "Unauthorized");
      await InstagramOAuthService.disconnect(String(userId));
      res.status(200).json(new ApiResponse(200, { connected: false }, "Instagram disconnected"));
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/instagram/deauthorize — Meta "Deauthorize callback URL" (public).
   * Meta posts `signed_request` (form-encoded) when a user removes the app from Instagram.
   */
  static async deauthorize(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await InstagramOAuthService.handleDeauthorize(req.body?.signed_request);
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/instagram/data-deletion — Meta "Data deletion request URL" (public).
   * Must answer JSON `{ url, confirmation_code }`.
   */
  static async dataDeletion(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await InstagramOAuthService.handleDataDeletion(req.body?.signed_request);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  /** GET /api/instagram/data-deletion/status?code=... — page the user sees from Meta. */
  static async dataDeletionStatus(req: Request, res: Response) {
    const code = String(req.query.code || "").slice(0, 64);
    const row: any = code ? await InstagramOAuthService.getDataDeletionStatus(code).catch(() => null) : null;
    const title = row ? "Your Instagram data was deleted" : "Deletion request not found";
    const body = row
      ? `Request <b>${escapeHtml(row.confirmationCode)}</b> was completed on ${escapeHtml(new Date(row.createdAt).toUTCString())}. ` +
        "CollabSkool no longer stores your Instagram access token, profile details, statistics or posts."
      : "We could not find a deletion request with this code. Contact team@collabskool.com if you need help.";
    res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");
    res.status(row ? 200 : 404).type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · CollabSkool</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0c1b23;color:#fff}
.card{max-width:420px;margin:24px;padding:32px 24px;border-radius:24px;background:#16242c;text-align:center}
h1{font-size:20px;margin:0 0 12px} p{margin:0;color:#b6c2c9;line-height:1.5}</style></head>
<body><div class="card"><h1>${title}</h1><p>${body}</p></div></body></html>`);
  }

  /** GET /api/instagram/insights?days=7|14|30&refresh=1 */
  static async insights(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?._id;
      if (!userId) throw new ApiError(401, "Unauthorized");
      const days = Number(req.query.days) || 7;
      const refresh = req.query.refresh === "1" || req.query.refresh === "true";
      const data = await InstagramOAuthService.getInsights(String(userId), days, refresh);
      res.status(200).json(new ApiResponse(200, data, "Instagram insights"));
    } catch (err) {
      next(err);
    }
  }
}
