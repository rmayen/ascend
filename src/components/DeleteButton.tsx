"use client";

export function DeleteButton({
  label = "Delete",
  confirmText,
}: {
  label?: string;
  confirmText: string;
}) {
  return (
    <button
      type="submit"
      className="btn btn-danger"
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {label}
    </button>
  );
}
