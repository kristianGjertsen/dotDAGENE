import { Button } from "../../../components/Elements/Button";
import { CompanyLogo } from "../../../components/Elements/CompanyLogo";

export type Company = {
    name: string;
    logo?: string;
    website?: string;
    logoScaleStand?: number;
    logoScaleMobile?: number;
    logoScaleDesktop?: number;
    description?: string;
    dontShow?: boolean;
};

type CompBoxProps = {
    company: Company;
    onClose?: () => void;
};

export const CompBox = ({ company, onClose }: CompBoxProps) => {
    const logoSrc = company.logo
        ? new URL(`./Logos/${company.logo}`, import.meta.url).href
        : undefined;

    return (
        <div className="relative flex w-full flex-col items-center gap-6 overflow-hidden border-3 border-black bg-white px-8 py-12 text-center shadow-[10px_10px_0px_#000]">
            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Lukk"
                    className="absolute right-4 top-4 z-20 text-2xl font-bold text-gray-500 transition-colors hover:text-black focus:outline-none cursor-pointer

"
                >
                    ×
                </button>
            )}
            {logoSrc && (
                <div className="relative z-0 flex w-full items-center justify-center">
                    <CompanyLogo
                        src={logoSrc}
                        alt={company.name}
                        scaleMobile={company.logoScaleMobile}
                        scaleDesktop={company.logoScaleDesktop}
                        frameClassName="h-20 max-w-sm sm:h-24"
                    />
                </div>
            )}
            <p className="relative z-10 bg-white/80 px-2 text-2xl font-semibold">
                {company.name}
            </p>
            {company.description && (
                <p className="relative z-10 bg-white/80 px-2 text-base text-gray-700 whitespace-pre-line">
                    {company.description}
                </p>
            )}
            {company.website && (

                <Button href={company.website ?? ''} color="primary" size="sm">
                    Besøk nettside
                </Button>

            )
            }
        </div >
    );
};
