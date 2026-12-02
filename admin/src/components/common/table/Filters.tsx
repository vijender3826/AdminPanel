import React from "react";
import DateFilter from "./DateFilter";
import SearchFilter from "./SearchFilter";
import { FilterOption } from "@/hooks/types";

interface FiltersProps {
  endDate: string;
  startDate: string;
  handleSearch: any;
  searchTerm: string;
  hideDateFilter?: boolean;
  filterOptions: FilterOption[];
  paginate: { itemsPerPage: number };
  setEndDate: (value: string) => void;
  setStartDate: (value: string) => void;
  setSearchTerm: (value: string) => void;
  fetchFilteredData: (params?: Record<string, any>) => void;
}

/** Search (field + term) and date range. Rows per page lives in the pagination bar. */
const Filters: React.FC<FiltersProps> = ({
  endDate,
  searchTerm,
  startDate,
  setEndDate,
  setStartDate,
  setSearchTerm,
  handleSearch,
  filterOptions,
  hideDateFilter,
  fetchFilteredData,
}) => {
  return (
    <div className="card mb-3 flex flex-wrap items-end justify-between gap-3 p-3 md:p-4">
      <SearchFilter
        searchTerm={searchTerm}
        handleSearch={handleSearch}
        setSearchTerm={setSearchTerm}
        filterOptions={filterOptions}
      />
      {!hideDateFilter && (
        <DateFilter
          endDate={endDate}
          startDate={startDate}
          setEndDate={setEndDate}
          setStartDate={setStartDate}
          fetchFilteredData={fetchFilteredData}
        />
      )}
    </div>
  );
};

export default Filters;
