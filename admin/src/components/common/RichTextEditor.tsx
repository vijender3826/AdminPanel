"use client";

import dynamic from "next/dynamic";
import { useRef, useMemo } from "react";

// Dynamically import JoditEditor with SSR disabled
const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

interface RichTextEditorProps {
  data: any;
  setData: any;
  name: string;
  label?: string;
  required?: boolean;
}

const RichTextEditor = ({
  data,
  name,
  setData,
  label = "Content / Description",
  required = false,
}: RichTextEditorProps) => {
  const editorRef = useRef(null);
  const options = [
    "bold",
    "italic",
    "|",
    "ul",
    "ol",
    "|",
    "font",
    "fontsize",
    "|",
    "outdent",
    "indent",
    "align",
    "|",
    "hr",
    "|",
    "fullsize",
    "brush",
    "|",
    "table",
    "link",
    "|",
    "undo",
    "redo",
  ];

  const config = useMemo(
    () => ({
      readonly: false,
      placeholder: "",
      defaultActionOnPaste: "insert_as_html",
      defaultLineHeight: 1.5,
      enter: "div",
      buttons: options,
      buttonsMD: options,
      buttonsSM: options,
      buttonsXS: options,
      statusbar: false,
      sizeLG: 2000,
      sizeMD: 700,
      sizeSM: 400,
      toolbarAdaptive: false,
      editorCss:
        "body{color:#111;background:#fff;font-family:Inter,sans-serif;} .jodit-wysiwyg{color:#111;background:#fff;}",
      editorClass:
        "rounded-2xl shadow-sm border border-gray-200 min-h-[180px] bg-white text-slate-900",
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  if (typeof window === "undefined") {
    return null; // Ensure component only renders on the client
  }

  return (
    <div className="w-full policy-richtext-editor">
      <label
        htmlFor={name}
        className="block font-medium text-black mb-2"
      >
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>
      <JoditEditor
        ref={editorRef}
        value={data}
        {...config}
        onChange={(htmlString: any) =>
          setData((prev: any) => ({ ...prev, [name]: htmlString }))
        }
      />
      <style jsx global>{`
        .policy-richtext-editor .jodit-container,
        .policy-richtext-editor .jodit-workplace,
        .policy-richtext-editor .jodit-wysiwyg,
        .policy-richtext-editor .jodit-wysiwyg[contenteditable="true"] {
          background: #ffffff !important;
          color: #0f172a !important;
        }

        .policy-richtext-editor .jodit-wysiwyg *,
        .policy-richtext-editor .jodit-wysiwyg span,
        .policy-richtext-editor .jodit-wysiwyg p,
        .policy-richtext-editor .jodit-wysiwyg div,
        .policy-richtext-editor .jodit-wysiwyg li {
          color: #0f172a !important;
        }

        .policy-richtext-editor .jodit-toolbar__box,
        .policy-richtext-editor .jodit-status-bar {
          background: #f8fafc !important;
          color: #0f172a !important;
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;
