"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import { endpoints } from "@/data/endpoints";
import { Fetch, Put } from "@/hooks/apiUtils";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";

type FeeMode = "percentage" | "fixed";

type SettingsFormState = {
  currency: string;
  gst: {
    percentage: string;
  };
  shoutout: {
    feeMode: FeeMode;
    feeValue: string;
    feeRules: string;
    voiceAmount: string;
    videoAmount: string;
    textAmount: string;
  };
  campaign: {
    feeMode: FeeMode;
    feeValue: string;
    feeRules: string;
  };
  profileAccess: {
    videographerUnlockCoins: string;
  };
  spin: {
    dailySpinLimit: string;
    coinToMoneyRate: string;
    minimumCoinsToConvert: string;
    wheelSegments: {
      label: string;
      coins: string;
      color: string;
    }[];
  };
  subscription: {
    enabled: boolean;
  };
  notificationPage: {
    enabled: boolean;
  };
};

type ApiRule = {
  min: number;
  max: number;
  feeMode: FeeMode;
  feeValue: number;
  raw: string;
};

const initialFormState: SettingsFormState = {
  currency: "INR",
  gst: {
    percentage: "18",
  },
  shoutout: {
    feeMode: "percentage",
    feeValue: "10",
    feeRules: "",
    voiceAmount: "1500",
    videoAmount: "1300",
    textAmount: "1300",
  },
  campaign: {
    feeMode: "percentage",
    feeValue: "10",
    feeRules: "",
  },
  profileAccess: {
    videographerUnlockCoins: "50",
  },
  spin: {
    dailySpinLimit: "1",
    coinToMoneyRate: "0.1",
    minimumCoinsToConvert: "100",
    wheelSegments: [
      { label: "10", coins: "10", color: "#F6C945" },
      { label: "0", coins: "0", color: "#0EA5E9" },
      { label: "25", coins: "25", color: "#34D399" },
      { label: "5", coins: "5", color: "#F97316" },
      { label: "50", coins: "50", color: "#A855F7" },
      { label: "0", coins: "0", color: "#EF4444" },
      { label: "100", coins: "100", color: "#22C55E" },
      { label: "15", coins: "15", color: "#F59E0B" },
    ],
  },
  subscription: {
    enabled: true,
  },
  notificationPage: {
    enabled: true,
  },
};

const toNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const splitRules = (value: string) =>
  value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);

const parseRule = (raw: string): ApiRule | null => {
  const normalized = raw.trim();
  if (!normalized) return null;

  const pipeMatch = normalized.match(
    /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*[|:]\s*(percentage|fixed)\s*[|:]\s*(\d+(?:\.\d+)?)$/i,
  );
  if (pipeMatch) {
    return {
      min: Number(pipeMatch[1]),
      max: Number(pipeMatch[2]),
      feeMode: pipeMatch[3].toLowerCase() as FeeMode,
      feeValue: Number(pipeMatch[4]),
      raw,
    };
  }

  const percentageMatch = normalized.match(
    /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*=\s*(\d+(?:\.\d+)?)\s*%$/,
  );
  if (percentageMatch) {
    return {
      min: Number(percentageMatch[1]),
      max: Number(percentageMatch[2]),
      feeMode: "percentage",
      feeValue: Number(percentageMatch[3]),
      raw,
    };
  }

  const fixedMatch = normalized.match(
    /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*=\s*₹?\s*(\d+(?:\.\d+)?)$/i,
  );
  if (fixedMatch) {
    return {
      min: Number(fixedMatch[1]),
      max: Number(fixedMatch[2]),
      feeMode: "fixed",
      feeValue: Number(fixedMatch[3]),
      raw,
    };
  }

  return null;
};

