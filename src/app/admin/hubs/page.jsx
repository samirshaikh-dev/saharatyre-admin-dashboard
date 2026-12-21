import { ShopConfigEditor } from "@/components/shop/shop-config-editor";
import { TyreStatusBadge } from "@/components/tyres/tyre-status-badge";
import { SAHARA_HUBS } from "@/lib/constants/tyres";

export const metadata = {
  title: "Shop Config & Hubs",
};

export default function AdminHubsPage() {
  return (
    <div className="mx-auto w-full max-w-[1160px]">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            Shop Config &amp; Hubs
          </h1>
          <p className="mt-0.5 text-xs text-text-muted">
            Manage Vapi shop contact details, fitting perks, service areas, and
            hub reference.
          </p>
        </div>
      </header>

      <ShopConfigEditor />

      <section
        aria-label="SaharaTyre Vapi hubs"
        className="mt-6 overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-text-muted">
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Hub
                </th>
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Location
                </th>
                <th scope="col" className="px-5 py-3.5 font-medium">
                  Pricing &amp; Focus
                </th>
                <th scope="col" className="px-5 py-3.5 text-right font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {SAHARA_HUBS.map((hub) => (
                <tr
                  key={hub.id}
                  className="transition-colors hover:bg-surface-elevated/60"
                >
                  <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-text">
                    {hub.name}
                  </td>
                  <td className="px-5 py-4 text-sm text-text-muted">
                    {hub.address}
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm text-text">{hub.focus}</p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {hub.pricingNote}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <TyreStatusBadge inStock price={1} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
