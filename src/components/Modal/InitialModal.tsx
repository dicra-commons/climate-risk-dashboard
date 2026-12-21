import React from "react";
import banner from "../../assets/image/dicra-popup.webp";
import icon from "../../assets/icons/nabard-dicra-undp.png";

interface InitialModalProps {
  open: boolean;
  selectedState: string;
  setSelectedState: (state: string) => void;
  onClose: () => void;
}

const InitialModal: React.FC<InitialModalProps> = ({
  open,
  onClose,
  // selectedState,
  // setSelectedState,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 sm:p-4 z-[99999]">
      <div className="bg-white dark:bg-[#202228] dark:border dark:border-gray-700 rounded-xl shadow-xl w-full max-w-5xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="relative h-28 sm:h-36 shrink-0 flex items-end px-4 sm:px-8">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${banner})`,
            }}
          />
          <div
            className="absolute inset-0"
            style={{ background: "rgba(196, 123, 85, 0.38)" }}
          />
          <img
            src={icon}
            alt="DiCRA NABARD UNDP Logo"
            className="absolute top-3 sm:top-4 left-4 sm:left-7 h-8 md:h-11 w-auto object-contain rounded"
          />

          <div className="relative flex items-center gap-2 mb-2 sm:mb-3">
            <h2 className="text-white text-xl sm:text-3xl font-semibold drop-shadow-md">
              Climate Risk Dashboard
            </h2>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 sm:right-5 top-3 sm:top-4 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full bg-white/30 hover:bg-white/60 text-white text-lg font-bold cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="px-5 pt-5 pb-4 sm:px-10 sm:pt-8 sm:pb-6 overflow-y-auto sm:overflow-visible flex-1">
          <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base mb-4 sm:mb-6">
            The DiCRA Climate Risk Dashboard offers a critical, district-wise
            visualization of India's climate risks, providing essential
            information for resilient agriculture. As India's food systems face
            unprecedented challenges from a changing climate, accessing
            localized data is the key to building successful adaptation
            strategies.
          </p>

          <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">
            This interactive map provides a clear, categorized view of selected
            major climate-related hazards (Drought, Floods, Heat Stress,
            Cyclone, and more) for every district, with each risk assessed
            across different severity levels. This comprehensive information is
            designed to empower key stakeholders - including farmers,
            agricultural scientists, local administration, and banks - to make
            informed, data-driven decisions that foster climate resilience and
            safeguard rural livelihoods.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 sm:px-10 sm:pb-8 shrink-0">
          <div className="flex justify-center pt-4 sm:pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={onClose}
              className="w-full sm:w-auto bg-custom-green cursor-pointer
                      hover:bg-[#F2E4D9] hover:text-black text-white h-[46px] sm:h-[50px] px-6 bg-[#C47B55] hc:bg-[#AB613B] rounded-md"
            >
              Explore
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InitialModal;
