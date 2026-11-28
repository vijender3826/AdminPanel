import { motion, AnimatePresence } from "framer-motion";
import React, { useState, useRef, useEffect } from "react";
import {
  FiX,
  FiEye,
  FiZap,
  FiPlus,
  FiType,
  FiHash,
  FiList,
  FiCopy,
  FiSave,
  FiCheck,
  FiEdit3,
  FiTrash2,
} from "react-icons/fi";
import { toast } from "react-toastify";

type ComponentType = "String" | "Number" | "List";

interface FieldType {
  name: string;
  instructions: Array<{ id: string; text: string }>;
}

interface FormData {
  [key: string]: any;
}

// Mock EditableObjectComponent for demonstration
const EditableObjectComponent = ({
  keyName,
  setFormData,
  keyValuePairs,
}: {
  keyName: string;
  setFormData: any;
  keyValuePairs: any;
}) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");

  const handleEdit = (key: string, value: any) => {
    setEditingKey(key);
    setEditValue(
      typeof value === "object" ? JSON.stringify(value) : String(value)
    );
  };

  const handleSave = (key: string) => {
    setFormData((prev: any) => ({
      ...prev,
      [keyName]: {
        ...prev[keyName],
        [key]: editValue,
      },
    }));
    setEditingKey(null);
  };

  const handleDelete = (key: string) => {
    setFormData((prev: any) => {
      const newData = { ...prev };
      delete newData[keyName][key];
      return newData;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3 mt-6"
    >
      <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
        <FiEdit3 className="w-5 h-5 text-blue-500" />
        Current Fields
      </h4>
      <div className="grid lg:grid-cols-3 gap-2">
        {Object.entries(keyValuePairs).map(([key, value]) => (
          <motion.div
            key={key}
            layout
            className="bg-white border border-gray-200 rounded-xl px-4 py-2 hover:shadow-md transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <span className="font-medium text-gray-700">{key}:</span>
                {editingKey === key ? (
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-1 text-sm"
                    />
                    <button
                      onClick={() => handleSave(key)}
                      className="p-1 text-green-600 hover:bg-green-50 rounded"
                    >
                      <FiSave className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setEditingKey(null)}
                      className="p-1 text-gray-500 hover:bg-gray-50 rounded"
                    >
                      <FiX className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <span className="text-gray-600 ml-2">{String(value)}</span>
                )}
              </div>
              {editingKey !== key && (
                <div className="flex items-center">
                  <button
                    onClick={() => handleEdit(key, value)}
                    className="p-1 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <FiEdit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(key)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export const DynamicallyGeneratedComponent = ({
  field,
  formData,
  setFormData,
}: {
  formData: FormData;
  field: FieldType | any;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
}) => {
  const keyName = field.name;
  const [showPreview, setShowPreview] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentKey, setCurrentKey] = useState<string>("");
  const [listValues, setListValues] = useState<string[]>([]);
  const [currentValue, setCurrentValue] = useState<string>("");
  const [selectedType, setSelectedType] = useState<ComponentType | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus on input when type is selected
  useEffect(() => {
    if (selectedType && inputRef.current) {
      inputRef.current.focus();
    }
  }, [selectedType]);

  const validateInput = () => {
    if (!currentKey.trim()) {
      toast.error("🔑 Key name is required");
      return false;
    }

    if (selectedType !== "List" && !currentValue.trim()) {
      toast.error("📝 Value is required");
      return false;
    }

    if (selectedType === "Number" && isNaN(Number(currentValue))) {
      toast.error("🔢 Please enter a valid number");
      return false;
    }

    if (
      formData[keyName]?.hasOwnProperty(
        currentKey.toLowerCase().split(" ").join("_")
      )
    ) {
      toast.error("⚠️ Key already exists. Please choose a unique name");
      return false;
    }

    if (selectedType === "List" && listValues.length === 0) {
      toast.error("📋 Please add at least one item to the list");
      return false;
    }

    return true;
  };

  const handleAddField = async () => {
    if (!validateInput()) return;

    setIsProcessing(true);
    const normalizedKey = currentKey.toLowerCase().split(" ").join("_");
    let value: string | number | string[] = currentValue;

    if (selectedType === "Number") value = Number(currentValue);
    if (selectedType === "List") value = [...listValues];

    setFormData((prev: FormData) => ({
      ...prev,
      [keyName]: { ...prev[keyName], [normalizedKey]: value },
    }));

    // Success animation and reset
    toast.success(`✅ Field "${currentKey}" added successfully!`);
    resetInputFields();
    setIsProcessing(false);
  };

  const resetInputFields = () => {
    setCurrentKey("");
    setListValues([]);
    setCurrentValue("");
    setSelectedType(null);
    setShowPreview(false);
  };

  const addToList = () => {
    if (!currentKey.trim()) {
      toast.info("🔑 Please add a key name first");
      return;
    }
    if (!currentValue.trim()) {
      toast.info("📝 Please enter a value to add");
      return;
    }

    if (listValues.includes(currentValue)) {
      toast.error("🔄 This value already exists in the list");
      return;
    }

    setListValues((prev) => [...prev, currentValue]);
    setCurrentValue("");
    toast.success(`➕ Added "${currentValue}" to list`);
  };

  const removeFromList = (index: number) => {
    setListValues((prev) => prev.filter((_, i) => i !== index));
  };

  const typeOptions = [
    {
      label: "Text Field",
      value: "String",
      icon: FiType,
      description: "Single-line text input",
      color: "from-blue-500 to-blue-600",
      bgColor: "from-blue-50 to-blue-100",
    },
    {
      label: "Number",
      value: "Number",
      icon: FiHash,
      description: "Numeric values only",
      color: "from-purple-500 to-purple-600",
      bgColor: "from-purple-50 to-purple-100",
    },
    {
      label: "List",
      value: "List",
      icon: FiList,
      description: "Multiple items collection",
      color: "from-green-500 to-green-600",
      bgColor: "from-green-50 to-green-100",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      className="w-full"
      variants={containerVariants}
    >
      {/* Header Section */}
      <motion.div variants={itemVariants} className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ repeat: Infinity, duration: 8 }}
              className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center"
            >
              <FiZap className="w-5 h-5 text-white" />
            </motion.div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              {field.label}
            </h2>
          </div>
        </div>

        {/* <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 mb-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <FiInfo className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-blue-800">How to Add Custom Fields</h3>
            </div>
            <ul className="space-y-2 text-sm text-blue-700">
              {field.instructions?.map((instruction: any) => (
                <motion.li
                  key={instruction.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-2"
                >
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                  <span>{instruction.text}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence> */}
      </motion.div>

      {/* Type Selection */}
      <motion.div variants={itemVariants} className="mb-6">
        <label className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <FiType className="w-5 h-5 text-gray-600" />
          Select Field Type
          <span className="text-sm font-normal text-gray-500">
            (Choose how the data should be stored)
          </span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {typeOptions.map(
            ({ label, value, icon: Icon, description, color, bgColor }) => (
              <motion.button
                key={value}
                type="button"
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedType(value as ComponentType)}
                className={`relative overflow-hidden p-4 rounded-xl border-2 transition-all duration-300 ${
                  selectedType === value
                    ? "border-transparent shadow-lg"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${
                    selectedType === value ? bgColor : "from-white to-gray-50"
                  } transition-all duration-300`}
                />

                <div className="relative z-10 text-center">
                  <motion.div
                    animate={selectedType === value ? { rotate: [0, 360] } : {}}
                    transition={{ duration: 0.5 }}
                    className={`w-12 h-12 mx-auto mb-3 rounded-xl flex items-center justify-center ${
                      selectedType === value
                        ? `bg-gradient-to-br ${color}`
                        : "bg-gray-100"
                    }`}
                  >
                    <Icon
                      className={`w-6 h-6 ${
                        selectedType === value ? "text-white" : "text-gray-600"
                      }`}
                    />
                  </motion.div>

                  <h4
                    className={`font-semibold mb-1 ${
                      selectedType === value ? "text-gray-900" : "text-gray-700"
                    }`}
                  >
                    {label}
                  </h4>

                  <p
                    className={`text-sm ${
                      selectedType === value ? "text-gray-700" : "text-gray-500"
                    }`}
                  >
                    {description}
                  </p>
                </div>

                {selectedType === value && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center"
                  >
                    <FiCheck className="w-3 h-3 text-white" />
                  </motion.div>
                )}
              </motion.button>
            )
          )}
        </div>
      </motion.div>

      {/* Input Section */}
      <AnimatePresence>
        {selectedType && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-6"
          >
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-6 space-y-4"
            >
              {/* Key Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Field Name
                </label>
                <motion.input
                  ref={inputRef}
                  whileFocus={{ scale: 1.02 }}
                  type="text"
                  value={currentKey}
                  onChange={(e) => setCurrentKey(e.target.value)}
                  placeholder={`Enter ${selectedType?.toLowerCase()} field name (e.g., dosage, brand, category)`}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 placeholder:text-gray-400"
                />
              </div>

              {/* Value Input */}
              {selectedType === "List" ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    List Items
                  </label>
                  <div className="flex gap-3">
                    <motion.input
                      whileFocus={{ scale: 1.02 }}
                      type="text"
                      value={currentValue}
                      onChange={(e) => setCurrentValue(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addToList()}
                      placeholder="Enter list item (e.g., 500mg, Tablet, Adult Dose)"
                      className="flex-1 border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
                    />
                    <motion.button
                      type="button"
                      onClick={addToList}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-4 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 flex items-center gap-2"
                    >
                      <FiPlus className="w-4 h-4" />
                      Add
                    </motion.button>
                  </div>

                  {/* List Preview */}
                  <AnimatePresence>
                    {listValues.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-4 p-4 bg-white border border-gray-200 rounded-xl"
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <FiList className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-medium text-gray-700">
                            List Preview ({listValues.length} items)
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {listValues.map((item, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              whileHover={{ scale: 1.05 }}
                              className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 rounded-lg border border-green-200"
                            >
                              <span className="text-sm font-medium">
                                {item}
                              </span>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.8 }}
                                whileHover={{ scale: 1.2 }}
                                onClick={() => removeFromList(index)}
                                className="text-green-600 hover:text-red-500 transition-colors"
                              >
                                <FiX className="w-3 h-3" />
                              </motion.button>
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Field Value
                  </label>
                  <motion.input
                    whileFocus={{ scale: 1.02 }}
                    type={selectedType === "Number" ? "number" : "text"}
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleAddField()}
                    placeholder={
                      selectedType === "Number"
                        ? "Enter numeric value (e.g., 500, 29.99)"
                        : "Enter text value (e.g., Manufacturer Name, Description)"
                    }
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 placeholder:text-gray-400"
                  />
                </div>
              )}

              {/* Preview Section */}
              {currentKey &&
                (selectedType !== "List"
                  ? currentValue
                  : listValues.length > 0) && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <FiEye className="w-4 h-4 text-yellow-600" />
                      <span className="text-sm font-medium text-yellow-800">
                        Preview
                      </span>
                    </div>
                    <div className="text-sm text-gray-700">
                      <span className="font-semibold">{currentKey}:</span>{" "}
                      <span className="text-gray-600">
                        {selectedType === "List"
                          ? `[${listValues.join(", ")}]`
                          : currentValue}
                      </span>
                    </div>
                  </motion.div>
                )}

              {/* Add Button */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAddField}
                disabled={
                  isProcessing ||
                  !currentKey ||
                  (selectedType !== "List" && !currentValue) ||
                  (selectedType === "List" && listValues.length === 0)
                }
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-3"
              >
                <AnimatePresence mode="wait">
                  {isProcessing ? (
                    <motion.div
                      key="processing"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2"
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1 }}
                        className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                      />
                      Processing...
                    </motion.div>
                  ) : (
                    <motion.div
                      key="add"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2"
                    >
                      <FiPlus className="w-5 h-5" />
                      Add Custom Field
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Existing Fields Display */}
      {formData[keyName] && Object.keys(formData[keyName]).length > 0 && (
        <motion.div
          variants={itemVariants}
          className="border-t border-gray-200 pt-6"
        >
          <EditableObjectComponent
            keyName={keyName}
            setFormData={setFormData}
            keyValuePairs={formData[keyName]}
          />
        </motion.div>
      )}

      {/* Stats Footer */}
      <motion.div
        variants={itemVariants}
        className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-between text-sm text-gray-500"
      >
        <div className="flex items-center gap-4">
          <span>
            Total Fields:{" "}
            {formData[keyName] ? Object.keys(formData[keyName]).length : 0}
          </span>
          <span>Type: {selectedType || "None Selected"}</span>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          onClick={() => setShowPreview(!showPreview)}
          className="flex items-center gap-1 text-blue-600 hover:text-blue-700"
        >
          <FiEye className="w-4 h-4" />
          {showPreview ? "Hide" : "Show"} JSON
        </motion.button>
      </motion.div>

      {/* JSON Preview */}
      <AnimatePresence>
        {showPreview && formData[keyName] && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 p-4 bg-gray-900 rounded-xl overflow-hidden"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-green-400 text-sm font-mono">
                JSON Output
              </span>
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                onClick={() =>
                  navigator.clipboard.writeText(
                    JSON.stringify(formData[keyName], null, 2)
                  )
                }
                className="text-gray-400 hover:text-white"
              >
                <FiCopy className="w-4 h-4" />
              </motion.button>
            </div>
            <pre className="text-green-300 text-sm font-mono overflow-x-auto">
              {JSON.stringify(formData[keyName], null, 2)}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
