import { FileDown } from "lucide-react";
import { PORTFOLIO_PDF_FILENAME, PORTFOLIO_PDF_URL } from "../api/client";

/**
 * Reusable direct download button for Kavin M's static portfolio PDF dossier.
 */
export function PortfolioPdfButton({
  className = "btn btn-outline-blue",
  label = "Download Portfolio PDF",
  iconSize = 16,
  onClick,
}) {
  return (
    <a
      href={PORTFOLIO_PDF_URL}
      download={PORTFOLIO_PDF_FILENAME}
      className={className}
      aria-label="Download Complete Portfolio in PDF Format"
      onClick={onClick}
    >
      <FileDown size={iconSize} />
      {label}
    </a>
  );
}
