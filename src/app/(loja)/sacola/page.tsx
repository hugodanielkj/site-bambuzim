import type { Metadata } from "next";
import { BagView } from "@/components/store/bag-view";
import { getStoreSettings } from "@/server/services/settings.service";

export const metadata: Metadata = { title: "Sacola" };

export default async function BagPage() {
  const settings = await getStoreSettings();
  return <BagView ordersOpen={settings.ordersOpen} pickupInfo={settings.pickupInfo} />;
}
