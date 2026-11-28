"use client";

import React from "react";

interface Unit {
  _id: string;
  name: string;
  symbol: string;
}

interface Group {
  _id: string;
  name: string;
  description: string;
}

interface Product {
  _id: string;
  name: string;
  code: string;
  description: string;
}

interface Item {
  _id: string;
  mrp: number;
  awp: number;
  listPrice: number;
  hsn: string;
  mrpDiscount: number;
  stdPacking: number;
  packing: string;
  status: string;
  unit: Unit;
  group: Group;
  product: Product;
  createdAt: string;
}

interface Props {
  row?: any;
  data: Item[];
  onEdit?: (item: Item) => void;
  onDelete?: (item: Item) => void;
}

const ItemListTable: React.FC<Props> = ({ data, onEdit, onDelete }) => {
  const showActions = Boolean(onEdit || onDelete);
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
      <table className="min-w-full whitespace-nowrap text-sm text-left">
        <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
          <tr className="text-left">
            <th className="px-4 py-3 min-w-10">#</th>
            <th className="px-4 py-3 min-w-20">Product</th>
            <th className="px-4 py-3 min-w-20">Group</th>
            <th className="px-4 py-3 min-w-20">HSN Code</th>
            <th className="px-4 py-3 min-w-20">MRP</th>
            <th className="px-4 py-3 min-w-20">List Price</th>
            <th className="px-4 py-3 min-w-20">Discount (%)</th>
            <th className="px-4 py-3 min-w-20">Packing/Unit</th>
            <th className="px-4 py-3 min-w-20">Std. Packing</th>
            <th className="px-4 py-3 min-w-20">Status</th>
            {showActions && (
              <th className="px-4 py-3 min-w-20 text-right">Actions</th>
            )}
          </tr>
        </thead>
        <tbody className="whitespace-nowrap">
          {data.map((item, index) => (
            <tr key={item._id} className="border-t hover:bg-gray-50 transition">
              <td className="px-4 py-3 min-w-10">{index + 1}</td>
              <td className="px-4 py-3 min-w-20 font-medium text-gray-800">
                {item.product.name}
              </td>
              <td className="px-4 py-3 min-w-20">{item.group.name}</td>
              <td className="px-4 py-3 min-w-20">{item.hsn}</td>
              <td className="px-4 py-3 min-w-20">₹{item.mrp}</td>
              <td className="px-4 py-3 min-w-20">₹{item.listPrice}</td>
              <td className="px-4 py-3 min-w-20">{item.mrpDiscount} %</td>
              <td className="px-4 py-3 min-w-20">
                {item.packing} {item.unit.symbol}
              </td>
              <td className="px-4 py-3 min-w-20">{item.stdPacking}</td>
              <td>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    item.status === "Active"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {item.status}
                </span>
              </td>
              {showActions && (
                <td className="px-4 py-3 min-w-20 flex justify-end gap-2 text-right">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="rounded-md border border-blue-500 px-3 py-1 text-xs font-semibold text-blue-600 transition hover:bg-blue-500 hover:text-white"
                    >
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="rounded-md border border-red-500 px-3 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-500 hover:text-white"
                    >
                      Delete
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <div className="text-center text-gray-500 py-6">No items found.</div>
      )}
    </div>
  );
};

export default ItemListTable;
