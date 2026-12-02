import { Gloock, Instrument_Sans } from "next/font/google";

// Shared by the public site and the admin panel root layouts
export const gloock = Gloock({ weight: "400", subsets: ["latin"], variable: "--font-gloock", display: "swap" });
export const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument", display: "swap" });
