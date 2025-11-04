import { Check } from "lucide-react";

interface ProgressIndicatorProps {
  currentStep: 1 | 2 | 3;
}

export function ProgressIndicator({ currentStep }: ProgressIndicatorProps) {
  const steps = [
    { number: 1, label: "Twój wybór", completed: currentStep > 1 },
    { number: 2, label: "Dane gościa", completed: currentStep > 2 },
    { number: 3, label: "Finalizacja", completed: false },
  ];
  
  // Get current step label for mobile title
  const currentStepLabel = steps.find(s => s.number === currentStep)?.label || "";

  return (
    <div className="bg-white border-b border-[#E7E7E7]">
      <div className="max-w-[1140px] mx-auto px-4 lg:px-6">
        {/* Mobile: Circular indicators + centered title below */}
        <div className="lg:hidden">
          <div className="flex items-center justify-center h-16 gap-2">
            {steps.map((step, index) => {
              const isCompleted = step.number < currentStep;
              const isCurrent = step.number === currentStep;
              
              return (
                <div key={step.number} className="flex items-center">
                  {isCompleted ? (
                    <div className="w-8 h-8 rounded-full bg-[#0071C2] flex items-center justify-center flex-shrink-0" data-testid={`step-${step.number}-check`}>
                      <Check className="w-4 h-4 text-white stroke-[3]" />
                    </div>
                  ) : (
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                        isCurrent
                          ? "bg-[#0071C2] text-white"
                          : "bg-gray-200 text-gray-500"
                      }`}
                      data-testid={`step-${step.number}`}
                    >
                      {step.number}
                    </div>
                  )}
                  {index < steps.length - 1 && (
                    <div className="w-20 h-[2px] bg-[#E7E7E7] mx-1" />
                  )}
                </div>
              );
            })}
          </div>
          {/* Mobile step title centered below indicators */}
          <div className="text-center pb-4">
            <h1 className="text-lg font-semibold text-gray-900">{currentStepLabel}</h1>
          </div>
        </div>

        {/* Desktop: Full labels with indicators */}
        <div className="hidden lg:flex items-center h-16">
          {steps.map((step, index) => {
            const isCompleted = step.number < currentStep;
            const isCurrent = step.number === currentStep;
            const showCheckmark = isCompleted || isCurrent;
            
            return (
              <div key={step.number} className="flex items-center flex-1">
                <div className="relative flex items-center gap-2">
                  {showCheckmark ? (
                    <div className="w-6 h-6 rounded-full bg-[#0071C2] flex items-center justify-center flex-shrink-0" data-testid={`step-${step.number}-check`}>
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  ) : (
                    <div
                      className="w-6 h-6 rounded-full bg-[#0071C2] text-white flex items-center justify-center flex-shrink-0 text-sm font-semibold"
                      data-testid={`step-${step.number}`}
                    >
                      {step.number}
                    </div>
                  )}
                  <span
                    className="text-sm whitespace-nowrap text-gray-900"
                    data-testid={`step-${step.number}-label`}
                  >
                    {step.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className="flex-1 h-[2px] bg-[#E7E7E7] mx-4" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
