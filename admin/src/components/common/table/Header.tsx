import { FiPlus, FiRotateCcw } from "react-icons/fi";
import { debounce } from "@/hooks/general";
import GenerateExcelButton from "../GenerateExcel";

interface HeaderProps {
  type: string;
  suffix?: string;
  filteredData: any[];
  totalItems?: number;
  handleAdd: () => void;
  handleReset: () => void;
  handleImport?: () => void;
  operationsAllowed: {
    create?: boolean;
    [key: string]: boolean | undefined;
  };
}

/** Title row of every list page: name, record count and the main actions. */
const Header: React.FC<HeaderProps> = ({
  type,
  suffix,
  handleAdd,
  handleReset,
  filteredData,
  totalItems,
  operationsAllowed,
}) => {
  const displayType = type
    ? type
        .replace(/_/g, " ")
        .replace(/\badmin\b/i, "")
        .replace(/\b\w/g, (char) => char.toUpperCase())
        .trim()
    : "";
  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 p-4 md:p-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 className="heading text-lg font-extrabold">{displayType || "Records"}</h2>
          {typeof totalItems === "number" && (
            <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent">
              {totalItems}
            </span>
          )}
          {suffix && <span className="text-sm font-normal text-soft">{suffix}</span>}
        </div>
        <p className="mt-0.5 text-sm text-muted">
          Search, filter and manage {displayType.toLowerCase() || "records"}.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <GenerateExcelButton data={filteredData} />
        <button type="button" onClick={debounce(handleReset, 600)} className="btn-ghost">
          <FiRotateCcw className="text-sm" />
          Reset
        </button>
        {operationsAllowed?.create && (
          <button type="button" onClick={handleAdd} className="btn-primary">
            <FiPlus className="text-base" />
            Add {displayType}
          </button>
        )}
      </div>
    </div>
  );
};

export default Header;
