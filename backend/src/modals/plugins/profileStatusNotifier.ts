import { Schema } from "mongoose";
import type { UserRole } from "../user.model";

/**
 * Sends the "profile approved / rejected / suspended / under review" notification whenever
 * the `status` of a role profile (Influencer, Brand, Videographer) changes, whichever admin
 * screen or API path changed it. New documents don't notify.
 * Pass `{ skipStatusNotify: true }` as a query option to stay silent (role change sends its own).
 */
export const profileStatusNotifier = (role: UserRole) => (schema: Schema) => {
  const notify = (doc: any, previousStatus?: string) => {
    if (!doc?.userId || !doc.status || doc.status === previousStatus) return;
    // Lazy import: accountEvents imports these models (avoid a circular import at load time).
    import("../../services/accountEvents.service")
      .then(({ notifyProfileStatusChanged }) =>
        notifyProfileStatusChanged({
          userId: String(doc.userId?._id || doc.userId),
          role,
          status: String(doc.status),
          previousStatus,
        }),
      )
      .catch((error) => console.error("[profileStatusNotifier]", error?.message || error));
  };

  schema.post("init", function (doc: any) {
    doc.$locals.initialStatus = doc.status;
  });

  schema.post("save", function (doc: any) {
    const previous = doc.$locals?.initialStatus;
    if (previous !== undefined && !doc.$locals?.skipStatusNotify) notify(doc, previous);
    doc.$locals.initialStatus = doc.status;
  });

  schema.pre(["findOneAndUpdate", "updateOne"], async function (this: any) {
    if (this.getOptions()?.skipStatusNotify) return;
    const update = this.getUpdate() || {};
    const touchesStatus = update.status !== undefined || update.$set?.status !== undefined;
    if (!touchesStatus) return;
    const prev = await this.model.findOne(this.getQuery()).select("_id status userId").lean();
    this._profilePrev = prev;
  });

  schema.post(["findOneAndUpdate", "updateOne"], async function (this: any, result: any) {
    const prev = this._profilePrev;
    if (!prev) return;
    const current = await this.model.findById(prev._id).select("status userId").lean();
    notify(current, prev.status);
  });
};
