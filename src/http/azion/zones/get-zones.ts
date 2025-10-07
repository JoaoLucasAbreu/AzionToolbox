import { Zone } from "src/types/zone";
import { azionHandler } from "../client";

interface GetZonesResponse {
    count: number
    results: Zone[]
}

export async function getZones(): Promise<GetZonesResponse> {
  return azionHandler({
    method: "GET",
    endpoint: "/v4/workspace/dns/zones",
  }) as Promise<GetZonesResponse>;
}
