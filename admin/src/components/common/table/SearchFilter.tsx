import React, { useEffect } from "react";
import { FiSearch, FiX } from "react-icons/fi";
import { FilterOption } from "@/hooks/types";

interface SearchFilterProps {
  searchKey?: any;
  handleSearch: any;
  searchTerm: string;
  filterOptions: FilterOption[];
  setSearchTerm: (value: string) => void;
}

const SearchFilter: React.FC<SearchFilterProps> = ({
  searchKey,
  searchTerm,
  handleSearch,
  setSearchTerm,
  filterOptions,
}) => {
  const [selectedOption, setSelectedOption] = React.useState(
    Array.isArray(filterOptions) && filterOptions.length > 0 ? filterOptions[0]?.value : "",
  );

  useEffect(() => {
    if (searchKey) setSelectedOption(searchKey);
  }, [searchKey]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    handleSearch(searchTerm, selectedOption);
  };

  return (
    <form onSubmit={submit} className="flex min-w-[260px] flex-1 flex-wrap items-center gap-2 sm:flex-nowrap">
      {filterOptions && filterOptions.length > 0 && (
        <select
          className="rounded-xl border border-line bg-surface-2 px-3 py-2 text-sm text-content outline-none focus:border-accent"
          value={selectedOption}
          onChange={(e) => {
            setSearchTerm("");
            setSelectedOption(e.target.value);
          }}
          aria-label="Search in"
        >
          {filterOptions.map((option) =>
            option.value ? (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ) : null,
          )}
        </select>
      )}
      <div className="relative w-full max-w-md">
        <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" />
        <input
          type="text"
          value={searchTerm}
          placeholder="Search…"
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input !pl-9 !pr-8"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              handleSearch("", selectedOption);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-soft hover:text-content"
            aria-label="Clear search"
          >
            <FiX size={14} />
          </button>
        )}
      </div>
      <button type="submit" className="btn-primary">
        Search
      </button>
    </form>
  );
};

export default SearchFilter;
