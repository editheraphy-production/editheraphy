"use client";

import { useId, useState, type DragEvent } from "react";
import { CloudSun, Sunset, Upload, ImageOff } from "lucide-react";
import { ALLOWED_INPUT_MIME_TYPES, MAX_INPUT_BYTES } from "@/lib/ai-edit";
import { AI_EDIT_TYPES } from "@/lib/validations/ai-edit";

type DemoEditType = (typeof AI_EDIT_TYPES)[number];

interface DemoUploadDropzoneProps {
  onSubmit: (file: File, editType: DemoEditType) => void;
  disabled?: boolean;
}

const EDIT_TYPE_OPTIONS: Array<{
  value: DemoEditType;
  label: string;
  description: string;
  icon: typeof CloudSun;
}> = [
  {
    value: "sky_replacement",
    label: "Sky Replacement",
    description: "Swaps a dull or overcast sky for a clean, clear blue one.",
    icon: CloudSun,
  },
  {
    value: "twilight_conversion",
    label: "Twilight Conversion",
    description:
      "Turns a daytime exterior shot into a warm dusk scene with lit windows.",
    icon: Sunset,
  },
];

const ACCEPTED_FILE_TYPES = ALLOWED_INPUT_MIME_TYPES.join(",");
const MAX_SIZE_LABEL = `${Math.round(MAX_INPUT_BYTES / (1024 * 1024))}MB`;

function validateFile(file: File): string | null {
  if (
    !ALLOWED_INPUT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_INPUT_MIME_TYPES)[number],
    )
  ) {
    return "Please choose a JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_INPUT_BYTES) {
    return `That file is too large — please choose an image under ${MAX_SIZE_LABEL}.`;
  }
  return null;
}

export function DemoUploadDropzone({
  onSubmit,
  disabled = false,
}: DemoUploadDropzoneProps) {
  const [file, setFile] = useState<File | null>(null);
  const [editType, setEditType] = useState<DemoEditType | null>(null);
  const [fileError, setFileError] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const inputId = useId();

  const handleFileCandidate = (candidate: File | null) => {
    if (!candidate) return;
    const validationError = validateFile(candidate);
    if (validationError) {
      setFile(null);
      setFileError(validationError);
      return;
    }
    setFile(candidate);
    setFileError("");
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    handleFileCandidate(e.dataTransfer.files?.[0] ?? null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !editType || disabled) return;
    onSubmit(file, editType);
  };

  const canSubmit = Boolean(file) && Boolean(editType) && !disabled;

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gap: "20px" }}>
      <div>
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            textAlign: "center",
            padding: "32px 20px",
            borderRadius: "12px",
            border: `1.5px dashed ${isDragOver ? "var(--ep-blue)" : "var(--ep-border-2)"}`,
            background: isDragOver ? "var(--ep-blue-50)" : "var(--ep-surface)",
            cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled ? 0.6 : 1,
            transition: "border-color 0.2s ease, background 0.2s ease",
          }}
        >
          <Upload
            size={22}
            style={{ color: isDragOver ? "var(--ep-blue)" : "var(--ep-muted)" }}
            aria-hidden="true"
          />
          <span
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--ep-navy)",
            }}
          >
            {file ? file.name : "Drag a photo here, or click to browse"}
          </span>
          <span
            style={{
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "12px",
              color: "var(--ep-muted)",
            }}
          >
            JPEG, PNG, or WebP — up to {MAX_SIZE_LABEL}
          </span>
        </label>
        <input
          id={inputId}
          type="file"
          accept={ACCEPTED_FILE_TYPES}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => handleFileCandidate(e.target.files?.[0] ?? null)}
        />
        {fileError && (
          <p
            role="alert"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              marginTop: "10px",
              fontFamily: "var(--font-body), DM Sans, sans-serif",
              fontSize: "13px",
              color: "#dc2626",
            }}
          >
            <ImageOff size={14} aria-hidden="true" />
            {fileError}
          </p>
        )}
      </div>

      <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
        <legend
          style={{
            fontFamily: "var(--font-body), DM Sans, sans-serif",
            fontSize: "12px",
            fontWeight: 600,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "var(--ep-muted)",
            marginBottom: "10px",
            padding: 0,
          }}
        >
          Choose an edit
        </legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
          }}
          className="demo-edit-type-grid"
        >
          {EDIT_TYPE_OPTIONS.map(
            ({ value, label, description, icon: Icon }) => {
              const checked = editType === value;
              return (
                <label
                  key={value}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    padding: "14px",
                    borderRadius: "10px",
                    border: `1.5px solid ${checked ? "var(--ep-blue)" : "var(--ep-border)"}`,
                    background: checked ? "var(--ep-blue-50)" : "#fff",
                    cursor: disabled ? "not-allowed" : "pointer",
                    opacity: disabled ? 0.6 : 1,
                    transition: "border-color 0.2s ease, background 0.2s ease",
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <input
                      type="radio"
                      name="demo-edit-type"
                      value={value}
                      checked={checked}
                      disabled={disabled}
                      onChange={() => setEditType(value)}
                      style={{ accentColor: "var(--ep-blue)" }}
                    />
                    <Icon
                      size={16}
                      style={{
                        color: checked ? "var(--ep-blue)" : "var(--ep-muted)",
                      }}
                      aria-hidden="true"
                    />
                    <span
                      style={{
                        fontFamily: "var(--font-body), DM Sans, sans-serif",
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "var(--ep-navy)",
                      }}
                    >
                      {label}
                    </span>
                  </span>
                  <span
                    style={{
                      fontFamily: "var(--font-body), DM Sans, sans-serif",
                      fontSize: "12px",
                      color: "var(--ep-muted)",
                      lineHeight: 1.5,
                    }}
                  >
                    {description}
                  </span>
                </label>
              );
            },
          )}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={!canSubmit}
        className="btn-primary"
        style={{
          justifySelf: "flex-start",
          opacity: canSubmit ? 1 : 0.6,
          cursor: canSubmit ? "pointer" : "not-allowed",
        }}
      >
        Edit my photo
      </button>

      <style>{`
        @media (max-width: 560px) {
          .demo-edit-type-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </form>
  );
}
