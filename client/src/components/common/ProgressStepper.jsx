import React from 'react';
import { cn } from "@/lib/utils";
import { Check } from 'lucide-react';

const steps = [
  { 
    id: 1, 
    name: 'Define',
    subSteps: [
      { id: 1.1, name: 'Materiality Topics' },
      { id: 1.2, name: 'Send Survey' },
      { id: 1.3, name: 'Finalize Topics' },
    ]
  },
  { 
    id: 2, 
    name: 'Report',
    subSteps: [
      { id: 2.1, name: 'Framework' },
      { id: 2.2, name: 'Configure' },
      { id: 2.3, name: 'Input Data' },
    ]
  },
  { id: 3, name: 'Validate' },
  { id: 4, name: 'Generate' },
];

// A sub-component for the inner part of each step
const Step = ({ step, currentStep, currentSubStep }) => {
  const isActive = currentStep === step.id;
  const isCompleted = currentStep > step.id;

  // --- Renders the active step with its sub-steps ---
  if (isActive && step.subSteps) {
    return (
      <div className="flex items-center gap-3 bg-white rounded-full px-3 py-1 shadow-inner">
        {/* Main Step Name */}
        <div className="flex items-center gap-2">
          <div className="w-3.5 h-3.5 rounded-full border-2 border-green-600 flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-green-600 rounded-full"></div>
          </div>
          <span className="font-semibold text-gray-800 text-sm">{step.name}</span>
        </div>
        {/* Sub-steps */}
        {step.subSteps.map(subStep => {
          const isSubStepActive = currentSubStep === subStep.id;
          return (
            <div key={subStep.id} className={cn("flex items-center gap-1.5 text-xs", isSubStepActive ? "text-gray-700" : "text-gray-400")}>
              <div className={cn("w-1.5 h-1.5 rounded-full", isSubStepActive ? "bg-green-600" : "bg-gray-300")}></div>
              <span className={isSubStepActive ? "font-semibold" : ""}>{subStep.name}</span>
            </div>
          );
        })}
      </div>
    );
  }

  // --- Renders a completed step ---
  if (isCompleted) {
    return (
      <div className="flex items-center gap-2">
        <Check className="h-4 w-4 text-green-600" />
        <span className="font-semibold text-gray-800 text-sm">{step.name}</span>
      </div>
    );
  }

  // --- Renders a future step ---
  return (
    <div className="flex items-center gap-2">
      <div className="w-5 h-5 rounded-full border-2 border-gray-300 flex items-center justify-center text-gray-500 font-semibold text-xs">
        {step.id}
      </div>
      <span className="text-gray-500 text-sm">{step.name}</span>
    </div>
  );
};

const ProgressStepper = ({ currentStep, currentSubStep }) => {
  return (
    <div className="w-full mb-8 p-1.5 bg-blue-50 rounded-full border border-blue-100">
      <div className="flex items-center">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <div
              className={cn(
                "rounded-full px-3 py-1.5 transition-all duration-300",
                currentStep === step.id && "bg-green-200",
                currentStep > step.id && "bg-green-100"
              )}
            >
              <Step step={step} currentStep={currentStep} currentSubStep={currentSubStep} />
            </div>
            {index < steps.length - 1 && (
              <div className={cn(
                "flex-1 h-0.5 mx-2",
                currentStep > step.id ? "bg-green-400" : "bg-gray-300"
              )} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default ProgressStepper;
