"use client";

import Modal from "./Modal";
import Loader from "./Loader";
import { Fetch } from "@/hooks/apiUtils";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";

interface VisitResponseModalProps {
  visitId?: string;
  isVisible: boolean;
  onClose: () => void;
}

interface VisitDetailPayload {
  visitDate?: string;
  salesPerson?: string;
  customerName?: string;
  beatPlanName?: string;
  questionnaire?: Array<{
    question: string;
    type: "text" | "yes_no";
    answerYesNo?: boolean;
    answerText?: string;
  }>;
  checkInTime?: string;
  checkOutTime?: string;
  locationNotes?: string;
  checkInLocation?: { lat?: number; lng?: number; address?: string };
  checkOutLocation?: { lat?: number; lng?: number; address?: string };
  outcome?: string | null;
}

type QuestionnaireItem = NonNullable<VisitDetailPayload["questionnaire"]>[number];

const formatAnswer = (item?: QuestionnaireItem) => {
  if (!item) return "-";
  if (item.type === "yes_no") {
    return item.answerYesNo === true
      ? "Yes"
      : item.answerYesNo === false
      ? "No"
      : "Unanswered";
  }
  const trimmed = item.answerText?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "No response provided";
};

const LocationCard = ({
  title,
  action,
}: {
  title: string;
  action?: { lat?: number; lng?: number; address?: string };
}) => {
  if (
    action?.lat === undefined ||
    action?.lng === undefined ||
    action.lat === null ||
    action.lng === null
  )
    return null;
  const mapSrc = `https://maps.google.com/maps?q=${action.lat},${action.lng}&z=15&output=embed`;
  return (
    <div className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
      <p className="text-xs uppercase tracking-[0.3em] text-white/60">{title}</p>
      <div className="h-32 w-full overflow-hidden rounded-xl border border-white/20">
        <iframe
          src={mapSrc}
          loading="lazy"
          className="h-32 w-full"
          title={title}
        />
      </div>
      <p className="text-sm text-white/80">
        {action.address || "Coordinates captured"}
      </p>
      <p className="text-xs text-white/60">
        {`Lat ${action.lat?.toFixed(5)}, Lng ${action.lng?.toFixed(5)}`}
      </p>
    </div>
  );
};

const VisitResponseModal: React.FC<VisitResponseModalProps> = ({
  visitId,
  isVisible,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<VisitDetailPayload | null>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const fetchDetails = async () => {
      if (!visitId || !isVisible) return;
      setLoading(true);
      setError("");
      try {
        const response: any = await Fetch(`/api/sales/visits/${visitId}`, {}, 10000, true, false);
        if (response?.success) {
          setData(response?.data);
        } else {
          setError(response?.message || "Unable to load visit info");
        }
      } catch (err: any) {
        setError(err?.message || "Unable to load visit info");
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [visitId, isVisible]);

  const questionnaire = useMemo(
    () => data?.questionnaire ?? [],
    [data?.questionnaire]
  );

  return (
    <Modal
      width="w-[90vw] sm:w-[70vw] lg:w-[60vw]"
      isVisible={isVisible}
      onClose={onClose}
    >
      <div className="space-y-6 rounded-2xl bg-slate-900/90 p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-white/60">
              Visit Details
            </p>
            <h2 className="text-xl font-semibold">
              {data?.customerName || "Customer visit"}
            </h2>
            {data?.visitDate && (
              <p className="text-sm text-white/70">
                {dayjs(data.visitDate).format("DD MMM YYYY")}
              </p>
            )}
          </div>
          <div className="text-right text-sm text-white/70">
            {data?.beatPlanName && (
              <p>
                <span className="font-semibold text-white">Beat Plan:</span>{" "}
                {data.beatPlanName}
              </p>
            )}
            {data?.salesPerson && (
              <p>
                <span className="font-semibold text-white">Sales Person:</span>{" "}
                {data.salesPerson}
              </p>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader />
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-rose-500/30 p-4 text-sm text-rose-100">
            {error}
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1 rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                  Check-in Details
                </p>
                <p className="text-sm text-white/80">
                  {data?.checkInTime
                    ? dayjs(data.checkInTime).format("hh:mm A")
                    : "Not recorded"}
                </p>
                {data?.checkInLocation && (
                  <p className="text-xs text-white/60">
                    {data.checkInLocation.address ||
                      "Location captured at check-in"}
                  </p>
                )}
              </div>
              <div className="space-y-1 rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                  Check-out Details
                </p>
                <p className="text-sm text-white/80">
                  {data?.checkOutTime
                    ? dayjs(data.checkOutTime).format("hh:mm A")
                    : "Not recorded"}
                </p>
                {data?.checkOutLocation && (
                  <p className="text-xs text-white/60">
                    {data.checkOutLocation.address ||
                      "Location captured at check-out"}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <LocationCard title="Check-in Map" action={data?.checkInLocation} />
              <LocationCard
                title="Check-out Map"
                action={data?.checkOutLocation}
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                Location Notes
              </p>
              <p className="mt-2 text-sm text-white/80">
                {data?.locationNotes || "No custom location notes provided"}
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-white/60">
                  Question Responses
                </p>
                <p className="text-sm text-white/70">
                  {questionnaire.length
                    ? "Captured during the visit"
                    : "No questionnaire captured"}
                </p>
              </div>
              <div className="space-y-3">
                {questionnaire.length === 0 && (
                  <p className="text-sm text-white/60">No answers recorded.</p>
                )}
                {questionnaire.map((item, index) => (
                  <div
                    key={`${item.question}-${index}`}
                    className="rounded-2xl border border-white/10 bg-black/20 p-3"
                  >
                    <p className="text-sm font-semibold text-white">
                      {item.question}
                    </p>
                    <p className="text-xs text-white/60">
                      {item.type === "yes_no" ? "Yes / No question" : "Comment"}
                    </p>
                    <p className="mt-2 text-sm text-white">{formatAnswer(item)}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default VisitResponseModal;
