"use client";
import { useState, useTransition } from "react";
import { Notice } from "@/components/admin/Notice";
import { newFromCapsuleAction } from "../actions";

export function NewFromCapsuleButton({ capsuleId }: { capsuleId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | undefined>();
  return (
    <div className="flex flex-col gap-3">
      <Notice state={error ? { error } : null} />
      <button
        type="button"
        disabled={pending}
        className="btn-primary self-start text-lg"
        onClick={() => start(async () => setError((await newFromCapsuleAction(capsuleId))?.error))}
      >
        {pending ? "Escribiendo el guion…" : "✨ Escribir el guion"}
      </button>
    </div>
  );
}
