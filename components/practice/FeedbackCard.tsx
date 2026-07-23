"use client";

import { FeedbackResult } from "@/types/practice";

interface FeedbackCardProps {
  feedback: FeedbackResult;
}

export function FeedbackCard({ feedback }: FeedbackCardProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Overall comment */}
      <div className="rounded-2xl bg-brand-navy/5 p-4">
        <p className="text-sm font-medium text-brand-navy">
          {feedback.overallComment}
        </p>
      </div>

      {/* Feedback points */}
      {feedback.feedback.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-gray-600">
            発音評価
          </h4>
          <ul className="flex flex-col gap-2">
            {feedback.feedback.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="mt-0.5 text-brand-cyan">•</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tips */}
      {feedback.tips.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-gray-600">
            改善のヒント
          </h4>
          <ul className="flex flex-col gap-2">
            {feedback.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="mt-0.5 text-amber-500">💡</span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
