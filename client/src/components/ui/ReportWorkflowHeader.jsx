import React from "react";

const steps = [
  "Define",
  "Report",
  "Validate",
  "Generate"
];

const ReportWorkflowHeader = ({ currentStep }) => {
  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 sticky top-0 z-50 transition-colors duration-300">
      <div className="max-w-6xl mx-auto">

        <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-950/50 border border-transparent dark:border-slate-800/60 rounded-full px-6 py-3 shadow-sm transition-colors duration-300">

          {steps.map((step, index) => {
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;

            return (
              <div key={step} className="flex items-center flex-1">

                {/* Step */}
                <div className="flex items-center gap-2">

                  {/* Circle */}
                  <div
                    className={`
                      w-7 h-7 flex items-center justify-center rounded-full text-xs font-bold transition-colors duration-300
                      ${
                        isCompleted
                          ? "bg-blue-600 dark:bg-blue-500 text-white border-2 border-blue-600 dark:border-blue-500"
                          : isActive
                          ? "bg-white dark:bg-slate-900 border-2 border-blue-600 dark:border-blue-400 text-blue-700 dark:text-blue-400 shadow-sm"
                          : "bg-slate-200 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                      }
                    `}
                  >
                    {isCompleted ? "✓" : index + 1}
                  </div>

                  {/* Label */}
                  <span
                    className={`
                      text-sm transition-colors duration-300
                      ${
                        isActive
                          ? "text-blue-700 dark:text-blue-400 font-bold"
                          : isCompleted
                          ? "text-slate-700 dark:text-slate-300 font-semibold"
                          : "text-slate-400 dark:text-slate-500 font-medium"
                      }
                    `}
                  >
                    {step}
                  </span>
                </div>

                {/* Connector Line */}
                {index !== steps.length - 1 && (
                  <div className="flex-1 h-[2px] mx-4 rounded bg-slate-200 dark:bg-slate-800 relative transition-colors duration-300">
                    <div
                      className={`
                        absolute top-0 left-0 h-full rounded transition-all duration-500 ease-in-out
                        ${
                          index < currentStep
                            ? "w-full bg-blue-600 dark:bg-blue-500"
                            : "w-0 bg-transparent"
                        }
                      `}
                    />
                  </div>
                )}
              </div>
            );
          })}

        </div>
      </div>
    </div>
  );
};

export default ReportWorkflowHeader;