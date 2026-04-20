import React from "react";

const steps = [
  "Define",
  "Report",
  "Validate",
  "Generate"
];

const ReportWorkflowHeader = ({ currentStep }) => {
  return (
    <div className="bg-white border-b px-6 py-4 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto">

        <div className="flex items-center justify-between bg-gray-50 rounded-full px-6 py-3 shadow-sm">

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
                      w-6 h-6 flex items-center justify-center rounded-full text-xs font-semibold
                      ${
                        isCompleted
                          ? "bg-blue-600 text-white"
                          : isActive
                          ? "bg-white border-2 border-blue-600 text-blue-700"
                          : "bg-gray-200 text-gray-400"
                      }
                    `}
                  >
                    {isCompleted ? "✓" : index + 1}
                  </div>

                  {/* Label */}
                  <span
                    className={`
                      text-sm font-medium
                      ${
                        isActive
                          ? "text-blue-700"
                          : isCompleted
                          ? "text-gray-700"
                          : "text-gray-400"
                      }
                    `}
                  >
                    {step}
                  </span>
                </div>

                {/* Connector Line */}
                {index !== steps.length - 1 && (
                  <div className="flex-1 h-[2px] mx-4 rounded bg-gray-200 relative">
                    <div
                      className={`
                        absolute top-0 left-0 h-full rounded transition-all duration-300
                        ${
                          index < currentStep
                            ? "w-full bg-blue-600"
                            : "w-0"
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