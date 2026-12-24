import logo from "@/assets/onilo-logo.png";
import { t } from "@/i18n";

/** Classic wordmark from Onilo's guide, for light backgrounds. */
export function OniloLogo() {
  return (
    <img src={logo} alt={t("app.logo")} width={130} height={30} className="mt-1 mb-0.25 ml-0.75" />
  );
}
