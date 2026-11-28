"use client";

import dayjs from "dayjs";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  AreaChart,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { Fetch } from "@/hooks/apiUtils";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { formatCurrency } from "@/hooks/general";
import Wrapper from "@/components/common/Wrapper";

type OrderTrendPoint = {
  year: number;
  month: number;
  totalOrders: number;
  finalAmount: number;
  paidOrders?: number;
  totalAmount?: number;
  pendingOrders?: number;
  shippedOrders?: number;
  returnedOrders?: number;
  discountAmount?: number;
  deliveredOrders?: number;
  confirmedOrders?: number;
  cancelledOrders?: number;
  averageOrderValue?: number;
  outstandingPayments?: number;
};

type OrderSparklinePoint = {
  date: string;
  revenue: number;
  totalOrders: number;
};

type VisitMonthlyPoint = {
  year: number;
  month: number;
  completed: number;
  inProgress: number;
  totalVisits: number;
  completionRate: number;
};

type VisitSparklinePoint = {
  date: string;
  completed: number;
  totalVisits: number;
};

type RelationshipStats = {
  totalMembers: number;
  activeMembers: number;
  inactiveMembers: number;
  uniqueStates: number;
  uniqueCities: number;
  lastOnboarded: string | null;
  lastUpdated: string | null;
};

type RelationshipEntry = {
  _id: string;
  name?: string;
  code?: string;
  status?: string;
  phone?: string;
  email?: string;
  city?: string | null;
  state?: string | null;
  createdAt?: string | null;
};

type RelationshipSummary = {
  stats: RelationshipStats;
  list: RelationshipEntry[];
};

type BeatPlanVisitPreview = {
  sequence?: number;
  notes?: string | null;
  dealerId?: string | null;
  windowEnd?: string | null;
  dealerName?: string | null;
  windowStart?: string | null;
};

type BeatPlanDaySummary = {
  dayOfWeek?: number;
  visitCount: number;
  preview: BeatPlanVisitPreview[];
};

type BeatPlanSummary = {
  _id: string;
  name: string;
  territory?: string;
  status?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  notificationTime?: string;
  totalVisits: number;
  activeDays: number;
  schedule: BeatPlanDaySummary[];
  planDealers?: Array<{
    dealer?: { _id?: string; name?: string };
    priority?: number;
    visitWindowStart?: string;
    visitWindowEnd?: string;
    notes?: string;
  }>;
};

type OverviewResponse = {
  member: Record<string, any>;
  orders: {
    stats: Record<string, any>;
    trend: OrderTrendPoint[];
    sparkline?: OrderSparklinePoint[];
    recent: OrderRecord[];
  };
  attendance: {
    stats: Record<string, any>;
    recent: AttendanceRecordLite[];
  };
  visits: {
    stats: Record<string, any>;
    monthly?: VisitMonthlyPoint[];
    sparkline?: VisitSparklinePoint[];
    recent: VisitRecordLite[];
  };
  beatPlans?: BeatPlanSummary[];
  relationships?: Record<string, RelationshipSummary>;
};

type OrderRecord = {
  _id: string;
  createdAt: string;
  status: string;
  paymentStatus?: string;
  totalAmount?: number;
  finalAmount?: number;
  discountAmount?: number;
  buyer?: {
    name?: string;
    role?: string;
    businessName?: string;
  };
  orderData?: Record<string, any>;
};

type AttendanceRecordLite = {
  _id: string;
  visitDate: string;
  status: string;
  recordCode?: string;
  summary?: {
    totalVisits?: number;
    completedVisits?: number;
    openVisits?: number;
    totalDurationMinutes?: number;
  };
  beatPlan?: {
    _id?: string;
    name?: string;
  } | null;
};

type VisitRecordLite = {
  _id: string;
  attendanceId?: string;
  visitDate?: string;
  checkInTime?: string;
  checkOutTime?: string;
  visitStatus?: string;
  visitOutcome?: string | null;
  visitDurationMinutes?: number;
  dealer?: {
    _id?: string;
    name?: string;
    code?: string;
  };
  beatPlan?: {
    _id?: string | null;
    name?: string;
  };
};

type PaginationState = {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
} | null;

type RelationshipKey =
  | "distributors"
  | "dealers"
  | "consumers"
  | "carpenters"
  | "workshopOwners";

type GenericDetailConfig = {
  apiRole: string;
  title: string;
  description: string;
  roleLabel: string;
  relationshipsTitle: string;
  relationshipsDescription: string;
  relationships: Array<{
    key: RelationshipKey;
    label: string;
    href: string;
  }>;
};

type GenericMemberDetailProps = {
  slug: string;
  memberId: string;
};

type GenericOverviewResponse = {
  member: Record<string, any>;
  relationships?: Record<string, RelationshipSummary>;
};

const GENERIC_DETAIL_CONFIG: Record<string, GenericDetailConfig> = {
  distributors: {
    apiRole: "distributor",
    title: "Distributor Intelligence",
    description:
      "Review linked dealers, carpenters, and downstream consumers aligned to this distributor.",
    roleLabel: "Distribution Partner",
    relationshipsTitle: "Linked Network Partners",
    relationshipsDescription:
      "Dealers and field-facing partners connected under this distributor.",
    relationships: [
      {
        key: "dealers",
        label: "Dealers",
        href: "/dashboard/sales-network/dealers",
      },
      {
        key: "consumers",
        label: "Consumers",
        href: "/dashboard/sales-network/consumers",
      },
      {
        key: "carpenters",
        label: "Carpenters",
        href: "/dashboard/sales-network/carpenters",
      },
      {
        key: "workshopOwners",
        label: "Workshop Owners",
        href: "/dashboard/sales-network/workshop-owners",
      },
    ],
  },
  dealers: {
    apiRole: "dealer",
    title: "Dealer Overview",
    description:
      "Track the retail footprint, downstream consumers, and field artisans supported by this dealer.",
    roleLabel: "Dealer",
    relationshipsTitle: "Downstream Coverage",
    relationshipsDescription:
      "Customer segments and craftsmen associated with this dealer.",
    relationships: [
      {
        key: "consumers",
        label: "Consumers",
        href: "/dashboard/sales-network/consumers",
      },
      {
        key: "carpenters",
        label: "Carpenters",
        href: "/dashboard/sales-network/carpenters",
      },
      {
        key: "workshopOwners",
        label: "Workshop Owners",
        href: "/dashboard/sales-network/workshop-owners",
      },
    ],
  },
  consumers: {
    apiRole: "consumer",
    title: "Consumer Snapshot",
    description:
      "Capture key account context and upstream ownership for this consumer record.",
    roleLabel: "Consumer",
    relationshipsTitle: "Downstream Coverage",
    relationshipsDescription: "This role does not manage downstream members.",
    relationships: [],
  },
  carpenters: {
    apiRole: "carpenter",
    title: "Carpenter Overview",
    description:
      "Review connected workshops and supervising dealer hierarchy for this carpenter.",
    roleLabel: "Carpenter",
    relationshipsTitle: "Workshop Coverage",
    relationshipsDescription: "Workshops and teams linked with this carpenter.",
    relationships: [
      {
        key: "workshopOwners",
        label: "Workshop Owners",
        href: "/dashboard/sales-network/workshop-owners",
      },
    ],
  },
  "workshop-owners": {
    apiRole: "workshop-owner",
    title: "Workshop Owner Overview",
    description:
      "Reference the supervising carpenter and dealership hierarchy for this workshop.",
    roleLabel: "Workshop Owner",
    relationshipsTitle: "Downstream Coverage",
    relationshipsDescription: "Workshops are terminal nodes in the hierarchy.",
    relationships: [],
  },
};

