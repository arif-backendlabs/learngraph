"use client";

import { Button } from "@/components/ui/button";

export default function LearnError({ reset }: { reset: () => void }) {
  return (
    <div className="narrow">
      <h1>Couldn’t open your learning space</h1>
      <p className="intro" role="alert">LearnGraph is temporarily unavailable. Try again in a moment.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
