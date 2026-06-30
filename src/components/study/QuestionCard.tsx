import React from "react";
import { Question } from "../../types";
import { Check, X } from "lucide-react";

interface QuestionCardProps {
  question: Question;
  selectedOption: number | undefined;
  onSelectOption: (index: number) => void;
  showFeedback: boolean;
}

export default function QuestionCard({ question, selectedOption, onSelectOption, showFeedback }: QuestionCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-6">
      <h3 className="text-lg font-medium text-slate-900 mb-6 leading-relaxed">
        {question.text}
      </h3>

      <div className="space-y-3">
        {question.options.map((option, index) => {
          const isSelected = selectedOption === index;
          const letter = String.fromCharCode(65 + index);
          const isCorrect = (question as any).correctAnswer 
            ? (question as any).correctAnswer === letter 
            : (question as any).correctOptionIndex === index;
          
          let stateClass = "border-slate-200 hover:border-plum-300 hover:bg-slate-50";
          let icon = null;

          if (showFeedback) {
            if (isCorrect) {
              stateClass = "border-emerald-500 bg-emerald-50 text-emerald-900";
              icon = <Check className="w-5 h-5 text-emerald-500" />;
            } else if (isSelected) {
              stateClass = "border-red-500 bg-red-50 text-red-900";
              icon = <X className="w-5 h-5 text-red-500" />;
            } else {
              stateClass = "border-slate-200 opacity-50";
            }
          } else if (isSelected) {
            stateClass = "border-plum-700 bg-plum-50 text-plum-900";
          }

          return (
            <button
              key={index}
              onClick={() => !showFeedback && onSelectOption(index)}
              disabled={showFeedback}
              className={`w-full flex items-center justify-between p-4 rounded-xl border-2 text-left transition-all ${stateClass}`}
            >
              <div className="flex items-center">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4 flex-shrink-0 ${
                  showFeedback && isCorrect ? "bg-emerald-200 text-emerald-800" :
                  showFeedback && isSelected && !isCorrect ? "bg-red-200 text-red-800" :
                  isSelected ? "bg-plum-200 text-plum-800" : "bg-slate-100 text-slate-500"
                }`}>
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="text-sm font-medium leading-relaxed">{option}</span>
              </div>
              {icon && <div className="ml-4">{icon}</div>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
