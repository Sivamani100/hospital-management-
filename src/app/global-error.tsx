"use client";

import * as React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#f6f8f8] px-4 font-sans text-[#060606]">
        <div className="w-full max-w-md rounded-xl border border-[#e0e6e6] bg-white p-8 text-center shadow-sm">
          <img
            src="/brand/logo-horizontal.png"
            alt="Swetha Hospitals"
            className="mx-auto mb-5 h-9 w-auto object-contain"
          />
          <h1 className="text-lg font-semibold text-[#17504f]">Something went wrong</h1>
          <p className="mt-2 text-xs text-[#515151] leading-relaxed">
            A temporary problem interrupted this screen. Your saved hospital records are safe. Try reloading below.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-md bg-[#17504f] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#236969] cursor-pointer"
            >
              Try Again
            </button>
            <a
              href="/login"
              className="rounded-md border border-[#d6dede] px-4 py-2.5 text-xs font-semibold text-[#060606] hover:bg-[#f2f5f5]"
            >
              Go to Login
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
