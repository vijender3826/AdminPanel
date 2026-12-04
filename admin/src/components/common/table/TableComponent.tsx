import dayjs from "dayjs";
import Link from "next/link";
import Modal from "../Modal";
import Image from "next/image";
import Actions from "./Actions";
import { useRef, useState } from "react";
import { FiInbox } from "react-icons/fi";
import { ColConfig } from "@/hooks/types";
import { usePathname } from "next/navigation";
import { functionList } from "@/hooks/customFunction";
import { AnimatePresence, motion } from "framer-motion";
import ConfirmModal from "@/components/crud/ConfirmModal";
import { FaSort, FaSortUp, FaSortDown } from "react-icons/fa";
import AdvancedPrintComponent from "../AdvancedPrintComponent";
import { formatCurrency, getFileCategory } from "@/hooks/general";
import MultiPurposeComponent from "../MultiPurposeComponentProps";

interface Column extends ColConfig {
  key: string;
  label: string;
  isDate?: boolean;
  sortable?: boolean;
  isCurrency?: string;
  stripHtml?: boolean;
}

interface OperationsAllowed {
  read?: boolean;
  update?: boolean;
  delete?: boolean;
}

interface TableProps {
  sort: any;
  type: string;
  loading?: boolean;
  columns: Column[];
  filteredData: any;
  setSortConfig: any;
  fetchFilteredData: any;
  setData: (data: any) => void;
  setFilteredData: (data: any) => void;
  operationsAllowed: OperationsAllowed;
  setPaginate: (pagination: any) => void;
  setIsModalVisible: (isVisible: boolean) => void;
  setFormConfig: (value: string) => void;
}