const resolveFee = (
  amount: number,
  feeMode: FeeMode,
  feeValue: number,
  rules: string[],
  gstPercentage: number,
  allowExceedAmount = false,
) => {
  const matchedRule = rules.map(parseRule).find((rule) => {
    if (!rule) return false;
    return amount >= rule.min && amount <= rule.max;
  });

  const selectedMode = matchedRule?.feeMode ?? feeMode;
  const selectedValue = matchedRule?.feeValue ?? feeValue;
  const rawFee =
    selectedMode === "percentage"
      ? (amount * selectedValue) / 100
      : selectedValue;
  const platformFee = allowExceedAmount ? rawFee : Math.min(rawFee, amount);
  const subtotalAmount = amount + platformFee;
  const gstAmount = Number(((subtotalAmount * gstPercentage) / 100).toFixed(2));

  return {
    platformFee: Number(platformFee.toFixed(2)),
    gstPercentage,
    gstAmount,
    totalAmount: Number((subtotalAmount + gstAmount).toFixed(2)),
    sellerPayout: Number(Math.max(0, amount - platformFee).toFixed(2)),
    appliedRule: matchedRule?.raw,
    feeMode: selectedMode,
    feeValue: selectedValue,
  };
};

const formatMoney = (value: number, currency = "INR") =>
  `${currency === "INR" ? "₹" : currency} ${value.toLocaleString("en-IN")}`;

