import React from "react";
import { Lightbulb } from "lucide-react";

interface ExplanationBoxProps {
  explanation: string;
}

export default function ExplanationBox({ explanation }: ExplanationBoxProps) {
  if (!explanation) return null;
  
  return (
    <div className="bg-pink-50 border-l-4 border-plum-800 rounded-r-xl p-5 mb-6 animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="flex items-start space-x-3">
        <div className="mt-0.5">
          <Lightbulb className="w-5 h-5 text-plum-700" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-plum-900 mb-1">Explanation</h4>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {explanation}
          </p>
        </div>
      </div>
    </div>
  );
}