const isValidUrl = (str: string) => {
  try {
    const url = new URL(str);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

// ✅ Safely access nested value from path like "user.name" or "users[0].email"
const getNestedValue = (obj: any, path: string): any => {
  return path
    .replace(/\[(\w+)\]/g, ".$1") // users[0] -> users.0
    .split(".")
    .reduce((acc, part) => acc?.[part], obj);
};

// ✅ Capitalizes first letter
const capitalize = (str: string) =>
  str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

// ✅ Applies casing transformation
const applyTransform = (
  val: string,
  transform?: "uppercase" | "lowercase" | "capitalize"
): string => {
  if (!val) return val;
  switch (transform) {
    case "uppercase":
      return val.toUpperCase();
    case "lowercase":
      return val.toLowerCase();
    case "capitalize":
      return capitalize(val);
    default:
      return val;
  }
};

const stripHtmlTags = (value: string) => {
  return value.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
};

const getFormattedValue = (
  obj: any,
  col: {
    key: string | string[];
    key2?: string | string[];
    joiner?: string;
    fallback?: string;
    prefix?: string;
    suffix?: string;
    transform?: "uppercase" | "lowercase" | "capitalize";
    stripHtml?: boolean;
  }
): string => {
  const rawParts: any[] = [];
  if (Array.isArray(col.key)) {
    rawParts.push(
      col.key
        .map((k) => getNestedValue(obj, k))
        .filter((v) => v !== undefined && v !== null)
        .join(col.joiner ?? " ")
    );
  } else {
    const val = getNestedValue(obj, col.key);
    if (val !== undefined && val !== null) rawParts.push(val);
  }

  // Handle `key2`
  if (col.key2) {
    if (Array.isArray(col.key2)) {
      rawParts.push(
        col.key2
          .map((k) => getNestedValue(obj, k))
          .filter((v) => v !== undefined && v !== null)
          .join(col.joiner ?? " ")
      );
    } else {
      const val = getNestedValue(obj, col.key2);
      if (val !== undefined && val !== null) rawParts.push(val);
    }
  }

  // Join key and key2 values
  const combined = rawParts.filter(Boolean).join(col.joiner ?? " ");

  const value = combined !== "" ? String(combined) : col.fallback ?? "-";
  const transformed = applyTransform(value, col.transform);
  const finalValue =
    col.stripHtml && typeof transformed === "string"
      ? stripHtmlTags(transformed)
      : transformed;

  return `${col.prefix ?? ""}${finalValue}${col.suffix ?? ""}`;
};

const Table: React.FC<TableProps> = ({
  sort,
  type,
  loading = false,
  columns,
  setData,
  setPaginate,
  filteredData,
  setSortConfig,
  setFilteredData,
  setIsModalVisible,
  setFormConfig,
  operationsAllowed,
  fetchFilteredData,
}) => {
  const pathname = usePathname();
  const pathNameParams = pathname.split("/");
  const targetRef = useRef<HTMLDivElement>(null);
  const upid =
    pathNameParams.length > 4 ? pathNameParams[pathNameParams.length - 1] : "";

  const [confirmationData, setConfirmationData] = useState<any>({});
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [currentActionType, setCurrentActionType] = useState<string | null>(
    null
  );

  const handleOpenConfirmation = (data: any) => {
    setConfirmationData(data);
    setCurrentActionType(type);
    setConfirmationVisible(true);
  };

  const handleRowClick = (row: any) => {
    const normalizedStatus =
      typeof row?.status === "string" ? row.status.toLowerCase() : "";

    const shouldOpenDispatchForm =
      (type === "Split Dispatch Order" || type === "Pending Dispatch") &&
      normalizedStatus === "pending";

    if (shouldOpenDispatchForm) {
      setData({
        orderId: row?.orderId ?? row?.orderSnapshot?.orderId ?? "",
        dispatchId: row?._id,
        mode: "edit",
        afterSubmit: async () => {
          try {
            await fetchFilteredData({});
          } catch (error) {
            console.log("Failed to refresh after dispatch edit:", error);
          }
        },
      });
      setFormConfig("Split Dispatch");
      setIsModalVisible(true);
    }
  };

  const handleConfirmAction = async (data: any) => {
    try {
      if (!currentActionType) return;
      const action = functionList[currentActionType];
      console.log(currentActionType);
      console.log(data);
      if (!action)
        throw new Error(`No handler found for type: ${currentActionType}`);

      const result = await action(data);
      if (result) await fetchFilteredData({});
      else console.log("Action failed to complete successfully.");
    } catch (error) {
      console.log("Error executing confirmation handler:", error);
    } finally {
      setConfirmationVisible(false);
    }
  };

  const handleSort = (key: string) => {
    let direction: "asc" | "desc" | null = "asc";
    if (sort.key === key && sort.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
    fetchFilteredData({ key, dir: direction });
  };

  const formatRowValue = (row: Record<string, any>, col: ColConfig) => {
    let value = row[col.key];
    if (
      col.isMultiPurpose &&
      col.multiPurposeProps &&
      value !== undefined &&
      value !== null &&
      value.toString()
    ) {
      const { multiPurposeProps } = col;
      const {
        onClick: customOnClick,
        onSelectChange: customOnSelectChange,
        ...restProps
      } = multiPurposeProps;
      const multiPurposeValue =
        value === undefined || value === null ? "" : value;
      return (
        <MultiPurposeComponent
          id={row?._id}
          row={row}
          field={col.key}
          {...restProps}
          text={multiPurposeValue as any}
          onClick={customOnClick ?? handleOpenConfirmation}
          onSelectChange={customOnSelectChange ?? handleOpenConfirmation}
        />
      );
    }

    // Image + text display
    if (col.imageWithKey) {
      const text = getFormattedValue(row, col);
      const imageValue = getNestedValue(row, col.imageWithKey);
      let imgSrc =
        col.image && imageValue ? imageValue : "/assets/bg/placeholder.avif";
      if (getFileCategory(imgSrc) === "image") imgSrc = imgSrc;
      else imgSrc = "/assets/bg/placeholder.avif";
      return (
        <div className="flex min-w-48 max-w-64 items-center gap-3">
          <Image
            width={100}
            height={100}
            alt="Image"
            unoptimized
            className="aspect-square w-9 rounded-xl border border-line object-cover"
            src={imgSrc}
          />
          <div className="flex min-w-0 flex-col">
            <p className="line-clamp-1 text-sm font-semibold text-content">{text}</p>
            <p className="font-mono text-[10px] uppercase text-soft">#{String(row["_id"] || "").slice(-8)}</p>
          </div>
        </div>
      );
    }

    value = getFormattedValue(row, col);

    // Format date/time/currency/percent
    if (col.isAMPm && value) {
      const today = dayjs().format("YYYY-MM-DD");
      const realTime = dayjs(`${today} ${value}`);
      return realTime.format("hh:mm A");
    }
    if (col.isDateTime && value && value !== col.fallback)
      return dayjs(value).format("MMM D, YYYY - h:mm A") || col.fallback;
    if (col.isDate && value) return dayjs(value).format("YYYY-MM-DD");
    if (col.isTime && value)
      return dayjs(value, ["HH:mm:ss", "HH:mm"]).format("hh:mm A");
    if (col.isCurrency) return formatCurrency(Number(value));
    if (
      col.isPercent &&
      (typeof value === "number" || typeof value === "string")
    )
      return `${value} ${col.isPercent}`;

    // Handle URLs as links
    if (col.urlLink && typeof value === "string" && isValidUrl(value)) {
      return (
        <Link
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline-offset-2 hover:underline"
        >
          {value}
        </Link>
      );
    }

    // If ID field, prefix with #
    if (col.key === "_id" && value)
      return <span className="font-mono text-xs uppercase text-soft">{"#" + value.slice(-8)}</span>;

    // Booleans as string
    if (typeof value === "boolean") return value ? "Yes" : "No";

    // Numbers - just show the number
    if (typeof value === "number") return value;

    // Objects (fallback)
    if (typeof value === "object") return col.fallback ?? "-";

    // Strings (with truncation)
    if (typeof value === "string") {
      const maxLength = col.length ?? 50;
      if (col.truncateWords) {
        const words = value.split(" ");
        if (words.length > maxLength)
          return words.slice(0, maxLength).join(" ") + " ...";
      } else if (value.length > maxLength)
        return value.slice(0, maxLength) + " ...";
      return value;
    }

    // Default fallback
    return col.fallback ?? "-";
  };

  return (
    <>
      <AdvancedPrintComponent targetRef={targetRef as any} />
      <Modal
        width="w-fit"
        isVisible={confirmationVisible}
        onClose={() => setConfirmationVisible(false)}
      >
        <ConfirmModal
          data={confirmationData}
          handleAction={handleConfirmAction}
          onClose={() => setConfirmationVisible(false)}
        />
      </Modal>
      <div ref={targetRef} className="card overflow-hidden">
        <div className="max-h-[70vh] overflow-auto">
          <table className="min-w-full border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="whitespace-nowrap">
                {columns.map((col) => (
                  <th
                    key={col.key + col.label}
                    onClick={() => col.sortable && handleSort(col.key)}
                    className={`border-b border-line bg-surface-2 px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted ${
                      col.sortable ? "cursor-pointer select-none hover:text-accent" : ""
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {col.label}
                      {col.sortable &&
                        (sort.key === col.key && sort.direction === "asc" ? (
                          <FaSortUp className="text-accent" />
                        ) : sort.key === col.key && sort.direction === "desc" ? (
                          <FaSortDown className="text-accent" />
                        ) : (
                          <FaSort className="opacity-40" />
                        ))}
                    </span>
                  </th>
                ))}
                {operationsAllowed?.read && upid === "" && (
                  <th className="sticky right-0 border-b border-l border-line bg-surface-2 px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading && filteredData?.length === 0 ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={`sk-${i}`}>
                    {columns.map((col) => (
                      <td key={col.key + col.label} className="border-b border-line px-4 py-3">
                        <div className="h-3.5 w-24 animate-pulse rounded bg-surface-3" />
                      </td>
                    ))}
                    {operationsAllowed?.read && <td className="border-b border-line" />}
                  </tr>
                ))
              ) : filteredData?.length > 0 ? (
                <AnimatePresence initial={false}>
                  {filteredData.map((row: any, index: number) => (
                    <motion.tr
                      key={row._id || row.id || index}
                      className={`group transition-colors hover:bg-accent-soft ${loading ? "opacity-60" : ""}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      onDoubleClick={() => handleRowClick(row)}
                    >
                      {columns.map((col: any) => (
                        <td
                          key={col.key + col.label}
                          className="whitespace-nowrap border-b border-line px-4 py-2.5 text-content"
                        >
                          {formatRowValue(row, col)}
                        </td>
                      ))}
                      {operationsAllowed?.read && (
                        <td className="sticky right-0 border-b border-l border-line bg-surface px-3 py-2 group-hover:bg-surface-2">
                          <div className="flex items-center justify-center gap-1">
                            <Actions
                              row={row}
                              type={type}
                              setData={setData}
                              setPaginate={setPaginate}
                              setFilteredData={setFilteredData}
                              setIsModalVisible={setIsModalVisible}
                              setFormConfig={setFormConfig}
                              fetchFilteredData={fetchFilteredData}
                              operationsAllowed={operationsAllowed}
                            />
                          </div>
                        </td>
                      )}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              ) : (
                <tr>
                  <td colSpan={columns.length + (operationsAllowed?.read ? 1 : 0)} className="px-6 py-14">
                    <div className="flex flex-col items-center justify-center gap-2 text-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                        <FiInbox className="h-6 w-6" />
                      </span>
                      <p className="text-base font-bold text-content">No records found</p>
                      <p className="max-w-sm text-sm text-muted">
                        Nothing matches the current view. Try clearing the search or widening the date range.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default Table;
