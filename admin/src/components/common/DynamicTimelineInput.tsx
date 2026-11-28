"use client";

import { useState, useRef } from "react";
import {
  FiEdit,
  FiTrash2,
  FiPlus,
  FiX,
  FiAlertCircle,
} from "react-icons/fi";

interface TimelineItem {
  title: string;
  description: string;
}

const DynamicTimelineInput = ({
  field,
  keyname,
  formData,
  setFormData,
}: {
  field: any;
  keyname: any;
  formData: any;
  setFormData: any;
}) => {
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [error, setError] = useState("");
  const [items, setItems] = useState<TimelineItem[]>(
    formData && formData[keyname] && Array.isArray(formData[keyname]) 
      ? formData[keyname] 
      : []
  );
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [animatingItems, setAnimatingItems] = useState<Set<number>>(new Set());
  const titleRef = useRef<HTMLInputElement>(null);

  const showError = (message: string) => {
    setError(message);
    setTimeout(() => setError(""), 3000);
  };

  const handleAddOrUpdate = () => {
    if (newTitle.trim() === "") {
      showError("Title cannot be empty!");
      return;
    }

    if (newDescription.trim() === "") {
      showError("Description cannot be empty!");
      return;
    }

    if (editIndex !== null) {
      const updatedItems = [...items];
      updatedItems[editIndex] = { title: newTitle.trim(), description: newDescription.trim() };
      setItems(updatedItems);
      setEditIndex(null);
      setFormData((prev: any) => ({ ...prev, [keyname]: updatedItems }));
    } else {
      const newItem: TimelineItem = { title: newTitle.trim(), description: newDescription.trim() };
      const newItems = [...items, newItem];
      setItems(newItems);
      setFormData((prev: any) => ({
        ...prev,
        [keyname]: newItems,
      }));
    }

    setNewTitle("");
    setNewDescription("");
    setError("");
    setTimeout(() => titleRef.current?.focus(), 0);
  };

  const handleEdit = (index: number) => {
    setNewTitle(items[index].title || "");
    setNewDescription((items[index].description || "") as string);
    setEditIndex(index);
    setError("");
    setTimeout(() => titleRef.current?.focus(), 0);
  };

  const handleCancelEdit = () => {
    setEditIndex(null);
    setNewTitle("");
    setNewDescription("");
    setError("");
  };

  const handleDelete = (index: number) => {
    setAnimatingItems((prev) => new Set([...prev, index]));

    setTimeout(() => {
      const updatedItems = items.filter((_, i) => i !== index);
      setItems(updatedItems);
      setFormData((prev: any) => ({ ...prev, [keyname]: updatedItems }));
      setAnimatingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(index);
        return newSet;
      });
    }, 200);
  };

  const handleClearAll = () => {
    setItems([]);
    setFormData((prev: any) => ({ ...prev, [keyname]: [] }));
    setEditIndex(null);
    setNewTitle("");
    setNewDescription("");
    setError("");
  };

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
        <label className="block text-sm font-medium text-gray-700">
          {field?.label}
        </label>

        <div className="space-y-2">
          <input
            ref={titleRef}
            type="text"
            placeholder="Enter title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-900 bg-white"
          />

          <textarea
            placeholder="Enter description..."
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none text-gray-900 bg-white"
            rows={3}
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-2 rounded">
            <FiAlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleAddOrUpdate}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            <FiPlus className="w-4 h-4" />
            {editIndex !== null ? "Update" : "Add"}
          </button>

          {editIndex !== null && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="flex items-center gap-2 px-4 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition-colors text-sm font-medium"
            >
              <FiX className="w-4 h-4" />
              Cancel
            </button>
          )}

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="ml-auto flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
            >
              <FiTrash2 className="w-4 h-4" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-700">
            Timeline Points ({items.length})
          </h4>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {items.map((item, index) => (
              <div
                key={index}
                className={`bg-white border border-gray-200 rounded-lg p-3 transition-all duration-200 ${
                  animatingItems.has(index)
                    ? "opacity-0 translate-x-full"
                    : "opacity-100 translate-x-0"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h5 className="font-semibold text-gray-900 text-sm break-words">
                      {item.title}
                    </h5>
                    <p className="text-gray-700 text-xs mt-1 line-clamp-2 whitespace-pre-wrap">
                      {item.description}
                    </p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(index)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Edit"
                    >
                      <FiEdit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DynamicTimelineInput;
