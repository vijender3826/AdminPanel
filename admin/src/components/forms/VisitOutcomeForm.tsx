import { toast } from "react-toastify";
import { Put } from "@/hooks/apiUtils";
import { useMemo, useState } from "react";

type QuestionType = "yes_no" | "text";

type QuestionFormState = {
  id: string;
  question: string;
  type: QuestionType;
  answerText?: string;
  answerYesNo?: boolean;
};

type VisitOutcomeFormProps = {
  data: any;
  onClose: () => void;
  setFilteredData?: (updater: any) => void;
};

type SanitisedQuestion = {
  question: string;
  type: QuestionType;
  answerText?: string;
  answerYesNo?: boolean;
};

const QUESTION_TYPES: { label: string; value: QuestionType }[] = [
  { label: "Yes / No", value: "yes_no" },
  { label: "Text", value: "text" },
];

const createId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const createQuestion = (): QuestionFormState => ({
  question: "",
  type: "yes_no",
  id: createId(),
  answerText: "",
  answerYesNo: undefined,
});

const normaliseIncomingQuestions = (input: any): QuestionFormState[] => {
  if (!Array.isArray(input)) return [];
  return input.map((item: any) => ({
    id: createId(),
    question: item?.question ?? "",
    type: item?.type === "text" || item?.type === "yes_no" ? item.type : "text",
    answerYesNo:
      item?.type === "yes_no"
        ? item?.answerYesNo ??
          (typeof item?.answer === "boolean" ? item.answer : undefined)
        : undefined,
    answerText:
      item?.type === "text"
        ? item?.answerText ??
          (typeof item?.answer === "string" ? item.answer : "")
        : "",
  }));
};

