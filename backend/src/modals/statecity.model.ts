import mongoose, { Schema, Document, Model } from "mongoose";

/**
 * ==============================
 * 🌍 Country Schema & Interface
 * ==============================
 */
export interface ICountry extends Document {
  name: string;
  code: string;
}

const CountrySchema: Schema<ICountry> = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, trim: true, uppercase: true }, // e.g., "IN", "US"
  },
  { timestamps: true }
);

const Country: Model<ICountry> = mongoose.model<ICountry>(
  "Country",
  CountrySchema
);

/**
 * ===========================
 * 📍 State Schema & Interface
 * ===========================
 */
export interface IState extends Document {
  name: string;
  code: string;
  countryId: mongoose.Types.ObjectId;
}

const StateSchema: Schema<IState> = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    countryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Country",
      required: true,
    },
  },
  { timestamps: true }
);

const State: Model<IState> = mongoose.model<IState>("State", StateSchema);

/**
 * ==========================
 * 🏙️ City Schema & Interface
 * ==========================
 */
export interface ICity extends Document {
  name: string;
  isCapital?: boolean;
  population?: number;
  aliases?: string[];
  stateId: mongoose.Types.ObjectId;
  countryId: mongoose.Types.ObjectId;
}

const CitySchema: Schema<ICity> = new Schema(
  {
    name: { type: String, required: true, trim: true },
    stateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "State",
      required: true,
    },
    countryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Country",
      required: true,
    },
    isCapital: { type: Boolean, default: false },
    // Bigger cities are suggested first; aliases are other names people type (Allahabad -> Prayagraj).
    population: { type: Number, default: 0 },
    aliases: { type: [String], default: undefined },
  },
  // The index below replaces an old unique index on `name` alone. `npm run seed:locations -- --apply` swaps them,
  // so a server start never changes the indexes of the live collection.
  { timestamps: true, autoIndex: false }
);

// The same name exists in several states (Aurangabad in Bihar and Maharashtra), so it is unique per state only.
CitySchema.index({ stateId: 1, name: 1 }, { unique: true });

const City: Model<ICity> = mongoose.model<ICity>("City", CitySchema);

/**
 * ==========================
 * 🧾 Pincode Schema & Interface
 * ==========================
 */
export interface IPincode extends Document {
  name: string;
  code: string;
  cityId: mongoose.Types.ObjectId;
  stateId: mongoose.Types.ObjectId;
  countryId: mongoose.Types.ObjectId;
}

const PincodeSchema: Schema<IPincode> = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true },
    cityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "City",
      required: true,
    },
    stateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "State",
      required: true,
    },
    countryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Country",
      required: true,
    },
  },
  { timestamps: true }
);

PincodeSchema.index({ code: 1, cityId: 1 }, { unique: true });
PincodeSchema.index({ name: 1, cityId: 1 }, { unique: true });

const Pincode: Model<IPincode> = mongoose.model<IPincode>(
  "Pincode",
  PincodeSchema
);

/**
 * ==========================
 * 🏙️ Property City Schema & Interface
 * ==========================
 */
export interface IPropertyCity extends Document {
  image: string;
  isActive?: boolean;
  cityId: mongoose.Types.ObjectId;
}

const PropertyCitySchema: Schema<IPropertyCity> = new Schema(
  {
    cityId: {
      ref: "City",
      required: true,
      type: mongoose.Schema.Types.ObjectId,
    },
    isActive: { type: Boolean, default: false },
    image: { type: String, required: true, trim: true, unique: true },
  },
  { timestamps: true }
);

const PropertyCity: Model<IPropertyCity> = mongoose.model<IPropertyCity>(
  "PropertyCity",
  PropertyCitySchema
);

export { State, City, Country, Pincode, PropertyCity };
