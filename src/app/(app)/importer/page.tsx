import { getZones } from "src/http/azion/zones/get-zones";
import { DNSImporter } from "@/components/dns-importer";

async function Importer() {
  const zones = await getZones();
  console.log(zones);

  return <DNSImporter/>;
}

export default Importer;