const VisitOutcomeForm: React.FC<VisitOutcomeFormProps> = ({
  data,
  onClose,
  setFilteredData,
}) => {
  const [outcome, setOutcome] = useState<string>(data?.outcome ?? "");
  const initialQuestions = useMemo(
    () => normaliseIncomingQuestions(data?.questionnaire),
    [data?.questionnaire]
  );
  const [questions, setQuestions] = useState<QuestionFormState[]>(
    initialQuestions.length ? initialQuestions : [createQuestion()]
  );
  const [saving, setSaving] = useState(false);

  const attendanceId = data?.attendanceId || data?.attendance_id;
  const visitId = data?._id || data?.visitId;

  const updateQuestion = (
    id: string,
    updater: (previous: QuestionFormState) => QuestionFormState
  ) => {
    setQuestions((prev) =>
      prev.map((item) => (item.id === id ? updater(item) : item))
    );
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [...prev, createQuestion()]);
  };

  const handleRemoveQuestion = (id: string) => {
    setQuestions((prev) =>
      prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!attendanceId || !visitId) {
      toast.error(
        "We could not identify the attendance record for this visit."
      );
      return;
    }

    const refinedQuestions: SanitisedQuestion[] = questions
      .map((item) => {
        const questionText = item.question.trim();
        if (!questionText) return null;
        if (item.type === "yes_no") {
          if (item.answerYesNo === undefined) {
            toast.error(`Select Yes or No for "${questionText}".`);
            throw new Error("INVALID_YES_NO");
          }
          return {
            question: questionText,
            type: item.type,
            answerYesNo: item.answerYesNo,
          } as SanitisedQuestion;
        }
        return {
          question: questionText,
          type: item.type,
          answerText: item.answerText?.trim() || undefined,
        } as SanitisedQuestion;
      })
      .filter((entry): entry is SanitisedQuestion => Boolean(entry));

    try {
      setSaving(true);
      const payload = {
        attendanceId,
        visitId,
        outcome: outcome.trim() || undefined,
        questionnaire: refinedQuestions,
      };

      const response: any = await Put(
        "api/sales/attendance/visit-feedback",
        payload,
        undefined,
        true
      );

      if (response?.success) {
        toast.success("Visit outcome saved.");
        const updatedVisit = response.data?.visit ?? {};
        setFilteredData?.((previous: any) => {
          if (!Array.isArray(previous)) return previous;
          return previous.map((item) =>
            item._id === (updatedVisit?._id || visitId)
              ? {
                  ...item,
                  outcome: updatedVisit?.outcome ?? null,
                  outcomeLabel: updatedVisit?.outcome ?? "Pending",
                  questionnaireCount:
                    updatedVisit?.questionnaire?.length ??
                    item.questionnaireCount ??
                    0,
                  hasOutcome: Boolean(updatedVisit?.outcome),
                }
              : item
          );
        });
        onClose();
      }
    } catch (error: any) {
      if (error?.message !== "INVALID_YES_NO") {
        toast.error(
          error?.response?.data?.message ||
            error?.message ||
            "Unable to save feedback right now."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleYesNoToggle = (id: string, value: boolean) => {
    updateQuestion(id, (previous) => ({
      ...previous,
      answerYesNo: value,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold text-gray-800">Visit Outcome</h2>
        <p className="text-sm text-gray-500">
          Summarise the result of this visit and capture the responses to key
          qualification questions.
        </p>
      </header>

      <section className="space-y-2">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-700">Sales Owner:</span>{" "}
          {data?.salesPerson || "—"}
        </p>
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-700">Customer:</span>{" "}
          {data?.customerName || "—"}
        </p>
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-700">Visited On:</span>{" "}
          {data?.visitDate
            ? new Date(data.visitDate).toLocaleDateString()
            : "—"}
        </p>
      </section>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Overall outcome / notes
        </label>
        <textarea
          rows={3}
          value={outcome}
          onChange={(event) => setOutcome(event.target.value)}
          placeholder="Summarise the result of this meeting"
          className="mt-1 block w-full rounded-2xl border border-gray-300 px-3 py-2.5 text-base leading-tight focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">Questionnaire</h3>
          <button
            type="button"
            onClick={handleAddQuestion}
            className="rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary hover:text-iconBlack"
          >
            Add question
          </button>
        </div>

        <div className="space-y-4">
          {questions.map((question) => (
            <div
              key={question.id}
              className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <label className="text-sm font-medium text-gray-700">
                  Question
                </label>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(question.id)}
                    className="text-sm font-medium text-red-500 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={question.question}
                onChange={(event) =>
                  updateQuestion(question.id, (prev) => ({
                    ...prev,
                    question: event.target.value,
                  }))
                }
                placeholder="What did we learn?"
                className="block w-full rounded-xl border border-gray-300 px-3 py-2 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Answer type
                  </label>
                  <select
                    value={question.type}
                    onChange={(event) =>
                      updateQuestion(question.id, (prev) => ({
                        ...prev,
                        type: event.target.value as QuestionType,
                        answerYesNo: undefined,
                        answerText: "",
                      }))
                    }
                    className="mt-1 block w-full rounded-xl border border-gray-300 px-3 py-2 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    {QUESTION_TYPES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Response
                  </label>
                  {question.type === "yes_no" ? (
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleYesNoToggle(question.id, true)}
                        className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                          question.answerYesNo === true
                            ? "border-primary bg-primary text-iconBlack"
                            : "border-gray-300 text-gray-700 hover:border-primary"
                        }`}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => handleYesNoToggle(question.id, false)}
                        className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                          question.answerYesNo === false
                            ? "border-red-500 bg-red-500 text-white"
                            : "border-gray-300 text-gray-700 hover:border-red-500"
                        }`}
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={question.answerText ?? ""}
                      onChange={(event) =>
                        updateQuestion(question.id, (prev) => ({
                          ...prev,
                          answerText: event.target.value,
                        }))
                      }
                      placeholder="Capture the customer's response"
                      className="mt-1 block w-full rounded-xl border border-gray-300 px-3 py-2 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className={`rounded-lg border border-primary px-4 py-2 text-sm font-semibold transition ${
            saving
              ? "opacity-50 cursor-not-allowed"
              : "text-primary hover:bg-primary hover:text-iconBlack"
          }`}
        >
          {saving ? "Saving..." : "Save outcome"}
        </button>
      </div>
    </form>
  );
};

export default VisitOutcomeForm;
