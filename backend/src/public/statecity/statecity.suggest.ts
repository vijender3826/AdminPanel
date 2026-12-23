import mongoose from "mongoose";
import { Request, Response } from "express";
import ApiResponse from "../../utils/ApiResponse";
import { City, State } from "../../modals/statecity.model";

const text = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 60) : "");
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Matches the start of any word, so "nagar" also finds "Kanpur Nagar". */
const startsWord = (value: string) => new RegExp(`(^|[\\s-])${escapeRegex(value)}`, "i");
const exact = (value: string) => new RegExp(`^${escapeRegex(value)}$`, "i");

const send = (res: Response, data: unknown[], message: string) => {
  res.setHeader("Cache-Control", "public, max-age=300");
  return res.status(200).json(new ApiResponse(200, data, message));
};

/** GET /api/location/suggest/states?q= */
export const suggestStates = async (req: Request, res: Response) => {
  const q = text(req.query.q);
  const states = await State.find(q ? { name: startsWord(q) } : {}, { _id: 0, name: 1, code: 1 })
    .sort({ name: 1 })
    .lean();
  return send(res, states, "States fetched successfully");
};

/**
 * GET /api/location/suggest/cities?state=&q=&limit=
 * `state` is a name, code or id. With a state and no `q` the whole state is returned, so the app can filter while typing.
 */
export const suggestCities = async (req: Request, res: Response) => {
  const q = text(req.query.q);
  const stateInput = text(req.query.state);
  const states = await State.find({}, { name: 1, code: 1 }).lean();
  const filter: Record<string, unknown> = {};

  if (stateInput) {
    const same = exact(stateInput);
    const state = states.find((s) => same.test(s.name) || same.test(s.code) || String(s._id) === stateInput);
    if (!state) return send(res, [], "State not found");
    filter.stateId = state._id as mongoose.Types.ObjectId;
  }
  if (q) filter.$or = [{ name: startsWord(q) }, { aliases: startsWord(q) }];

  const max = stateInput ? 2000 : 50;
  const limit = Math.min(Math.max(parseInt(text(req.query.limit), 10) || max, 1), max);
  const cities = await City.find(filter, { name: 1, aliases: 1, stateId: 1 })
    .sort({ population: -1, name: 1 })
    .limit(limit)
    .lean();

  const stateNames = new Map(states.map((s) => [String(s._id), s.name]));
  return send(
    res,
    cities.map((c) => ({
      name: c.name,
      state: stateNames.get(String(c.stateId)) || "",
      ...(c.aliases?.length ? { aliases: c.aliases } : {}),
    })),
    "Cities fetched successfully"
  );
};