export default function PlatformPricingPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<SettingsFormState>(initialFormState);

  useEffect(() => {
    let mounted = true;

    const loadSettings = async () => {
      try {
        const response: any = await Fetch(
          endpoints["Platform Pricing Settings"].url,
          {},
          8000,
          true,
          false,
        );
        const data = response?.data ?? response;
        const settings = data?.data ?? data;

        if (!mounted) return;

        setForm({
          currency: settings?.currency ?? "INR",
          gst: {
            percentage: String(settings?.gst?.percentage ?? 18),
          },
          shoutout: {
            feeMode: settings?.shoutout?.feeMode ?? "percentage",
            feeValue: String(settings?.shoutout?.feeValue ?? 10),
            feeRules: Array.isArray(settings?.shoutout?.feeRules)
              ? settings.shoutout.feeRules.join("\n")
              : "",
            voiceAmount: String(settings?.shoutout?.voiceAmount ?? 1500),
            videoAmount: String(settings?.shoutout?.videoAmount ?? 1300),
            textAmount: String(settings?.shoutout?.textAmount ?? 1300),
          },
          campaign: {
            feeMode: settings?.campaign?.feeMode ?? "percentage",
            feeValue: String(settings?.campaign?.feeValue ?? 10),
            feeRules: Array.isArray(settings?.campaign?.feeRules)
              ? settings.campaign.feeRules.join("\n")
              : "",
          },
          profileAccess: {
            videographerUnlockCoins: String(
              settings?.profileAccess?.videographerUnlockCoins ?? 50,
            ),
          },
          spin: {
            dailySpinLimit: String(settings?.spin?.dailySpinLimit ?? 1),
            coinToMoneyRate: String(settings?.spin?.coinToMoneyRate ?? 0.1),
            minimumCoinsToConvert: String(
              settings?.spin?.minimumCoinsToConvert ?? 100,
            ),
            wheelSegments: Array.isArray(settings?.spin?.wheelSegments)
              ? settings.spin.wheelSegments.map(
                  (segment: any, index: number) => ({
                    label: String(
                      segment?.label ??
                        initialFormState.spin.wheelSegments[index]?.label ??
                        "0",
                    ),
                    coins: String(
                      segment?.coins ??
                        initialFormState.spin.wheelSegments[index]?.coins ??
                        0,
                    ),
                    color: String(
                      segment?.color ??
                        initialFormState.spin.wheelSegments[index]?.color ??
                        "#0EA5E9",
                    ),
                  }),
                )
              : initialFormState.spin.wheelSegments,
          },
          subscription: {
            enabled: settings?.subscription?.enabled ?? true,
          },
          notificationPage: {
            enabled: settings?.notificationPage?.enabled ?? true,
          },
        });
      } catch (err: any) {
        if (!mounted) return;
        setError(err?.message || "Unable to load platform pricing settings");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadSettings();
    return () => {
      mounted = false;
    };
  }, []);

  const previews = useMemo(() => {
    const shoutoutRules = splitRules(form.shoutout.feeRules);
    const campaignRules = splitRules(form.campaign.feeRules);
    const gstPercentage = toNumber(form.gst.percentage);

    const voice = resolveFee(
      toNumber(form.shoutout.voiceAmount),
      form.shoutout.feeMode,
      toNumber(form.shoutout.feeValue),
      shoutoutRules,
      gstPercentage,
      false,
    );
    const video = resolveFee(
      toNumber(form.shoutout.videoAmount),
      form.shoutout.feeMode,
      toNumber(form.shoutout.feeValue),
      shoutoutRules,
      gstPercentage,
      false,
    );
    const text = resolveFee(
      toNumber(form.shoutout.textAmount),
      form.shoutout.feeMode,
      toNumber(form.shoutout.feeValue),
      shoutoutRules,
      gstPercentage,
      false,
    );
    const campaign = resolveFee(
      10000,
      form.campaign.feeMode,
      toNumber(form.campaign.feeValue),
      campaignRules,
      gstPercentage,
      true,
    );

    return { voice, video, text, campaign };
  }, [form]);

  const handleChange = (
    section: "shoutout" | "campaign" | "spin",
    field: string,
    value: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        currency: form.currency.trim() || "INR",
        gst: {
          percentage: toNumber(form.gst.percentage),
        },
        shoutout: {
          feeMode: form.shoutout.feeMode,
          feeValue: toNumber(form.shoutout.feeValue),
          feeRules: splitRules(form.shoutout.feeRules),
          voiceAmount: toNumber(form.shoutout.voiceAmount),
          videoAmount: toNumber(form.shoutout.videoAmount),
          textAmount: toNumber(form.shoutout.textAmount),
        },
        campaign: {
          feeMode: form.campaign.feeMode,
          feeValue: toNumber(form.campaign.feeValue),
          feeRules: splitRules(form.campaign.feeRules),
        },
        profileAccess: {
          videographerUnlockCoins: toNumber(
            form.profileAccess.videographerUnlockCoins,
          ),
        },
        spin: {
          dailySpinLimit: toNumber(form.spin.dailySpinLimit),
          coinToMoneyRate: toNumber(form.spin.coinToMoneyRate),
          minimumCoinsToConvert: toNumber(form.spin.minimumCoinsToConvert),
          wheelSegments: form.spin.wheelSegments.map((segment) => ({
            label: segment.label.trim() || "0",
            coins: toNumber(segment.coins),
            color: segment.color.trim() || "#0EA5E9",
          })),
        },
        subscription: {
          enabled: form.subscription.enabled,
        },
        notificationPage: {
          enabled: form.notificationPage.enabled,
        },
      };

      await Put(
        endpoints["Platform Pricing Settings"].url,
        payload,
        10000,
        true,
      );
    } catch (err: any) {
      setError(err?.message || "Unable to save platform pricing settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <div className="mx-auto text-white">
          <div className="mb-4 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 shadow-2xl shadow-black/30">
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/80">
              Global Settings
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Platform Pricing</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-white/65">
              Manage shoutout and campaign fees from one place. You can switch
              between percentage and fixed rupee pricing, add range-based fee
              rules, and update voice, video, and text shoutout amounts
              globally.
            </p>
          </div>

          {error ? (
            <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : null}

          <div className="grid gap-4 xl:grid-cols-[1.25fr_0.95fr]">
            <div className="space-y-4">
              <SectionCard
                title="Shoutout Pricing"
                subtitle="Voice, video and text values with fee rules."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Fee Mode"
                    hint="Switch between percentage and fixed rupee fee."
                  >
                    <select
                      value={form.shoutout.feeMode}
                      onChange={(e) =>
                        handleChange("shoutout", "feeMode", e.target.value)
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    >
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed</option>
                    </select>
                  </Field>
                  <Field
                    label="Fee Value"
                    hint="Use 10 for 10% or 100 for ₹100."
                  >
                    <input
                      type="number"
                      min="0"
                      value={form.shoutout.feeValue}
                      onChange={(e) =>
                        handleChange("shoutout", "feeValue", e.target.value)
                      }
                      placeholder="100"
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <Field
                    label="Voice Amount"
                    hint="Default voice booking price."
                  >
                    <input
                      type="number"
                      min="0"
                      value={form.shoutout.voiceAmount}
                      onChange={(e) =>
                        handleChange("shoutout", "voiceAmount", e.target.value)
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                  <Field
                    label="Video Amount"
                    hint="Default video booking price."
                  >
                    <input
                      type="number"
                      min="0"
                      value={form.shoutout.videoAmount}
                      onChange={(e) =>
                        handleChange("shoutout", "videoAmount", e.target.value)
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                  <Field
                    label="Text Amount"
                    hint="Default text shoutout price."
                  >
                    <input
                      type="number"
                      min="0"
                      value={form.shoutout.textAmount}
                      onChange={(e) =>
                        handleChange("shoutout", "textAmount", e.target.value)
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                </div>

                <Field
                  label="Range Rules"
                  hint="One rule per line. Format: min-max|percentage|value or min-max|fixed|value"
                >
                  <textarea
                    rows={4}
                    value={form.shoutout.feeRules}
                    onChange={(e) =>
                      handleChange("shoutout", "feeRules", e.target.value)
                    }
                    placeholder="0-5000|percentage|10"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                  />
                </Field>
              </SectionCard>

              <SectionCard
                title="Campaign Pricing"
                subtitle="Global fee rules for campaign creation and payment orders."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Fee Mode"
                    hint="Switch between percentage and fixed rupee fee."
                  >
                    <select
                      value={form.campaign.feeMode}
                      onChange={(e) =>
                        handleChange("campaign", "feeMode", e.target.value)
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    >
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed</option>
                    </select>
                  </Field>
                  <Field
                    label="Fee Value"
                    hint="Use 10 for 10% or 100 for ₹100."
                  >
                    <input
                      type="number"
                      min="0"
                      value={form.campaign.feeValue}
                      onChange={(e) =>
                        handleChange("campaign", "feeValue", e.target.value)
                      }
                      placeholder="100"
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                </div>

                <Field
                  label="Range Rules"
                  hint="One rule per line. Format: min-max|percentage|value or min-max|fixed|value"
                >
                  <textarea
                    rows={4}
                    value={form.campaign.feeRules}
                    onChange={(e) =>
                      handleChange("campaign", "feeRules", e.target.value)
                    }
                    placeholder="0-10000|fixed|100"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                  />
                </Field>
              </SectionCard>

              <SectionCard
                title="GST"
                subtitle="Apply a global tax percentage to every campaign and shoutout payment."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="GST Percentage"
                    hint="Set the tax that is added on top of the computed total."
                  >
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.gst.percentage}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          gst: { percentage: e.target.value },
                        }))
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                  <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/5 p-4 text-sm leading-6 text-white/75">
                    <p className="font-semibold text-cyan-200">How it works</p>
                    <p className="mt-2">
                      GST is added after the base fee or budget is calculated. The existing total field stays the same name, but now reflects the final amount including tax.
                    </p>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Videographer Profile Unlock"
                subtitle="Charge reward coins to reveal phone and email on a videographer profile."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Unlock Cost"
                    hint="Default is 50 reward coins."
                  >
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.profileAccess.videographerUnlockCoins}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          profileAccess: {
                            videographerUnlockCoins: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                  <div className="rounded-2xl border border-amber-400/15 bg-amber-400/5 p-4 text-sm leading-6 text-white/75">
                    <p className="font-semibold text-amber-200">How it works</p>
                    <p className="mt-2">
                      The public videographer profile stays visible, but phone and email stay hidden until the viewer spends reward coins to unlock access.
                    </p>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Spin Rewards"
                subtitle="Daily spin limit, coin conversion, and the eight wheel segments."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Daily Spin Limit"
                    hint="One spin per day is the default."
                  >
                    <input
                      type="number"
                      min="1"
                      value={form.spin.dailySpinLimit}
                      onChange={(e) =>
                        handleChange("spin", "dailySpinLimit", e.target.value)
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                  <Field
                    label="Coin to Money Rate"
                    hint="100 coins = 10 INR means 0.1."
                  >
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={form.spin.coinToMoneyRate}
                      onChange={(e) =>
                        handleChange("spin", "coinToMoneyRate", e.target.value)
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                  <Field
                    label="Minimum Coins"
                    hint="Coins needed for conversion or checkout discount."
                  >
                    <input
                      type="number"
                      min="1"
                      value={form.spin.minimumCoinsToConvert}
                      onChange={(e) =>
                        handleChange(
                          "spin",
                          "minimumCoinsToConvert",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                    />
                  </Field>
                </div>

                <div className="mt-5 grid gap-3">
                  {form.spin.wheelSegments.map((segment, index) => (
                    <div
                      key={`spin-segment-${index}`}
                      className="rounded-2xl border border-white/10 bg-slate-950/80 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <div className="text-sm font-semibold text-white">
                          Segment {index + 1}
                        </div>
                        <div
                          className="h-5 w-5 rounded-full border border-white/20"
                          style={{ backgroundColor: segment.color }}
                        />
                      </div>
                      <div className="grid gap-3 md:grid-cols-3">
                        <Field label="Label" hint="Text shown inside wheel">
                          <input
                            type="text"
                            value={segment.label}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                spin: {
                                  ...prev.spin,
                                  wheelSegments: prev.spin.wheelSegments.map(
                                    (item, itemIndex) =>
                                      itemIndex === index
                                        ? { ...item, label: e.target.value }
                                        : item,
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                          />
                        </Field>
                        <Field label="Coins" hint="Reward amount">
                          <input
                            type="number"
                            min="0"
                            value={segment.coins}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                spin: {
                                  ...prev.spin,
                                  wheelSegments: prev.spin.wheelSegments.map(
                                    (item, itemIndex) =>
                                      itemIndex === index
                                        ? { ...item, coins: e.target.value }
                                        : item,
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400/60"
                          />
                        </Field>
                        <Field label="Color" hint="Hex color">
                          <input
                            type="text"
                            value={segment.color}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                spin: {
                                  ...prev.spin,
                                  wheelSegments: prev.spin.wheelSegments.map(
                                    (item, itemIndex) =>
                                      itemIndex === index
                                        ? { ...item, color: e.target.value }
                                        : item,
                                  ),
                                },
                              }))
                            }
                            className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm uppercase outline-none transition focus:border-cyan-400/60"
                          />
                        </Field>
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </div>

            <div className="space-y-4">
              <SectionCard
                title="Preview"
                subtitle="See how the current values will behave."
              >
                <div className="space-y-4">
                  <PreviewRow
                    title="Voice shoutout"
                    amount={form.shoutout.voiceAmount}
                    breakdown={previews.voice}
                    currency={form.currency}
                    gstPercentage={form.gst.percentage}
                  />
                  <PreviewRow
                    title="Video shoutout"
                    amount={form.shoutout.videoAmount}
                    breakdown={previews.video}
                    currency={form.currency}
                    gstPercentage={form.gst.percentage}
                  />
                  <PreviewRow
                    title="Text shoutout"
                    amount={form.shoutout.textAmount}
                    breakdown={previews.text}
                    currency={form.currency}
                    gstPercentage={form.gst.percentage}
                  />
                  <PreviewRow
                    title="Campaign sample"
                    amount="10,000"
                    breakdown={previews.campaign}
                    currency={form.currency}
                    gstPercentage={form.gst.percentage}
                    sample
                  />
                </div>
              </SectionCard>

              <SectionCard
                title="Spin Preview"
                subtitle="The backend will persist the wheel and enforce the limit."
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <MiniStat
                    label="Daily spins"
                    value={form.spin.dailySpinLimit}
                  />
                  <MiniStat
                    label="Coin rate"
                    value={`${form.spin.coinToMoneyRate} ${form.currency}/coin`}
                  />
                </div>
                <div className="mt-4 space-y-2">
                  {form.spin.wheelSegments.map((segment, index) => (
                    <div
                      key={`preview-spin-${index}`}
                      className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/5 px-3 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="h-4 w-4 rounded-full border border-white/20"
                          style={{ backgroundColor: segment.color }}
                        />
                        <div>
                          <div className="text-sm font-medium text-white">
                            {segment.label}
                          </div>
                          <div className="text-xs text-white/45">
                            Segment {index + 1}
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-cyan-200">
                        {segment.coins} coins
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>

              <SectionCard
                title="Currency"
                subtitle="Keep pricing aligned to one billing currency."
              >
                <Field label="Currency Code" hint="Default is INR.">
                  <input
                    type="text"
                    value={form.currency}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, currency: e.target.value }))
                    }
                    className="w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm uppercase outline-none transition focus:border-cyan-400/60"
                  />
                </Field>

                <div className="mt-4 rounded-2xl border border-cyan-400/15 bg-cyan-400/5 p-4 text-sm leading-6 text-white/75">
                  <p className="font-semibold text-cyan-200">Rule format</p>
                  <p className="mt-2">
                    Use one rule per line:
                    <br />
                    <span className="font-mono text-cyan-100">
                      0-5000|percentage|10
                    </span>
                    <br />
                    <span className="font-mono text-cyan-100">
                      5001-10000|fixed|100
                    </span>
                  </p>
                </div>
              </SectionCard>

              <SectionCard
                title="Subscription Settings"
                subtitle="Enable or disable subscription feature for acceptors."
              >
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-4">
                  <div>
                    <div className="text-sm font-medium text-white">
                      Enable/Disable Subscriptions 
                    </div>
                    <div className="mt-1 text-xs text-white/45">
                      If disabled, acceptors won&apos;t access subscription plans and all can apply unlimited
                    </div>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={form.subscription.enabled}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          subscription: { enabled: e.target.checked },
                        }))
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-5"></div>
                  </label>
                </div>
              </SectionCard>

              <SectionCard
                title="Notification Page Settings"
                subtitle="Enable or disable the notification page visibility for users."
              >
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-4">
                  <div>
                    <div className="text-sm font-medium text-white">
                      Enable/Disable Notifications Page
                    </div>
                    <div className="mt-1 text-xs text-white/45">
                      If disabled, users won&apos;t see the notifications page in their frontend
                    </div>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={form.notificationPage?.enabled ?? true}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          notificationPage: { enabled: e.target.checked },
                        }))
                      }
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-5"></div>
                  </label>
                </div>
              </SectionCard>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-4 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Platform Pricing"}
              </button>
            </div>
          </div>
        </div>
      </Wrapper>
    </AuthGuard>
  );
}

function SectionCard({
  title,
  subtitle,
  children,
}: Readonly<{
  title: string;
  subtitle: string;
  children: ReactNode;
}>) {
  return (
    <section className="rounded-3xl border border-white/10 bg-slate-950/70 p-5 shadow-xl shadow-black/20 backdrop-blur">
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-white/55">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: Readonly<{
  label: string;
  hint?: string;
  children: ReactNode;
}>) {
  return (
    <label className="block">
      <div className="mb-2">
        <div className="text-sm font-medium text-white">{label}</div>
        {hint ? <div className="mt-1 text-xs text-white/45">{hint}</div> : null}
      </div>
      {children}
    </label>
  );
}

function PreviewRow({
  title,
  amount,
  breakdown,
  currency,
  gstPercentage,
  sample = false,
}: Readonly<{
  title: string;
  amount: string | number;
  breakdown: {
    platformFee: number;
    gstPercentage: number;
    gstAmount: number;
    totalAmount: number;
    sellerPayout: number;
    feeMode: FeeMode;
    feeValue: number;
    appliedRule?: string;
  };
  currency: string;
  gstPercentage: string;
  sample?: boolean;
}>) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-white">{title}</div>
          <div className="mt-1 text-xs text-white/50">
            Base amount:{" "}
            {formatMoney(
              Number(amount.toString().replace(/,/g, "")) || 0,
              currency,
            )}
          </div>
        </div>
        <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
          {breakdown.feeMode}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-xs lg:grid-cols-4">
        <MiniStat
          label="Platform fee"
          value={formatMoney(breakdown.platformFee, currency)}
        />
        <MiniStat
          label={`GST (${gstPercentage || breakdown.gstPercentage || 0}%)`}
          value={formatMoney(breakdown.gstAmount, currency)}
        />
        <MiniStat
          label={sample ? "Creator pays" : "Total"}
          value={formatMoney(breakdown.totalAmount, currency)}
        />
        <MiniStat
          label="Seller gets"
          value={formatMoney(breakdown.sellerPayout, currency)}
        />
      </div>
      {breakdown.appliedRule ? (
        <p className="mt-3 text-[11px] text-cyan-200/80">
          Rule applied:{" "}
          <span className="font-mono">{breakdown.appliedRule}</span>
        </p>
      ) : null}
      <p className="mt-2 text-[11px] text-white/40">
        Fee value: {breakdown.feeValue}
        {breakdown.feeMode === "percentage" ? "%" : ` ${currency}`}
      </p>
    </div>
  );
}

function MiniStat({
  label,
  value,
}: Readonly<{
  label: string;
  value: string;
}>) {
  return (
    <div className="rounded-2xl border border-white/8 bg-slate-900/70 px-3 py-3">
      <div className="text-[11px] uppercase tracking-wide text-white/40">
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}