const formatStatus = (value?: string) => {
  if (!value) return "Unknown";
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getStatusBadge = (value?: string) => {
  const normalized = value?.toLowerCase() ?? "";
  const base = "px-2 py-1 rounded-full text-xs font-semibold";
  switch (normalized) {
    case "active":
      return `${base} bg-emerald-100 text-emerald-700`;
    case "inactive":
    case "suspended":
      return `${base} bg-rose-100 text-rose-700`;
    case "pending":
      return `${base} bg-amber-100 text-amber-700`;
    case "completed":
    case "delivered":
      return `${base} bg-sky-100 text-sky-700`;
    case "in_progress":
    case "in progress":
    case "checked_in":
      return `${base} bg-indigo-100 text-indigo-700`;
    default:
      return `${base} bg-gray-100 text-gray-600`;
  }
};

const formatMinutes = (minutes?: number) => {
  if (!minutes) return "0 min";
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
};

function GenericMemberDetail({ slug, memberId }: GenericMemberDetailProps) {
  const router = useRouter();
  const config = GENERIC_DETAIL_CONFIG[slug];

  const [state, setState] = useState<{
    loading: boolean;
    data: GenericOverviewResponse | null;
    error: string;
  }>({
    loading: true,
    data: null,
    error: "",
  });

  useEffect(() => {
    if (!config) return;
    let cancelled = false;

    const loadOverview = async () => {
      setState({ loading: true, data: null, error: "" });
      try {
        const response: any = await Fetch(
          `/api/network/member/${config.apiRole}/${memberId}/overview`,
          {},
          12000,
          true,
          false
        );

        if (cancelled) return;

        if (response?.success) {
          setState({ loading: false, data: response.data, error: "" });
        } else {
          setState({
            loading: false,
            data: null,
            error: response?.message || "Failed to load overview",
          });
        }
      } catch (error: any) {
        if (cancelled) return;
        setState({
          loading: false,
          data: null,
          error: error?.message || "Failed to load overview",
        });
      }
    };

    loadOverview();

    return () => {
      cancelled = true;
    };
  }, [config, memberId]);

  const overview = state.data;
  const member = overview?.member;
  const relationships = useMemo(
    () => overview?.relationships ?? {},
    [overview?.relationships]
  );
  const relationshipOptions = useMemo(
    () => config?.relationships ?? [],
    [config]
  );

  const addressSegments = useMemo(() => {
    if (!member?.address) return [];
    const { address } = member;
    const parts = [
      address?.line1,
      address?.line2,
      address?.landmark,
      address?.area,
    ].filter(Boolean);
    const city = address?.cityId?.name;
    const stateName = address?.stateId?.name;
    const country = address?.countryId?.name;
    const pincode = address?.pincodeId?.code;
    const locationLine = [city, stateName, country].filter(Boolean).join(", ");
    if (locationLine) parts.push(locationLine);
    if (pincode) parts.push(`PIN: ${pincode}`);
    return parts;
  }, [member]);

  const visibleRelationships = useMemo(
    () =>
      relationshipOptions.filter(
        (option) => (relationships[option.key]?.stats?.totalMembers ?? 0) > 0
      ),
    [relationshipOptions, relationships]
  );

  if (!config) {
    return (
      <AuthGuard>
        <Wrapper>
          <div className="flex h-full items-center justify-center py-20">
            <div className="rounded-2xl bg-whiteBg px-8 py-10 text-center">
              <h2 className="text-xl font-semibold text-iconBlack">
                Unsupported sales network type
              </h2>
              <p className="mt-2 text-sm text-iconBlack">
                Please return to the sales network overview to continue.
              </p>
              <button
                onClick={() => router.back()}
                className="mt-6 inline-flex items-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary/90"
              >
                Go Back
              </button>
            </div>
          </div>
        </Wrapper>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <Wrapper>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
          <div>
            <button
              onClick={() => router.back()}
              className="inline-flex items-center rounded-full border border-gray-200 bg-white px-4 py-1 text-sm font-semibold text-iconBlack transition hover:border-primary hover:text-primary"
            >
              ← Back
            </button>
            <h1 className="mt-4 text-3xl font-bold text-iconBlack">
              {config.title}
            </h1>
            <p className="mt-1 text-sm text-iconBlack/80">
              {config.description}
            </p>
          </div>
          <div className="hidden rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 text-iconBlack md:block">
            <p className="text-xs font-bold uppercase tracking-wide">Status</p>
            <p className="mt-1 text-sm font-medium text-green-500">
              {formatStatus(member?.status)}
            </p>
          </div>
        </div>

        {state.loading ? (
          <Loader />
        ) : state.error ? (
          <div className="rounded-2xl bg-rose-50 p-4 text-rose-700">
            {state.error}
          </div>
        ) : (
          <div className="space-y-4">
            <section className="rounded-3xl bg-whiteBg p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                    {config.roleLabel}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-iconBlack">
                    {member?.name || "Unnamed"}
                  </h2>
                  <p className="mt-1 text-sm text-iconBlack/70">
                    {member?.code
                      ? `Code • ${member.code}`
                      : "Code unavailable"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {member?.phone && (
                    <Link
                      href={`tel:${member.phone}`}
                      className="rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-iconBlack transition hover:bg-primary/20"
                    >
                      Call
                    </Link>
                  )}
                  {member?.email && (
                    <Link
                      href={`mailto:${member.email}`}
                      className="rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-iconBlack transition hover:border-primary"
                    >
                      Email
                    </Link>
                  )}
                  <span className={getStatusBadge(member?.status)}>
                    {formatStatus(member?.status)}
                  </span>
                </div>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-2xl border border-gray-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                    Contact
                  </p>
                  <div className="mt-2 space-y-1 text-sm text-iconBlack/80">
                    <p>{member?.phone || "Phone not provided"}</p>
                    <p>{member?.email || "Email not provided"}</p>
                    {member?.whatsappNumber && (
                      <p>WhatsApp • {member.whatsappNumber}</p>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl border border-gray-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                    Reporting
                  </p>
                  <div className="mt-2 space-y-1 text-sm text-iconBlack">
                    {member?.parentSalesPerson?.name && (
                      <p>Sales Person • {member.parentSalesPerson.name}</p>
                    )}
                    {member?.parentDistributor?.name && (
                      <p>Distributor • {member.parentDistributor.name}</p>
                    )}
                    {member?.parentDealer?.name && (
                      <p>Dealer • {member.parentDealer.name}</p>
                    )}
                    {member?.parentCarpenter?.name && (
                      <p>Carpenter • {member.parentCarpenter.name}</p>
                    )}
                    {!member?.parentSalesPerson &&
                      !member?.parentDistributor &&
                      !member?.parentDealer &&
                      !member?.parentCarpenter && (
                        <p className="text-iconBlack/60">
                          No reporting hierarchy captured.
                        </p>
                      )}
                  </div>
                </div>
                <div className="rounded-2xl border border-gray-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                    Location
                  </p>
                  <p className="mt-2 text-sm font-medium text-iconBlack">
                    {addressSegments.length
                      ? addressSegments.join(", ")
                      : "Address not captured"}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl bg-whiteBg p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-iconBlack">
                    {config.relationshipsTitle}
                  </h3>
                  <p className="text-sm text-iconBlack/70">
                    {config.relationshipsDescription}
                  </p>
                </div>
              </div>
              {relationshipOptions.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-iconBlack/60">
                  No downstream network connections tracked for this role.
                </div>
              ) : (
                <div className="mt-5 grid gap-4 lg:grid-cols-3 2xl:grid-cols-4">
                  {visibleRelationships.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-iconBlack/60">
                      No linked records yet.
                    </div>
                  ) : (
                    visibleRelationships.map((option) => {
                      const relation = relationships[option.key];
                      const stats = relation?.stats;
                      const list = relation?.list ?? [];

                      return (
                        <div
                          key={option.key}
                          className="flex h-full flex-col rounded-2xl bg-infobg p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                                {option.label}
                              </p>
                              <p className="text-2xl font-semibold text-iconBlack">
                                {stats?.totalMembers ?? 0}
                              </p>
                              <p className="text-xs text-iconBlack/60">
                                Total mapped members
                              </p>
                            </div>
                            <Link
                              href={option.href}
                              className="rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-iconBlack transition hover:border-primary hover:text-primary"
                            >
                              View all
                            </Link>
                          </div>
                          <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-iconBlack">
                            <div className="rounded-xl bg-whiteBg px-3 py-2">
                              <p className="text-sm font-semibold text-iconBlack">
                                {stats?.activeMembers ?? 0}
                              </p>
                              <p className="text-[11px] text-iconBlack/60">
                                Active
                              </p>
                            </div>
                            <div className="rounded-xl bg-whiteBg px-3 py-2">
                              <p className="text-sm font-semibold text-iconBlack">
                                {stats?.inactiveMembers ?? 0}
                              </p>
                              <p className="text-[11px] text-iconBlack/60">
                                Inactive
                              </p>
                            </div>
                            <div className="rounded-xl bg-whiteBg px-3 py-2">
                              <p className="text-sm font-semibold text-iconBlack">
                                {stats?.uniqueStates ?? 0}
                              </p>
                              <p className="text-[11px] text-iconBlack/60">
                                States
                              </p>
                            </div>
                            <div className="rounded-xl bg-whiteBg px-3 py-2">
                              <p className="text-sm font-semibold text-iconBlack">
                                {stats?.uniqueCities ?? 0}
                              </p>
                              <p className="text-[11px] text-iconBlack/60">
                                Cities
                              </p>
                            </div>
                          </div>
                          <div className="mt-4 flex-1">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                              Recent connections
                            </h4>
                            {list.length ? (
                              <ul className="mt-2 space-y-2">
                                {list.map((item) => (
                                  <li
                                    key={item._id}
                                    className="rounded-xl bg-whiteBg px-3 py-2"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <p className="text-sm font-semibold text-iconBlack line-clamp-1">
                                          {item.name || "Unnamed"}
                                        </p>
                                        <p className="text-[11px] text-iconBlack/60">
                                          {item.code
                                            ? `#${item.code}`
                                            : "Code pending"}
                                        </p>
                                      </div>
                                      {item.status && (
                                        <span
                                          className={getStatusBadge(
                                            item.status
                                          )}
                                        >
                                          {formatStatus(item.status)}
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-1 text-[11px] text-iconBlack/60">
                                      {[item.city, item.state]
                                        .filter(Boolean)
                                        .join(", ") || "Location pending"}
                                    </p>
                                    {item.createdAt && (
                                      <p className="text-[11px] text-iconBlack/60">
                                        Joined{" "}
                                        {dayjs(item.createdAt).format(
                                          "DD MMM YYYY"
                                        )}
                                      </p>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-2 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-4 text-xs text-iconBlack/60">
                                No linked records yet.
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </Wrapper>
    </AuthGuard>
  );
}

const monthLabel = (year: number, month: number) =>
  dayjs()
    .set("year", year)
    .set("month", month - 1)
    .format("MMM YYYY");

const weekdayLabel = (value?: number) => {
  const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  if (value === undefined || value === null) return "N/A";
  return labels[value] ?? "N/A";
};

const compactNumber = (value?: number) => {
  if (!value) return "0";
  try {
    return new Intl.NumberFormat("en-IN", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  } catch {
    if (Math.abs(value) >= 1_000_000)
      return `${(value / 1_000_000).toFixed(1)}M`;
    if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    return value.toString();
  }
};

const quickOrderRanges = [
  { label: "Last 7d", value: "7" },
  { label: "Last 30d", value: "30" },
  { label: "Last 90d", value: "90" },
];

function SalesPersonDetailView({ memberId }: { memberId: string }) {
  const router = useRouter();

  const [overviewState, setOverviewState] = useState<{
    loading: boolean;
    data: OverviewResponse | null;
    error: string;
  }>({ loading: true, data: null, error: "" });

  const [orderFilters, setOrderFilters] = useState({
    status: "all",
    from: "",
    to: "",
    page: 1,
    limit: 10,
    range: "30",
  });
  const [orderState, setOrderState] = useState<{
    loading: boolean;
    records: OrderRecord[];
    pagination: PaginationState;
    error: string;
  }>({
    loading: true,
    records: [],
    pagination: null,
    error: "",
  });

  const [attendanceRange, setAttendanceRange] = useState("30");
  const [attendanceState, setAttendanceState] = useState<{
    loading: boolean;
    records: AttendanceRecordLite[];
    pagination: PaginationState;
    error: string;
  }>({
    loading: true,
    records: [],
    pagination: null,
    error: "",
  });

  const [visitFilters, setVisitFilters] = useState({
    range: "30",
    status: "all",
    page: 1,
    limit: 10,
  });
  const [visitState, setVisitState] = useState<{
    loading: boolean;
    records: VisitRecordLite[];
    pagination: PaginationState;
    error: string;
  }>({
    loading: true,
    records: [],
    pagination: null,
    error: "",
  });

  const [activeTab, setActiveTab] = useState<"attendance" | "visits">(
    "attendance"
  );

  const fetchOverview = useCallback(async () => {
    if (!memberId) return;
    setOverviewState({ loading: true, data: null, error: "" });
    try {
      const response: any = await Fetch(
        `/api/network/member/sales-person/${memberId}/overview`,
        {},
        15000,
        true,
        false
      );
      if (response?.success) {
        setOverviewState({ loading: false, data: response.data, error: "" });
      } else {
        setOverviewState({
          loading: false,
          data: null,
          error: response?.message || "Failed to load overview",
        });
      }
    } catch (error: any) {
      setOverviewState({
        loading: false,
        data: null,
        error: error?.message || "Failed to load overview",
      });
    }
  }, [memberId]);

  const fetchOrders = useCallback(async () => {
    if (!memberId) return;
    setOrderState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const params: Record<string, any> = {
        sellerId: memberId,
        page: orderFilters.page,
        limit: orderFilters.limit,
        sortKey: "createdAt",
        sortDir: "desc",
      };

      if (orderFilters.status !== "all") {
        params.status = orderFilters.status;
      }

      if (orderFilters.range !== "custom") {
        const rangeDays = Number(orderFilters.range);
        if (!Number.isNaN(rangeDays) && rangeDays > 0) {
          params["createdAt__gte"] = dayjs()
            .subtract(rangeDays - 1, "day")
            .format("YYYY-MM-DD");
          params["createdAt__lte"] = dayjs().format("YYYY-MM-DD");
        }
      } else {
        if (orderFilters.from) {
          params["createdAt__gte"] = orderFilters.from;
        }
        if (orderFilters.to) {
          params["createdAt__lte"] = orderFilters.to;
        }
      }

      const response: any = await Fetch(
        "/api/orders",
        params,
        15000,
        true,
        false
      );

      if (response?.success) {
        const payload = response?.data;
        setOrderState({
          loading: false,
          records: payload?.result ?? [],
          pagination: payload?.pagination ?? null,
          error: "",
        });
      } else {
        setOrderState({
          loading: false,
          records: [],
          pagination: null,
          error: response?.message || "Failed to fetch orders",
        });
      }
    } catch (error: any) {
      setOrderState({
        loading: false,
        records: [],
        pagination: null,
        error: error?.message || "Failed to fetch orders",
      });
    }
  }, [memberId, orderFilters]);

  const fetchAttendance = useCallback(async () => {
    if (!memberId) return;
    setAttendanceState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const rangeDays = Number(attendanceRange);
      const params: Record<string, any> = {
        salesPersonId: memberId,
        page: 1,
        limit: 10,
        sortKey: "visitDate",
        sortDir: "desc",
      };

      if (!Number.isNaN(rangeDays) && rangeDays > 0) {
        params.startDate = dayjs()
          .subtract(rangeDays - 1, "day")
          .format("YYYY-MM-DD");
        params.endDate = dayjs().format("YYYY-MM-DD");
      }

      const response: any = await Fetch(
        "/api/sales/attendance",
        params,
        12000,
        true,
        false
      );

      if (response?.success) {
        const payload = response?.data;
        setAttendanceState({
          loading: false,
          records: payload?.result ?? payload ?? [],
          pagination: payload?.pagination ?? null,
          error: "",
        });
      } else {
        setAttendanceState({
          loading: false,
          records: [],
          pagination: null,
          error: response?.message || "Failed to fetch attendance records",
        });
      }
    } catch (error: any) {
      setAttendanceState({
        loading: false,
        records: [],
        pagination: null,
        error: error?.message || "Failed to fetch attendance records",
      });
    }
  }, [memberId, attendanceRange]);

  const fetchVisits = useCallback(async () => {
    if (!memberId) return;
    setVisitState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const rangeDays = Number(visitFilters.range);
      const params: Record<string, any> = {
        salesPersonId: memberId,
        page: visitFilters.page,
        limit: visitFilters.limit,
        sortKey: "visitDate",
        sortDir: "desc",
      };
      if (visitFilters.status !== "all") {
        params.status = visitFilters.status;
      }
      if (!Number.isNaN(rangeDays) && rangeDays > 0) {
        params.startDate = dayjs()
          .subtract(rangeDays - 1, "day")
          .format("YYYY-MM-DD");
        params.endDate = dayjs().format("YYYY-MM-DD");
      }

      const response: any = await Fetch(
        "/api/sales/visits",
        params,
        12000,
        true,
        false
      );

      if (response?.success) {
        const payload = response?.data;
        setVisitState({
          loading: false,
          records: payload?.result ?? [],
          pagination: payload?.pagination ?? null,
          error: "",
        });
      } else {
        setVisitState({
          loading: false,
          records: [],
          pagination: null,
          error: response?.message || "Failed to fetch visit logs",
        });
      }
    } catch (error: any) {
      setVisitState({
        loading: false,
        records: [],
        pagination: null,
        error: error?.message || "Failed to fetch visit logs",
      });
    }
  }, [memberId, visitFilters]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  useEffect(() => {
    fetchVisits();
  }, [fetchVisits]);

  const member = overviewState.data?.member;
  const orderStats = useMemo(
    () => overviewState.data?.orders?.stats ?? {},
    [overviewState.data?.orders?.stats]
  );
  const attendanceStats = useMemo(
    () => overviewState.data?.attendance?.stats ?? {},
    [overviewState.data?.attendance?.stats]
  );
  const visitStats = useMemo(
    () => overviewState.data?.visits?.stats ?? {},
    [overviewState.data?.visits?.stats]
  );
  const beatPlans = useMemo(
    () => overviewState.data?.beatPlans ?? [],
    [overviewState.data?.beatPlans]
  );
  const recentOrders = useMemo(
    () => overviewState.data?.orders?.recent ?? [],
    [overviewState.data?.orders?.recent]
  );
  const relationships = useMemo(
    () => overviewState.data?.relationships ?? {},
    [overviewState.data?.relationships]
  );

  const relationshipConfig = useMemo(
    () =>
      [
        {
          key: "distributors",
          label: "Distributors",
          href: "/dashboard/sales-network/distributors",
        },
        {
          key: "dealers",
          label: "Dealers",
          href: "/dashboard/sales-network/dealers",
        },
        {
          key: "consumers",
          label: "Consumers",
          href: "/dashboard/sales-network/consumers",
        },
        {
          key: "carpenters",
          label: "Carpenters",
          href: "/dashboard/sales-network/carpenters",
        },
        {
          key: "workshopOwners",
          label: "Workshop Owners",
          href: "/dashboard/sales-network/workshop-owners",
        },
      ] as const,
    []
  );

  const visibleRelationships = useMemo(
    () =>
      relationshipConfig.filter(
        (config) => (relationships[config.key]?.stats?.totalMembers ?? 0) > 0
      ),
    [relationships, relationshipConfig]
  );

  const orderTrendData = useMemo(
    () =>
      (overviewState.data?.orders?.trend ?? []).map((entry) => ({
        label: monthLabel(entry.year, entry.month),
        orders: entry.totalOrders,
        revenue: Number(entry.finalAmount ?? 0),
        average: Number(entry.averageOrderValue ?? 0),
        pending: entry.pendingOrders ?? 0,
        delivered: entry.deliveredOrders ?? 0,
      })),
    [overviewState.data?.orders?.trend]
  );

  const orderSparklineData = useMemo(
    () =>
      (overviewState.data?.orders?.sparkline ?? []).map((entry) => ({
        label: dayjs(entry.date).format("DD MMM"),
        totalOrders: entry.totalOrders,
        revenue: entry.revenue,
      })),
    [overviewState.data?.orders?.sparkline]
  );

  const visitMonthlyData = useMemo(
    () =>
      (overviewState.data?.visits?.monthly ?? []).map((entry) => ({
        label: monthLabel(entry.year, entry.month),
        totalVisits: entry.totalVisits,
        completed: entry.completed,
        inProgress: entry.inProgress,
        completionRate: Number((entry.completionRate ?? 0) * 100),
      })),
    [overviewState.data?.visits?.monthly]
  );

  const visitSparklineData = useMemo(
    () =>
      (overviewState.data?.visits?.sparkline ?? []).map((entry) => ({
        label: dayjs(entry.date).format("DD MMM"),
        totalVisits: entry.totalVisits,
        completed: entry.completed,
      })),
    [overviewState.data?.visits?.sparkline]
  );

  const addressSegments = useMemo(() => {
    if (!member?.address) return [];
    const { address } = member;
    const parts = [
      address?.line1,
      address?.line2,
      address?.landmark,
      address?.area,
    ].filter(Boolean);
    const city = address?.cityId?.name;
    const state = address?.stateId?.name;
    const country = address?.countryId?.name;
    const pincode = address?.pincodeId?.code;
    const locationLine = [city, state, country].filter(Boolean).join(", ");
    if (locationLine) parts.push(locationLine);
    if (pincode) parts.push(`PIN: ${pincode}`);
    return parts;
  }, [member]);

  const revenueInsights = useMemo(() => {
    const gross = Number(orderStats?.totalAmount ?? 0);
    const net = Number(orderStats?.finalAmount ?? 0);
    const discount = Number(orderStats?.discountGiven ?? 0);
    const paidAmount = Number(orderStats?.paymentAmounts?.paid ?? 0);
    const outstanding = Number(orderStats?.paymentAmounts?.pending ?? 0);

    const bestMonth = orderTrendData.reduce<{
      month?: string;
      revenue: number;
    }>(
      (acc, entry) =>
        entry.revenue > acc.revenue
          ? { month: entry.label, revenue: entry.revenue }
          : acc,
      { revenue: 0 }
    );

    const bestVisitMonth = visitMonthlyData.reduce<{
      month?: string;
      completionRate: number;
    }>(
      (acc, entry) =>
        entry.completionRate > acc.completionRate
          ? { month: entry.label, completionRate: entry.completionRate }
          : acc,
      { completionRate: 0 }
    );

    const insights: Array<{ title: string; detail: string }> = [];
    if (bestMonth.month) {
      insights.push({
        title: "Peak revenue month",
        detail: `${bestMonth.month} · ${formatCurrency(bestMonth.revenue)}`,
      });
    }
    if (outstanding > 0) {
      insights.push({
        title: "Outstanding collections",
        detail: `${formatCurrency(outstanding)} pending across ${
          orderStats?.paymentBreakdown?.pending ?? 0
        } orders`,
      });
    }
    if (bestVisitMonth.month) {
      insights.push({
        title: "Highest visit completion",
        detail: `${
          bestVisitMonth.month
        } · ${bestVisitMonth.completionRate.toFixed(1)}%`,
      });
    }
    if (attendanceStats?.totalRecords) {
      insights.push({
        title: "Average visits / day",
        detail: `${(
          (attendanceStats?.completedVisits ?? 0) /
          Math.max(attendanceStats?.completedDays ?? 1, 1)
        ).toFixed(1)} visits`,
      });
    }
    return {
      gross,
      net,
      discount,
      paidAmount,
      outstanding,
      insights,
    };
  }, [orderStats, orderTrendData, visitMonthlyData, attendanceStats]);

  const handleQuickRange = (value: string) => {
    setOrderFilters((prev) => ({
      ...prev,
      range: value,
      from: "",
      to: "",
      page: 1,
    }));
  };

  const handleOrderPageChange = (direction: "prev" | "next") => {
    setOrderFilters((prev) => ({
      ...prev,
      page:
        direction === "prev"
          ? Math.max(prev.page - 1, 1)
          : Math.min(
              prev.page + 1,
              (orderState.pagination?.totalPages ?? prev.page + 1) || 1
            ),
    }));
  };

  const resetOrderFilters = () => {
    setOrderFilters({
      status: "all",
      from: "",
      to: "",
      page: 1,
      limit: 10,
      range: "30",
    });
  };

  return (
    <AuthGuard>
      <Wrapper>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6">
          <div>
            <button
              onClick={() => router.back()}
              className="inline-flex items-center rounded-full border border-gray-200 bg-white px-4 py-1 text-sm font-semibold text-iconBlack transition hover:border-primary hover:text-primary"
            >
              ← Back
            </button>
            <h1 className="mt-4 text-3xl font-bold text-iconBlack">
              Sales Person Intelligence
            </h1>
            <p className="mt-1 text-sm text-iconBlack/80">
              Drill into performance, revenue momentum, and field engagement for
              this representative.
            </p>
          </div>
          <div className="hidden text-iconBlack rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-6 py-4 md:block">
            <p className="text-xs font-bold uppercase tracking-wide">status</p>
            <p className="mt-1 text-sm font-medium text-green-500">
              {formatStatus(member?.status)}
            </p>
          </div>
        </div>

        {overviewState.loading ? (
          <Loader />
        ) : overviewState.error ? (
          <div className="rounded-2xl bg-rose-50 p-4 text-rose-700">
            {overviewState.error}
          </div>
        ) : (
          <div className="space-y-4">
            <section className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)]">
              <div className="rounded-3xl bg-whiteBg p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                      Sales Person
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-iconBlack">
                      {member?.name || "Unnamed"}
                    </h2>
                    <p className="mt-1 text-sm text-iconBlack/70">
                      {member?.code
                        ? `Code • ${member.code}`
                        : "Code unavailable"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {member?.phone && (
                      <Link
                        href={`tel:${member.phone}`}
                        className="rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-iconBlack transition hover:bg-primary/20"
                      >
                        Call
                      </Link>
                    )}
                    {member?.email && (
                      <Link
                        href={`mailto:${member.email}`}
                        className="rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-iconBlack transition hover:border-primary"
                      >
                        Email
                      </Link>
                    )}
                  </div>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <div className="rounded-2xl border border-gray-100 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                      Role
                    </p>
                    <p className="mt-2 text-base font-semibold text-iconBlack">
                      Field Sales Representative
                    </p>
                    <p className="mt-1 text-xs text-iconBlack/70">
                      {formatStatus(member?.status)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                      Reporting
                    </p>
                    <div className="mt-2 space-y-1 text-sm text-iconBlack">
                      {member?.parentSalesPerson?.name && (
                        <p>Manager • {member.parentSalesPerson.name}</p>
                      )}
                      {member?.parentDistributor?.name && (
                        <p>Distributor • {member.parentDistributor.name}</p>
                      )}
                      {member?.parentDealer?.name && (
                        <p>Dealer • {member.parentDealer.name}</p>
                      )}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-gray-100 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                      Territory Footprint
                    </p>
                    <p className="mt-2 text-sm font-medium text-iconBlack">
                      {addressSegments.join(", ") || "Address not captured"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-whiteBg p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack">
                  Revenue Snapshot
                </p>
                <div className="mt-4 grid gap-4">
                  <div className="rounded-2xl bg-infobg px-4 py-3">
                    <p className="text-xs uppercase tracking-wide text-primary/70">
                      Net Revenue
                    </p>
                    <p className="mt-2 text-2xl font-semibold text-iconBlack">
                      {formatCurrency(revenueInsights.net)}
                    </p>
                    <p className="mt-1 text-xs text-primary/60">
                      Gross booked • {formatCurrency(revenueInsights.gross)}
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-infobg px-4 py-3">
                      <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                        Collected
                      </p>
                      <p className="mt-1 text-lg font-semibold text-emerald-600">
                        {formatCurrency(revenueInsights.paidAmount)}
                      </p>
                      <p className="text-xs text-iconBlack/60">
                        {orderStats?.paymentBreakdown?.paid ?? 0} orders closed
                      </p>
                    </div>
                    <div className="rounded-2xl bg-infobg px-4 py-3">
                      <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                        Outstanding
                      </p>
                      <p className="mt-1 text-lg font-semibold text-amber-600">
                        {formatCurrency(revenueInsights.outstanding)}
                      </p>
                      <p className="text-xs text-iconBlack/60">
                        {orderStats?.paymentBreakdown?.pending ?? 0} orders
                        pending
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-infobg px-4 py-3">
                    <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                      Discounts Extended
                    </p>
                    <p className="mt-1 text-lg font-semibold text-rose-600">
                      {formatCurrency(revenueInsights.discount)}
                    </p>
                    <p className="text-xs text-iconBlack/60">
                      Net of {formatCurrency(revenueInsights.gross)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid gap-4 2xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
              <div className="rounded-3xl bg-whiteBg p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-iconBlack">
                      Monthly Order & Revenue Performance
                    </h3>
                    <p className="text-sm text-iconBlack/70">
                      Track booking velocity and net realization across the last
                      12 months.
                    </p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    {orderTrendData.length} months
                  </span>
                </div>
                <div className="mt-5 h-72">
                  {orderTrendData.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={orderTrendData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                        <YAxis
                          yAxisId="left"
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) =>
                            compactNumber(Number(value))
                          }
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) =>
                            compactNumber(Number(value))
                          }
                        />
                        <Tooltip
                          cursor={{ strokeDasharray: "3 3" }}
                          formatter={(value, name) =>
                            name === "revenue"
                              ? [formatCurrency(Number(value)), "Revenue"]
                              : [Number(value).toLocaleString(), "Orders"]
                          }
                          labelFormatter={(label) => label}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="revenue"
                          name="Revenue"
                          stroke="#0ea5e9"
                          strokeWidth={3}
                          dot={{ r: 3 }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="orders"
                          name="Orders"
                          stroke="#6366f1"
                          strokeWidth={3}
                          dot={{ r: 3 }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-gray-200 text-sm text-iconBlack/60">
                      Not enough order history to plot a trend yet.
                    </div>
                  )}
                </div>
              </div>
              <div className="grid gap-4">
                <div className="rounded-3xl bg-whiteBg p-4">
                  <h3 className="text-base font-semibold text-iconBlack">
                    Order Momentum (Daily)
                  </h3>
                  <p className="text-xs text-iconBlack/70">
                    Rolling 2-week view of orders converted and revenue booked.
                  </p>
                  <div className="mt-4 h-40">
                    {orderSparklineData.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={orderSparklineData}>
                          <defs>
                            <linearGradient
                              id="orderSparkGradient"
                              x1="0"
                              x2="0"
                              y1="0"
                              y2="1"
                            >
                              <stop
                                offset="5%"
                                stopColor="#6366f1"
                                stopOpacity={0.4}
                              />
                              <stop
                                offset="95%"
                                stopColor="#6366f1"
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            tickFormatter={(value) =>
                              compactNumber(Number(value))
                            }
                          />
                          <Tooltip
                            formatter={(value, name) =>
                              name === "revenue"
                                ? [formatCurrency(Number(value)), "Revenue"]
                                : [Number(value).toString(), "Orders"]
                            }
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            name="Revenue"
                            stroke="#6366f1"
                            fill="url(#orderSparkGradient)"
                            strokeWidth={2}
                            dot={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-gray-200 text-xs text-iconBlack/60">
                        Daily booking data unavailable.
                      </div>
                    )}
                  </div>
                </div>
                <div className="rounded-3xl bg-whiteBg p-4">
                  <h3 className="text-base font-semibold text-iconBlack">
                    Visit Effectiveness
                  </h3>
                  <p className="text-xs text-iconBlack/70">
                    Compare planned vs completed visits per month.
                  </p>
                  <div className="mt-4 h-40">
                    {visitMonthlyData.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={visitMonthlyData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#F1F5F9"
                          />
                          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            tickFormatter={(value) => Number(value).toFixed(0)}
                          />
                          <Tooltip />
                          <Bar
                            dataKey="completed"
                            name="Completed"
                            fill="#22c55e"
                          />
                          <Bar
                            dataKey="inProgress"
                            name="In Progress"
                            fill="#f97316"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-gray-200 text-xs text-iconBlack/60">
                        Not enough visit data to plot chart.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-3xl bg-whiteBg p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-iconBlack">
                    Beat Plan Coverage
                  </h3>
                  <p className="text-sm text-iconBlack/70">
                    Snapshot of configured plans, dealer touchpoints, and weekly
                    cadence.
                  </p>
                </div>
                <span className="rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-iconBlack">
                  {beatPlans.length} plans
                </span>
              </div>
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                {beatPlans.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-iconBlack/60">
                    No beat plans have been synced with this sales person yet.
                    Assign a plan to unlock territory and cadence insights.
                  </div>
                )}
                {beatPlans.map((plan) => {
                  const dealerEntries = Array.isArray(plan.planDealers)
                    ? plan.planDealers
                    : [];
                  const dealerChips = dealerEntries
                    .slice(0, 4)
                    .map((dealer: any, idx: number) => {
                      const dealerName =
                        typeof dealer?.dealer === "string"
                          ? dealer.dealer
                          : dealer?.dealer?.name || "Dealer";
                      const windowLabel =
                        dealer?.visitWindowStart && dealer?.visitWindowEnd
                          ? `${dealer.visitWindowStart} - ${dealer.visitWindowEnd}`
                          : dealer?.visitWindowStart ||
                            dealer?.visitWindowEnd ||
                            null;
                      return { dealerName, windowLabel, key: idx };
                    });
                  const hasDealerTargets = dealerEntries.length > 0;

                  return (
                    <div
                      key={plan._id}
                      className="rounded-2xl border border-gray-100 bg-white p-4 transition hover:border-primary/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                            Beat Plan
                          </p>
                          <h4 className="text-lg font-semibold text-iconBlack">
                            {plan.name}
                          </h4>
                          {plan.territory && (
                            <p className="text-xs text-iconBlack/60">
                              Territory · {plan.territory}
                            </p>
                          )}
                        </div>
                        <span className={getStatusBadge(plan.status)}>
                          {formatStatus(plan.status)}
                        </span>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-gray-50 px-4 py-3">
                          <p className="text-[11px] uppercase tracking-wide text-iconBlack/50">
                            Dealer Targets
                          </p>
                          <p className="mt-1 text-lg font-semibold text-iconBlack">
                            {hasDealerTargets
                              ? dealerEntries.length
                              : plan.totalVisits}
                          </p>
                          <p className="text-xs text-iconBlack/60">
                            {hasDealerTargets
                              ? "Unique partners covered"
                              : `Weekly visits configured · ${plan.activeDays} active days`}
                          </p>
                        </div>
                        <div className="rounded-xl bg-gray-50 px-4 py-3 space-y-1">
                          <p className="text-[11px] uppercase tracking-wide text-iconBlack/50">
                            Effective Window
                          </p>
                          <p className="text-xs text-iconBlack/70">
                            {plan.effectiveFrom
                              ? dayjs(plan.effectiveFrom).format("DD MMM YYYY")
                              : "Not set"}
                          </p>
                          <p className="text-xs text-iconBlack/60">
                            {plan.effectiveTo
                              ? `Ends ${dayjs(plan.effectiveTo).format(
                                  "DD MMM YYYY"
                                )}`
                              : "No end date"}
                          </p>
                          <p className="text-[11px] uppercase tracking-wide text-iconBlack/50 pt-2">
                            Reminder
                          </p>
                          <p className="text-xs text-iconBlack/70">
                            {plan.notificationTime
                              ? dayjs(plan.notificationTime, [
                                  "HH:mm",
                                  "HH:mm:ss",
                                ]).format("hh:mm A")
                              : "Not scheduled"}
                          </p>
                        </div>
                      </div>
                      {hasDealerTargets ? (
                        <div className="mt-4 space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                            Dealer highlights
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {dealerChips.map((chip) => (
                              <span
                                key={`${plan._id}-dealer-${chip.key}`}
                                className="rounded-full border border-gray-200 px-3 py-1 text-xs text-iconBlack bg-gray-50"
                              >
                                {chip.dealerName}
                                {chip.windowLabel
                                  ? ` · ${chip.windowLabel}`
                                  : ""}
                              </span>
                            ))}
                          </div>
                          {dealerEntries.length > 4 && (
                            <p className="text-xs text-iconBlack/60">
                              +{dealerEntries.length - 4} additional dealers
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="mt-4 space-y-2">
                          {plan.schedule.slice(0, 4).map((day) => (
                            <div
                              key={`${plan._id}-${day.dayOfWeek}`}
                              className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2"
                            >
                              <div>
                                <p className="text-sm font-semibold text-iconBlack">
                                  {weekdayLabel(day.dayOfWeek)}
                                </p>
                                <p className="text-[11px] text-iconBlack/60">
                                  {day.preview
                                    .map((visit) => visit.dealerName)
                                    .filter(Boolean)
                                    .join(", ") || "Dealer assignments pending"}
                                </p>
                              </div>
                              <span className="rounded-full bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
                                {day.visitCount} visits
                              </span>
                            </div>
                          ))}
                          {plan.schedule.length > 4 && (
                            <p className="text-xs text-iconBlack/60">
                              +{plan.schedule.length - 4} more scheduled days
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl bg-whiteBg p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-iconBlack">
                    Network Relationships
                  </h3>
                  <p className="text-sm text-iconBlack/70">
                    Visibility into the downstream partners linked to this sales
                    person across the hierarchy.
                  </p>
                </div>
              </div>
              <div className="mt-5 grid gap-4 lg:grid-cols-3 2xl:grid-cols-4">
                {visibleRelationships.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-iconBlack/60">
                    No downstream network connections recorded for this sales
                    person yet.
                  </div>
                )}
                {visibleRelationships.map((config) => {
                  const relation = relationships[config.key];
                  const stats = relation?.stats;
                  const list = relation?.list ?? [];

                  return (
                    <div
                      key={config.key}
                      className="flex h-full flex-col rounded-2xl bg-infobg p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                            {config.label}
                          </p>
                          <p className="text-2xl font-semibold text-iconBlack">
                            {stats?.totalMembers ?? 0}
                          </p>
                          <p className="text-xs text-iconBlack/60">
                            Total mapped members
                          </p>
                        </div>
                        <Link
                          href={config.href}
                          className="rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-iconBlack transition hover:border-primary hover:text-primary"
                        >
                          View all
                        </Link>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-iconBlack">
                        <div className="rounded-xl bg-whiteBg px-3 py-2">
                          <p className="text-sm font-semibold text-iconBlack">
                            {stats?.activeMembers ?? 0}
                          </p>
                          <p className="text-[11px] text-iconBlack/60">
                            Active
                          </p>
                        </div>
                        <div className="rounded-xl bg-whiteBg px-3 py-2">
                          <p className="text-sm font-semibold text-iconBlack">
                            {stats?.inactiveMembers ?? 0}
                          </p>
                          <p className="text-[11px] text-iconBlack/60">
                            Inactive
                          </p>
                        </div>
                        <div className="rounded-xl bg-whiteBg px-3 py-2">
                          <p className="text-sm font-semibold text-iconBlack">
                            {stats?.uniqueStates ?? 0}
                          </p>
                          <p className="text-[11px] text-iconBlack/60">
                            States
                          </p>
                        </div>
                        <div className="rounded-xl bg-whiteBg px-3 py-2">
                          <p className="text-sm font-semibold text-iconBlack">
                            {stats?.uniqueCities ?? 0}
                          </p>
                          <p className="text-[11px] text-iconBlack/60">
                            Cities
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex-1">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-iconBlack/60">
                          Recent connections
                        </h4>
                        {list.length ? (
                          <ul className="mt-2 space-y-2">
                            {list.map((item) => (
                              <li
                                key={item._id}
                                className="rounded-xl bg-whiteBg px-3 py-2"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-iconBlack line-clamp-1">
                                      {item.name || "Unnamed"}
                                    </p>
                                    <p className="text-[11px] text-iconBlack/60">
                                      {item.code
                                        ? `#${item.code}`
                                        : "Code pending"}
                                    </p>
                                  </div>
                                  {item.status && (
                                    <span
                                      className={getStatusBadge(item.status)}
                                    >
                                      {formatStatus(item.status)}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-[11px] text-iconBlack/60">
                                  {[item.city, item.state]
                                    .filter(Boolean)
                                    .join(", ") || "Location pending"}
                                </p>
                                {item.createdAt && (
                                  <p className="text-[11px] text-iconBlack/60">
                                    Joined{" "}
                                    {dayjs(item.createdAt).format(
                                      "DD MMM YYYY"
                                    )}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-2 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-4 text-xs text-iconBlack/60">
                            No linked records yet.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl bg-whiteBg p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-iconBlack">
                    Order History
                  </h3>
                  <p className="text-sm text-iconBlack/70">
                    Filterable ledger of all orders closed or managed by this
                    rep.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {quickOrderRanges.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => handleQuickRange(option.value)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                        orderFilters.range === option.value
                          ? "bg-primary text-white"
                          : "border border-gray-200 text-iconBlack hover:border-primary hover:text-primary"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                  <button
                    onClick={() => handleQuickRange("custom")}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      orderFilters.range === "custom"
                        ? "bg-primary text-white"
                        : "border border-gray-200 text-iconBlack hover:border-primary hover:text-primary"
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <select
                  value={orderFilters.status}
                  onChange={(event) =>
                    setOrderFilters((prev) => ({
                      ...prev,
                      status: event.target.value,
                      page: 1,
                    }))
                  }
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm text-iconBlack focus:border-primary focus:outline-none"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="returned">Returned</option>
                </select>
                <input
                  type="date"
                  value={orderFilters.from}
                  onChange={(event) =>
                    setOrderFilters((prev) => ({
                      ...prev,
                      from: event.target.value,
                      range: "custom",
                      page: 1,
                    }))
                  }
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm text-iconBlack focus:border-primary focus:outline-none"
                />
                <input
                  type="date"
                  value={orderFilters.to}
                  onChange={(event) =>
                    setOrderFilters((prev) => ({
                      ...prev,
                      to: event.target.value,
                      range: "custom",
                      page: 1,
                    }))
                  }
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm text-iconBlack focus:border-primary focus:outline-none"
                />
                <button
                  onClick={resetOrderFilters}
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-iconBlack transition hover:border-primary hover:text-primary"
                >
                  Reset
                </button>
              </div>

              <div className="mt-5 overflow-x-auto rounded-2xl border border-gray-100">
                <table className="min-w-full divide-y divide-gray-100 text-sm">
                  <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-iconBlack/70">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {orderState.loading ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center">
                          <Loader />
                        </td>
                      </tr>
                    ) : orderState.error ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-6 text-center text-sm text-rose-600"
                        >
                          {orderState.error}
                        </td>
                      </tr>
                    ) : orderState.records.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-6 text-center text-sm text-iconBlack/60"
                        >
                          No orders matched the current filters.
                        </td>
                      </tr>
                    ) : (
                      orderState.records.map((order) => (
                        <tr key={order._id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-semibold text-iconBlack">
                            {order.orderData?.orderCode ||
                              `#${order._id.slice(-8).toUpperCase()}`}
                          </td>
                          <td className="px-4 py-3 text-iconBlack/70">
                            {order.createdAt
                              ? dayjs(order.createdAt).format(
                                  "DD MMM YYYY, hh:mm A"
                                )
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-iconBlack/70">
                            {order.buyer?.name || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span className={getStatusBadge(order.status)}>
                              {formatStatus(order.status)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={getStatusBadge(order.paymentStatus)}
                            >
                              {formatStatus(order.paymentStatus)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-iconBlack">
                            {formatCurrency(order.finalAmount || 0)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {orderState.pagination && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-iconBlack/70">
                  <p>
                    Page {orderState.pagination.currentPage} of{" "}
                    {orderState.pagination.totalPages} •{" "}
                    {orderState.pagination.totalItems} orders
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOrderPageChange("prev")}
                      disabled={orderState.pagination.currentPage <= 1}
                      className="rounded-full border border-gray-200 px-4 py-2 font-semibold transition hover:border-primary hover:text-iconBlack disabled:cursor-not-allowed disabled:border-gray-100 disabled:text-gray-400"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => handleOrderPageChange("next")}
                      disabled={
                        orderState.pagination.currentPage >=
                        orderState.pagination.totalPages
                      }
                      className="rounded-full border border-gray-200 px-4 py-2 font-semibold transition hover:border-primary hover:text-iconBlack disabled:cursor-not-allowed disabled:border-gray-100 disabled:text-gray-400"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-3xl bg-whiteBg p-4">
              <div className="flex flex-wrap items-center gap-2 rounded-full bg-gray-100 p-1 text-sm font-semibold text-iconBlack">
                {[
                  { key: "attendance", label: "Attendance Insights" },
                  { key: "visits", label: "Visit Logs" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() =>
                      setActiveTab(tab.key as "attendance" | "visits")
                    }
                    className={`flex-1 rounded-full px-4 py-2 transition ${
                      activeTab === tab.key
                        ? "bg-white text-primary"
                        : "text-iconBlack"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === "attendance" ? (
                <div className="mt-6 space-y-6">
                  <div className="grid gap-4 md:grid-cols-4">
                    {[
                      {
                        label: "Active Days",
                        value: attendanceStats?.completedDays ?? 0,
                        helper: `${attendanceStats?.totalRecords ?? 0} records`,
                      },
                      {
                        label: "Open Visits",
                        value: attendanceStats?.openVisits ?? 0,
                        helper: `In progress • ${
                          attendanceStats?.inProgressDays ?? 0
                        } days`,
                      },
                      {
                        label: "Total Check-ins",
                        value: attendanceStats?.totalVisits ?? 0,
                        helper: `${
                          attendanceStats?.completedVisits ?? 0
                        } completed`,
                      },
                      {
                        label: "Field Hours Logged",
                        value: formatMinutes(
                          attendanceStats?.totalDurationMinutes ?? 0
                        ),
                        helper: "Across recorded attendance",
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-gray-100 px-4 py-3"
                      >
                        <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                          {card.label}
                        </p>
                        <p className="mt-2 text-lg font-semibold text-iconBlack">
                          {card.value}
                        </p>
                        <p className="text-xs text-iconBlack/60">
                          {card.helper}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {["7", "30", "90"].map((range) => (
                        <button
                          key={range}
                          onClick={() => setAttendanceRange(range)}
                          className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                            attendanceRange === range
                              ? "bg-primary text-white"
                              : "border border-gray-200 text-iconBlack hover:border-primary hover:text-primary"
                          }`}
                        >
                          Last {range}d
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-iconBlack/60">
                      Showing activity for the selected window.
                    </p>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-gray-100">
                    <table className="min-w-full divide-y divide-gray-100 text-sm">
                      <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-iconBlack/70">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Plan</th>
                          <th className="px-4 py-3">Visits</th>
                          <th className="px-4 py-3">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {attendanceState.loading ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-6 text-center">
                              <Loader />
                            </td>
                          </tr>
                        ) : attendanceState.error ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-4 py-6 text-center text-sm text-rose-600"
                            >
                              {attendanceState.error}
                            </td>
                          </tr>
                        ) : attendanceState.records.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-4 py-6 text-center text-sm text-iconBlack/60"
                            >
                              No attendance captured for the selected range.
                            </td>
                          </tr>
                        ) : (
                          attendanceState.records.map((record) => (
                            <tr key={record._id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-iconBlack/70">
                                {record.visitDate
                                  ? dayjs(record.visitDate).format(
                                      "DD MMM YYYY"
                                    )
                                  : "—"}
                              </td>
                              <td className="px-4 py-3">
                                <span className={getStatusBadge(record.status)}>
                                  {formatStatus(record.status)}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-iconBlack/70">
                                {record.beatPlan?.name || "Unassigned"}
                              </td>
                              <td className="px-4 py-3 text-iconBlack/70">
                                {record.summary?.completedVisits ?? 0} /{" "}
                                {record.summary?.totalVisits ?? 0}
                              </td>
                              <td className="px-4 py-3 text-iconBlack/70">
                                {formatMinutes(
                                  record.summary?.totalDurationMinutes ?? 0
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-6">
                  <div className="grid gap-4 md:grid-cols-4">
                    {[
                      {
                        label: "Total Visits",
                        value: visitStats?.totalVisits ?? 0,
                        helper: "Across selected window",
                      },
                      {
                        label: "Completed",
                        value: visitStats?.completedVisits ?? 0,
                        helper: `${
                          visitStats?.inProgressVisits ?? 0
                        } in progress`,
                      },
                      {
                        label: "With Outcomes",
                        value: visitStats?.withOutcome ?? 0,
                        helper: "Feedback captured",
                      },
                      {
                        label: "Avg Duration",
                        value: formatMinutes(
                          visitStats?.averageDurationMinutes ?? 0
                        ),
                        helper: "Per completed visit",
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-gray-100 px-4 py-3"
                      >
                        <p className="text-xs uppercase tracking-wide text-iconBlack/60">
                          {card.label}
                        </p>
                        <p className="mt-2 text-lg font-semibold text-iconBlack">
                          {card.value}
                        </p>
                        <p className="text-xs text-iconBlack/60">
                          {card.helper}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-gray-100 p-4">
                    <h4 className="text-sm font-semibold text-iconBlack">
                      Visit Sparkline (Daily)
                    </h4>
                    <div className="mt-3 h-36">
                      {visitSparklineData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={visitSparklineData}>
                            <defs>
                              <linearGradient
                                id="visitSparkGradient"
                                x1="0"
                                x2="0"
                                y1="0"
                                y2="1"
                              >
                                <stop
                                  offset="5%"
                                  stopColor="#22c55e"
                                  stopOpacity={0.4}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="#22c55e"
                                  stopOpacity={0}
                                />
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="totalVisits"
                              name="Total Visits"
                              stroke="#22c55e"
                              strokeWidth={2}
                              fill="url(#visitSparkGradient)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-iconBlack/60">
                          Visit timeline unavailable for selected filters.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-gray-100">
                    <table className="min-w-full divide-y divide-gray-100 text-sm">
                      <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-iconBlack/70">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Check-in</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Outcome</th>
                          <th className="px-4 py-3">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {visitState.loading ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-6 text-center">
                              <Loader />
                            </td>
                          </tr>
                        ) : visitState.error ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-4 py-6 text-center text-sm text-rose-600"
                            >
                              {visitState.error}
                            </td>
                          </tr>
                        ) : visitState.records.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-4 py-6 text-center text-sm text-iconBlack/60"
                            >
                              No visit logs for the selected filters.
                            </td>
                          </tr>
                        ) : (
                          visitState.records.map((visit) => (
                            <tr key={visit._id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-iconBlack/70">
                                {visit.visitDate
                                  ? dayjs(visit.visitDate).format("DD MMM YYYY")
                                  : "—"}
                              </td>
                              <td className="px-4 py-3 text-iconBlack/70">
                                {visit.checkInTime
                                  ? dayjs(visit.checkInTime).format("hh:mm A")
                                  : "—"}
                              </td>
                              <td className="px-4 py-3 text-iconBlack/70">
                                {visit.dealer?.name || "Unassigned"}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={getStatusBadge(
                                    visit.visitOutcome || visit.visitStatus
                                  )}
                                >
                                  {formatStatus(
                                    visit.visitOutcome || visit.visitStatus
                                  )}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-iconBlack/70">
                                {formatMinutes(visit.visitDurationMinutes ?? 0)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {visitState.pagination && (
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-iconBlack/70">
                      <p>
                        Page {visitState.pagination.currentPage} of{" "}
                        {visitState.pagination.totalPages}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            setVisitFilters((prev) => ({
                              ...prev,
                              page: Math.max(prev.page - 1, 1),
                            }))
                          }
                          disabled={visitState.pagination.currentPage <= 1}
                          className="rounded-full border border-gray-200 px-4 py-2 font-semibold transition hover:border-primary hover:text-iconBlack disabled:cursor-not-allowed disabled:border-gray-100 disabled:text-gray-400"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() =>
                            setVisitFilters((prev) => ({
                              ...prev,
                              page: Math.min(
                                prev.page + 1,
                                visitState.pagination?.totalPages ??
                                  prev.page + 1
                              ),
                            }))
                          }
                          disabled={
                            visitState.pagination.currentPage >=
                            visitState.pagination.totalPages
                          }
                          className="rounded-full border border-gray-200 px-4 py-2 font-semibold transition hover:border-primary hover:text-iconBlack disabled:cursor-not-allowed disabled:border-gray-100 disabled:text-gray-400"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div className="rounded-3xl bg-whiteBg p-4">
                <h3 className="text-lg font-semibold text-iconBlack">
                  Recent Orders At A Glance
                </h3>
                <p className="text-sm text-iconBlack/70">
                  Fast reference list of the latest orders touched by this sales
                  rep.
                </p>
                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {recentOrders.slice(0, 6).map((order) => (
                    <div
                      key={order._id}
                      className="rounded-2xl border border-gray-100 px-5 py-4"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-iconBlack">
                          {order.orderData?.orderCode ||
                            `#${order._id.slice(-8).toUpperCase()}`}
                        </p>
                        <span className={getStatusBadge(order.status)}>
                          {formatStatus(order.status)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-iconBlack/60">
                        {order.createdAt
                          ? dayjs(order.createdAt).format("DD MMM YYYY")
                          : "—"}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-primary">
                        {formatCurrency(order.finalAmount || 0)}
                      </p>
                      <p className="text-xs text-iconBlack/60">
                        Customer • {order.buyer?.name || "—"}
                      </p>
                    </div>
                  ))}
                  {recentOrders.length === 0 && (
                    <p className="text-sm text-iconBlack/60">
                      Once orders are recorded for this sales person they will
                      appear here instantly.
                    </p>
                  )}
                </div>
              </div>
              <div className="rounded-3xl bg-whiteBg p-4">
                <h3 className="text-lg font-semibold text-iconBlack">
                  Narrative Insights
                </h3>
                <p className="text-sm text-iconBlack/70">
                  Auto-generated talking points to speed up performance reviews.
                </p>
                <ul className="mt-4 space-y-4">
                  {revenueInsights.insights.length === 0 && (
                    <li className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-3 text-sm text-iconBlack/60">
                      Start transacting to unlock automated insights.
                    </li>
                  )}
                  {revenueInsights.insights.map((insight) => (
                    <li
                      key={insight.title}
                      className="rounded-2xl border border-gray-100 bg-white px-4 py-3"
                    >
                      <p className="text-sm font-semibold text-iconBlack">
                        {insight.title}
                      </p>
                      <p className="text-xs text-iconBlack/60">
                        {insight.detail}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        )}
      </Wrapper>
    </AuthGuard>
  );
}

const SalesNetworkMemberDetailPage = () => {
  const params = useParams<{ slug?: string; id?: string }>();
  const slug = params?.slug;
  const memberId = params?.id;

  if (!slug || !memberId) {
    return (
      <AuthGuard>
        <Wrapper>
          <div className="flex h-full items-center justify-center py-20">
            <Loader />
          </div>
        </Wrapper>
      </AuthGuard>
    );
  }

  if (slug === "sales-persons") {
    return <SalesPersonDetailView memberId={memberId} />;
  }

  return <GenericMemberDetail slug={slug} memberId={memberId} />;
};

export default SalesNetworkMemberDetailPage;
